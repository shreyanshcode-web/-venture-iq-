from __future__ import annotations

import io
import os
import json
import logging
import datetime
from typing import Optional, List
import requests

import bcrypt
import pandas as pd
from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Form, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session

from database import get_db, create_tables, engine
from models import Base, User, Project, CSVUpload, CSVRow, DataSourceConnection, AnalysisRun, AnalysisResult, Idea
from analysis_engine import AnalysisEngine
from sync_scheduler import scheduler, test_connection as test_db_connection

# ── App ─────────────────────────────────────────────────
logger = logging.getLogger("ventureiq.api")

app = FastAPI(
    title="VentureIQ API",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

def _build_allowed_origins() -> list[str]:
    origins = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]
    for env_key in ("FRONTEND_URL", "ALLOWED_ORIGINS"):
        raw = os.getenv(env_key, "")
        for origin in raw.split(","):
            cleaned = origin.strip().rstrip("/")
            if cleaned and cleaned not in origins:
                origins.append(cleaned)
    return origins

app.add_middleware(
    CORSMiddleware,
    allow_origins=_build_allowed_origins(),
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Lifecycle ───────────────────────────────────────────
@app.on_event("startup")
async def on_startup():
    try:
        Base.metadata.create_all(bind=engine)
    except Exception as exc:
        logger.warning("Database initialization skipped/failed on startup: %s", exc)


# ── Schemas ─────────────────────────────────────────────
class SignupRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1)


class UserResponse(BaseModel):
    id: int
    name: str
    email: str
    created_at: datetime.datetime

    class Config:
        from_attributes = True


class MessageResponse(BaseModel):
    message: str


class UploadResponse(BaseModel):
    message: str
    upload_id: int
    filename: str
    rows_inserted: int


# ── Helpers ─────────────────────────────────────────────
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))


# ── Routes ──────────────────────────────────────────────

@app.get("/")
def root():
    return {"message": "Welcome to VentureIQ API!", "docs": "/docs"}

# ────── POST /signup ────────────────────────────────────
@app.post("/signup", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def signup(body: SignupRequest, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == body.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A user with this email already exists.",
        )

    user = User(
        name=body.name,
        email=body.email,
        hashed_password=hash_password(body.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


# ────── POST /login ─────────────────────────────────────
@app.post("/login", response_model=UserResponse)
def login(body: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == body.email).first()
    if not user or not verify_password(body.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    return user


# ────── POST /upload-csv ────────────────────────────────
@app.post("/upload-csv", response_model=UploadResponse)
def upload_csv(
    file: UploadFile = File(...),
    user_id: int = Form(...),
    project_id: int = Form(...),
    db: Session = Depends(get_db),
):
    # Validate user exists
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )

    # Validate project exists and belongs to user
    project = db.query(Project).filter(
        Project.id == project_id,
        Project.user_id == user_id,
    ).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found or does not belong to this user.",
        )

    # Validate file type
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only .csv files are accepted.",
        )

    # Read and parse CSV
    try:
        contents = file.file.read()
        df = pd.read_csv(io.BytesIO(contents))
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to parse CSV: {str(exc)}",
        )

    if df.empty:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="CSV file is empty.",
        )

    # Drop fully-empty rows
    df = df.dropna(how="all")

    # Create upload record
    upload = CSVUpload(
        project_id=project_id,
        user_id=user_id,
        filename=file.filename,
        row_count=len(df),
    )
    db.add(upload)
    db.flush()  # get upload.id

    # Insert rows
    rows = []
    for idx, row in df.iterrows():
        rows.append(
            CSVRow(
                upload_id=upload.id,
                row_index=int(idx),
                data=json.dumps(row.where(pd.notna(row), None).to_dict(), default=str),
            )
        )

    db.bulk_save_objects(rows)
    db.commit()
    db.refresh(upload)

    return UploadResponse(
        message="CSV uploaded and stored successfully.",
        upload_id=upload.id,
        filename=file.filename,
        rows_inserted=upload.row_count,
    )


# ────── Utility: create a project ──────────────────────
class CreateProjectRequest(BaseModel):
    user_id: int
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None


class ProjectResponse(BaseModel):
    id: int
    user_id: int
    name: str
    description: Optional[str]
    created_at: datetime.datetime

    class Config:
        from_attributes = True


@app.post("/projects", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
def create_project(body: CreateProjectRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == body.user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )

    project = Project(
        user_id=body.user_id,
        name=body.name,
        description=body.description,
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return project


# ══════════════════════════════════════════════════════════
#  DATABASE CONNECTIONS CRUD
# ══════════════════════════════════════════════════════════

class CreateConnectionRequest(BaseModel):
    user_id: int
    name: str = Field(..., min_length=1, max_length=255)
    engine_type: str = Field(..., min_length=1, max_length=50)
    host: str = Field(..., min_length=1)
    port: int
    database_name: str = Field(..., min_length=1)
    username: Optional[str] = None
    password: Optional[str] = None
    sync_interval_seconds: int = 60


class ConnectionResponse(BaseModel):
    id: int
    user_id: int
    name: str
    engine_type: str
    host: str
    port: int
    database_name: str
    username: Optional[str]
    status: str
    is_active: bool
    linked_to_engine: bool
    table_count: int
    last_sync_at: Optional[datetime.datetime]
    error_message: Optional[str]
    created_at: datetime.datetime

    class Config:
        from_attributes = True


@app.post("/connections", response_model=ConnectionResponse, status_code=status.HTTP_201_CREATED)
def create_connection(body: CreateConnectionRequest, db: Session = Depends(get_db)):
    """Register a new database source."""
    user = db.query(User).filter(User.id == body.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")

    conn = DataSourceConnection(
        user_id=body.user_id,
        name=body.name,
        engine_type=body.engine_type,
        host=body.host,
        port=body.port,
        database_name=body.database_name,
        username=body.username,
        password_encrypted=body.password,   # In production, encrypt this
        sync_interval_seconds=body.sync_interval_seconds,
    )
    db.add(conn)
    db.commit()
    db.refresh(conn)
    return conn


@app.get("/connections", response_model=List[ConnectionResponse])
def list_connections(user_id: Optional[int] = None, db: Session = Depends(get_db)):
    """List all configured data sources, optionally filtered by user_id."""
    query = db.query(DataSourceConnection)
    if user_id is not None:
        query = query.filter(DataSourceConnection.user_id == user_id)
    return query.order_by(DataSourceConnection.created_at.desc()).all()


@app.delete("/connections/{connection_id}")
def delete_connection(connection_id: int, db: Session = Depends(get_db)):
    """Remove a data source."""
    conn = db.query(DataSourceConnection).filter(DataSourceConnection.id == connection_id).first()
    if not conn:
        raise HTTPException(status_code=404, detail="Connection not found.")
    db.delete(conn)
    db.commit()
    return {"message": "Connection deleted."}


@app.post("/connections/{connection_id}/test")
def test_connection_endpoint(connection_id: int, db: Session = Depends(get_db)):
    """Test connectivity to a data source."""
    conn = db.query(DataSourceConnection).filter(DataSourceConnection.id == connection_id).first()
    if not conn:
        raise HTTPException(status_code=404, detail="Connection not found.")

    conn.status = "testing"
    db.commit()

    ok, msg, table_count = test_db_connection(conn)

    conn.status = "connected" if ok else "error"
    conn.table_count = table_count
    conn.error_message = None if ok else msg
    if ok:
        conn.last_sync_at = datetime.datetime.utcnow()
    db.commit()
    db.refresh(conn)

    return {
        "success": ok,
        "message": msg,
        "table_count": table_count,
        "status": conn.status,
    }


@app.post("/connections/{connection_id}/link")
def toggle_link(connection_id: int, db: Session = Depends(get_db)):
    """Toggle whether a connection is linked to the analysis engine."""
    conn = db.query(DataSourceConnection).filter(DataSourceConnection.id == connection_id).first()
    if not conn:
        raise HTTPException(status_code=404, detail="Connection not found.")

    conn.linked_to_engine = not conn.linked_to_engine
    db.commit()
    db.refresh(conn)
    return {
        "id": conn.id,
        "linked_to_engine": conn.linked_to_engine,
        "message": f"Connection {'linked to' if conn.linked_to_engine else 'unlinked from'} engine.",
    }


# ══════════════════════════════════════════════════════════
#  ENGINE CONTROL
# ══════════════════════════════════════════════════════════

@app.post("/engine/start")
async def engine_start():
    """Start the sync + analysis loop."""
    await scheduler.start()
    return {"message": "Engine started.", **scheduler.status}


@app.post("/engine/stop")
async def engine_stop():
    """Stop the sync + analysis loop."""
    await scheduler.stop()
    return {"message": "Engine stopped.", **scheduler.status}


@app.get("/engine/status")
def engine_status():
    """Get engine state, last run, next run."""
    return scheduler.status


@app.post("/engine/run-now")
async def engine_run_now():
    """Trigger an immediate sync + analysis cycle."""
    result = await scheduler.run_now()
    return {"message": "Immediate analysis cycle completed.", "result": result}


# ══════════════════════════════════════════════════════════
#  ANALYSIS RESULTS
# ══════════════════════════════════════════════════════════

class AnalysisResultResponse(BaseModel):
    id: int
    connection_id: int
    market_risk: float
    funding_risk: float
    team_risk: float
    product_risk: float
    regulatory_risk: float
    competition_risk: float
    overall_risk: float
    success_probability: float
    simulation_data: Optional[dict] = None
    trend_data: Optional[dict] = None
    summary: Optional[str] = None
    created_at: datetime.datetime

    class Config:
        from_attributes = True


@app.get("/analysis/{connection_id}/latest", response_model=Optional[AnalysisResultResponse])
def get_latest_analysis(connection_id: int, db: Session = Depends(get_db)):
    """Get the latest analysis result for a given data source."""
    conn = db.query(DataSourceConnection).filter(DataSourceConnection.id == connection_id).first()
    if not conn:
        raise HTTPException(status_code=404, detail="Connection not found.")

    result = (
        db.query(AnalysisResult)
        .filter(AnalysisResult.connection_id == connection_id)
        .order_by(AnalysisResult.created_at.desc())
        .first()
    )
    return result


@app.get("/analysis/all/latest", response_model=List[AnalysisResultResponse])
def get_all_latest_analysis(db: Session = Depends(get_db)):
    """Get the latest analysis result for each linked connection."""
    connections = (
        db.query(DataSourceConnection)
        .filter(DataSourceConnection.linked_to_engine == True)
        .all()
    )

    results = []
    for conn in connections:
        result = (
            db.query(AnalysisResult)
            .filter(AnalysisResult.connection_id == conn.id)
            .order_by(AnalysisResult.created_at.desc())
            .first()
        )
        if result:
            results.append(result)

    return results

# ══════════════════════════════════════════════════════════
#  ML ENGINE
# ══════════════════════════════════════════════════════════

from models import StartupDataset, MLModelResult
from ml_engine import MLPipeline, FEATURE_COLS
from generate_dataset import generate as generate_synthetic


class PredictRequest(BaseModel):
    industry_growth_rate: float
    competition_density: float
    initial_capital: float
    monthly_burn: float
    founder_experience_years: float
    team_size: int
    customer_acquisition_cost: float
    lifetime_value: float
    time_to_market: float
    market_size: float


class MLModelResultResponse(BaseModel):
    id: int
    run_label: str
    model_name: str
    accuracy: float
    precision_score: float
    recall: float
    f1_score: float
    roc_auc: float
    cross_val_mean: float
    is_best: bool
    feature_importances: Optional[dict] = None
    confusion_matrix: Optional[list] = None
    training_time_seconds: float
    created_at: datetime.datetime

    class Config:
        from_attributes = True


# ────── POST /upload-startup-dataset ───────────────────
@app.post("/upload-startup-dataset")
def upload_startup_dataset(
    file: UploadFile = File(...),
    user_id: int = Form(...),
    db: Session = Depends(get_db),
):
    """Upload a startup CSV → store rows in startup_dataset table."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")

    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only .csv files accepted.")

    try:
        contents = file.file.read()
        df = pd.read_csv(io.BytesIO(contents))
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Failed to parse CSV: {exc}")

    required_cols = set(FEATURE_COLS + ["success"])
    missing = required_cols - set(df.columns)
    if missing:
        raise HTTPException(
            status_code=400,
            detail=f"Missing columns: {', '.join(sorted(missing))}",
        )

    df = df.dropna(how="all")
    count = 0
    for _, row in df.iterrows():
        record = StartupDataset(
            user_id=user_id,
            **{col: row[col] for col in FEATURE_COLS + ["success"]},
        )
        db.add(record)
        count += 1

    db.commit()
    return {"message": f"{count} rows inserted into startup_dataset.", "rows_inserted": count}


# ────── POST /generate-dataset ────────────────────────
@app.post("/generate-dataset")
def generate_dataset_endpoint(
    rows: int = 1000,
    seed: int = 42,
    db: Session = Depends(get_db),
):
    """Generate synthetic startup data for testing."""
    data = generate_synthetic(rows, seed)
    for row in data:
        db.add(StartupDataset(**row))
    db.commit()

    success_count = sum(1 for r in data if r["success"] == 1)
    return {
        "message": f"{len(data)} synthetic rows generated.",
        "rows_inserted": len(data),
        "success_count": success_count,
        "failure_count": len(data) - success_count,
    }


# ────── POST /train-models ────────────────────────────
@app.post("/train-models")
def train_models_endpoint(db: Session = Depends(get_db)):
    """Train all 12 ML models in parallel. Returns ranked results."""
    pipeline = MLPipeline(db=db)
    try:
        results = pipeline.run()
        return {
            "message": f"Training complete. {len(results)} models evaluated.",
            "best_model": next((r["model_name"] for r in results if r["is_best"]), None),
            "results": results,
        }
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Training failed: {exc}")


# ────── POST /predict ─────────────────────────────────
@app.post("/predict")
def predict_endpoint(body: PredictRequest):
    """Predict startup survival probability using the best trained model."""
    features = body.model_dump()
    try:
        result = MLPipeline.predict(features)
        return {"success": True, **result}
    except FileNotFoundError:
        raise HTTPException(
            status_code=400,
            detail="No trained model found. Run /train-models first.",
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {exc}")


# ────── GET /model-results ────────────────────────────
@app.get("/model-results", response_model=List[MLModelResultResponse])
def get_model_results(run_label: Optional[str] = None, db: Session = Depends(get_db)):
    """Get all model metrics for dashboard cards. Optionally filter by run_label."""
    query = db.query(MLModelResult)
    if run_label:
        query = query.filter(MLModelResult.run_label == run_label)
    else:
        # Get latest run
        latest = (
            db.query(MLModelResult.run_label)
            .order_by(MLModelResult.created_at.desc())
            .first()
        )
        if latest:
            query = query.filter(MLModelResult.run_label == latest[0])

    return query.order_by(MLModelResult.roc_auc.desc()).all()


# ── Health ──────────────────────────────────────────────
@app.get("/health")
@app.get("/api/health")
def health():
    return {"status": "ok", "service": "venture-iq-api", "engine": scheduler.status}


# ══════════════════════════════════════════════════════════
#  IDEA VALIDATION (CHATBOT)
# ══════════════════════════════════════════════════════════


class IdeaSubmitRequest(BaseModel):
    user_id: Optional[int] = None
    content: str = Field(..., min_length=1)
    model: str = "phi"  # Default to phi


class IdeaResponse(BaseModel):
    id: int
    user_id: Optional[int]
    content: str
    response: Optional[str]
    created_at: datetime.datetime

    class Config:
        from_attributes = True


@app.post("/ideas", response_model=IdeaResponse, status_code=status.HTTP_201_CREATED)
def submit_idea(body: IdeaSubmitRequest, db: Session = Depends(get_db)):
    """Submit an idea for AI validation using Ollama."""
    
    # Validate model selection
    valid_models = ["phi", "gemma", "tinyllama"]
    selected_model = body.model.lower()
    if selected_model not in valid_models:
        # Fallback or error? Let's error to be explicit, or fallback to phi.
        # Given the UI will control this, strictly enforcing is good practice.
        if selected_model not in valid_models:
             selected_model = "phi"

    system_prompt = (
        "You are a Tier-1 Venture Capital Analyst known for brutal honesty and deep market insight. "
        "Your goal is to dissect startup ideas, identifying fatal flaws and massive opportunities."
    )

    user_prompt = (
        f"Analyze the following startup idea: \"{body.content}\"\n\n"
        "Provide a structured analysis with the following sections:\n"
        "1. **Market Opportunity**: unique selling point, market size, and timing.\n"
        "2. **Competitive Landscape**: who are the incumbents and what is the moat?\n"
        "3. **Execution Risks**: technical, go-to-market, and regulatory, financial challenges.\n"
        "4. **Verdict**: A definitive 'Invest' or 'Pass' with a one-sentence rationale.\n\n"
        "Think step-by-step and be concise but insightful."
    )

    try:
        # Call Ollama API
        ollama_base_url = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
        response = requests.post(
            f"{ollama_base_url}/api/generate",
            json={
                "model": selected_model,
                "prompt": user_prompt,
                "system": system_prompt,
                "stream": False
            },
            timeout=600  # generous timeout for local inference
        )
        response.raise_for_status()
        ai_response = response.json().get("response", "Analysis failed to generate.")
    except Exception as e:
        print(f"Ollama Error: {e}")
        ai_response = (
            "⚠️ AI Analysis Unavailable. Please ensure Ollama is running locally on port 11434 "
            "and the selected model is pulled (e.g., `ollama pull phi`).\n\n"
            f"Error details: {str(e)}"
        )

    idea = Idea(
        user_id=body.user_id,
        content=body.content,
        response=ai_response
    )
    db.add(idea)
    db.commit()
    db.refresh(idea)
    return idea


