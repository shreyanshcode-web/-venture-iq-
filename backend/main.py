from __future__ import annotations

import io
import json
import datetime
from typing import Optional

import bcrypt
import pandas as pd
from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Form, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session

from database import get_db, create_tables, engine
from models import Base, User, Project, CSVUpload, CSVRow

# ── App ─────────────────────────────────────────────────
app = FastAPI(
    title="VentureIQ API",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Lifecycle ───────────────────────────────────────────
@app.on_event("startup")
def on_startup():
    Base.metadata.create_all(bind=engine)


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


# ── Health ──────────────────────────────────────────────
@app.get("/health")
def health():
    return {"status": "ok"}
