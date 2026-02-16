import datetime
from sqlalchemy import (
    Boolean,
    Column,
    Integer,
    String,
    Text,
    Float,
    DateTime,
    ForeignKey,
    JSON,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship
from database import Base


# ── Users ───────────────────────────────────────────────
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(255), nullable=False)
    email = Column(String(255), nullable=False, unique=True, index=True)
    hashed_password = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)

    projects = relationship("Project", back_populates="owner", cascade="all, delete-orphan")


# ── Projects ────────────────────────────────────────────
class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)

    owner = relationship("User", back_populates="projects")
    csv_uploads = relationship("CSVUpload", back_populates="project", cascade="all, delete-orphan")


# ── CSV Uploads (metadata) ──────────────────────────────
class CSVUpload(Base):
    __tablename__ = "csv_uploads"

    id = Column(Integer, primary_key=True, autoincrement=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    filename = Column(String(512), nullable=False)
    row_count = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)

    project = relationship("Project", back_populates="csv_uploads")
    user = relationship("User")
    rows = relationship("CSVRow", back_populates="upload", cascade="all, delete-orphan")


# ── CSV Rows (actual data) ──────────────────────────────
class CSVRow(Base):
    __tablename__ = "csv_rows"

    id = Column(Integer, primary_key=True, autoincrement=True)
    upload_id = Column(Integer, ForeignKey("csv_uploads.id", ondelete="CASCADE"), nullable=False, index=True)
    row_index = Column(Integer, nullable=False)
    data = Column(Text, nullable=False)  # JSON‑serialised row

    upload = relationship("CSVUpload", back_populates="rows")


# ── Data Source Connections ─────────────────────────────
class DataSourceConnection(Base):
    __tablename__ = "data_source_connections"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    engine_type = Column(String(50), nullable=False)        # postgresql, mysql, sqlite, mongodb, etc.
    host = Column(String(512), nullable=False)
    port = Column(Integer, nullable=False)
    database_name = Column(String(255), nullable=False)
    username = Column(String(255), nullable=True)
    password_encrypted = Column(Text, nullable=True)         # stored encrypted
    sync_interval_seconds = Column(Integer, nullable=False, default=60)
    is_active = Column(Boolean, nullable=False, default=True)
    linked_to_engine = Column(Boolean, nullable=False, default=False)
    status = Column(String(50), nullable=False, default="disconnected")  # connected | disconnected | error | testing
    last_sync_at = Column(DateTime, nullable=True)
    table_count = Column(Integer, nullable=False, default=0)
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)

    user = relationship("User")
    analysis_runs = relationship("AnalysisRun", back_populates="connection", cascade="all, delete-orphan")
    analysis_results = relationship("AnalysisResult", back_populates="connection", cascade="all, delete-orphan")


# ── Analysis Runs ───────────────────────────────────────
class AnalysisRun(Base):
    """Tracks each execution of the analysis engine for a given connection."""
    __tablename__ = "analysis_runs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    connection_id = Column(Integer, ForeignKey("data_source_connections.id", ondelete="CASCADE"), nullable=False, index=True)
    status = Column(String(50), nullable=False, default="pending")  # pending | running | completed | failed
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    rows_processed = Column(Integer, nullable=False, default=0)
    error_log = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)

    connection = relationship("DataSourceConnection", back_populates="analysis_runs")


# ── Analysis Results ────────────────────────────────────
class AnalysisResult(Base):
    """Stores computed probabilistic analysis outputs."""
    __tablename__ = "analysis_results"

    id = Column(Integer, primary_key=True, autoincrement=True)
    connection_id = Column(Integer, ForeignKey("data_source_connections.id", ondelete="CASCADE"), nullable=False, index=True)
    run_id = Column(Integer, ForeignKey("analysis_runs.id", ondelete="SET NULL"), nullable=True, index=True)

    # Risk scores (0-100)
    market_risk = Column(Float, nullable=False, default=0.0)
    funding_risk = Column(Float, nullable=False, default=0.0)
    team_risk = Column(Float, nullable=False, default=0.0)
    product_risk = Column(Float, nullable=False, default=0.0)
    regulatory_risk = Column(Float, nullable=False, default=0.0)
    competition_risk = Column(Float, nullable=False, default=0.0)
    overall_risk = Column(Float, nullable=False, default=0.0)
    success_probability = Column(Float, nullable=False, default=0.0)  # 0-100

    # Monte Carlo simulation data (JSON: {conservative:[], expected:[], aggressive:[]})
    simulation_data = Column(JSON, nullable=True)

    # Trend metrics (JSON)
    trend_data = Column(JSON, nullable=True)

    # Summary text from analysis
    summary = Column(Text, nullable=True)

    created_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)

    connection = relationship("DataSourceConnection", back_populates="analysis_results")
    run = relationship("AnalysisRun")


# ── Startup Dataset (ML features) ──────────────────────
class StartupDataset(Base):
    __tablename__ = "startup_dataset"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True)
    industry_growth_rate = Column(Float, nullable=False)
    competition_density = Column(Float, nullable=False)
    initial_capital = Column(Float, nullable=False)
    monthly_burn = Column(Float, nullable=False)
    founder_experience_years = Column(Float, nullable=False)
    team_size = Column(Integer, nullable=False)
    customer_acquisition_cost = Column(Float, nullable=False)
    lifetime_value = Column(Float, nullable=False)
    time_to_market = Column(Float, nullable=False)
    market_size = Column(Float, nullable=False)
    success = Column(Integer, nullable=False)  # 0 or 1
    created_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)


# ── ML Model Results ───────────────────────────────────
class MLModelResult(Base):
    __tablename__ = "ml_model_results"

    id = Column(Integer, primary_key=True, autoincrement=True)
    run_label = Column(String(100), nullable=False, index=True)  # groups results from one training run
    model_name = Column(String(100), nullable=False)
    accuracy = Column(Float, nullable=False, default=0.0)
    precision_score = Column(Float, nullable=False, default=0.0)
    recall = Column(Float, nullable=False, default=0.0)
    f1_score = Column(Float, nullable=False, default=0.0)
    roc_auc = Column(Float, nullable=False, default=0.0)
    cross_val_mean = Column(Float, nullable=False, default=0.0)
    is_best = Column(Boolean, nullable=False, default=False)
    feature_importances = Column(JSON, nullable=True)
    confusion_matrix = Column(JSON, nullable=True)
    training_time_seconds = Column(Float, nullable=False, default=0.0)
    created_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)

    UniqueConstraint("run_label", "model_name", name="uq_run_model")


# ── Ideas (AI Validation) ──────────────────────────────
class Idea(Base):
    __tablename__ = "ideas"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True)
    content = Column(Text, nullable=False)
    response = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)

    user = relationship("User")

