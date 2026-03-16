"""
VentureIQ ML Engine — 12-model parallel training pipeline (CPU-only).

Usage:
    from ml_engine import MLPipeline
    pipeline = MLPipeline()
    pipeline.run()                          # train all 12 models
    prob = pipeline.predict(features_dict)  # predict with best model
"""

from __future__ import annotations

import datetime
import time
import os
import warnings
from typing import Any

import numpy as np
import pandas as pd
import joblib
from joblib import Parallel, delayed

from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.preprocessing import StandardScaler
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline as SKPipeline
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    confusion_matrix,
)

# Models
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import (
    RandomForestClassifier,
    GradientBoostingClassifier,
    AdaBoostClassifier,
    ExtraTreesClassifier,
)
from sklearn.svm import SVC
from sklearn.neural_network import MLPClassifier
from sklearn.neighbors import KNeighborsClassifier
from sklearn.naive_bayes import GaussianNB
from xgboost import XGBClassifier
from lightgbm import LGBMClassifier
try:
    from catboost import CatBoostClassifier
    HAS_CATBOOST = True
except ImportError:
    HAS_CATBOOST = False

from sqlalchemy.orm import Session
from database import SessionLocal
from models import StartupDataset, MLModelResult, TrainedModel, TrainedModelMetric, FeatureImportance

warnings.filterwarnings("ignore")

# ── Feature columns (order matters) ────────────────────
FEATURE_COLS = [
    "industry_growth_rate",
    "competition_density",
    "initial_capital",
    "monthly_burn",
    "founder_experience_years",
    "team_size",
    "customer_acquisition_cost",
    "lifetime_value",
    "time_to_market",
    "market_size",
]
TARGET_COL = "success"

MODEL_DIR = os.path.join(os.path.dirname(__file__), "saved_models")
os.makedirs(MODEL_DIR, exist_ok=True)


# ── Model definitions (all CPU-optimised) ──────────────
def _get_models() -> dict[str, Any]:
    return {
        "Logistic Regression": LogisticRegression(
            max_iter=1000, solver="lbfgs", n_jobs=-1, random_state=42
        ),
        "Random Forest": RandomForestClassifier(
            n_estimators=200, n_jobs=-1, random_state=42
        ),
        "XGBoost": XGBClassifier(
            n_estimators=200,
            tree_method="hist",
            n_jobs=-1,
            use_label_encoder=False,
            eval_metric="logloss",
            verbosity=0,
            random_state=42,
        ),
        "LightGBM": LGBMClassifier(
            n_estimators=200, n_jobs=-1, verbose=-1, random_state=42
        ),
        **({
            "CatBoost": CatBoostClassifier(
                iterations=200,
                task_type="CPU",
                verbose=0,
                random_state=42,
            )
        } if HAS_CATBOOST else {}),
        "Gradient Boosting": GradientBoostingClassifier(
            n_estimators=200, random_state=42
        ),
        "AdaBoost": AdaBoostClassifier(
            n_estimators=200, random_state=42, algorithm="SAMME"
        ),
        "ExtraTrees": ExtraTreesClassifier(
            n_estimators=200, n_jobs=-1, random_state=42
        ),
        "SVM": SVC(
            kernel="rbf", probability=True, random_state=42
        ),
        "MLP Classifier": MLPClassifier(
            hidden_layer_sizes=(128, 64),
            max_iter=500,
            random_state=42,
        ),
        "KNN": KNeighborsClassifier(
            n_neighbors=5, n_jobs=-1
        ),
        "Naive Bayes": GaussianNB(),
    }


# ── Single-model training function (called in parallel) ─
def _train_single_model(
    name: str,
    model: Any,
    X_train: np.ndarray,
    y_train: np.ndarray,
    X_test: np.ndarray,
    y_test: np.ndarray,
    cv_folds: int = 5,
) -> dict:
    """Train one model, evaluate it, return metrics dict."""
    start = time.perf_counter()

    model.fit(X_train, y_train)
    elapsed = time.perf_counter() - start

    y_pred = model.predict(X_test)
    y_proba = (
        model.predict_proba(X_test)[:, 1]
        if hasattr(model, "predict_proba")
        else model.decision_function(X_test)
    )

    # Cross-validation (ROC-AUC)
    cv_scores = cross_val_score(
        model, X_train, y_train, cv=cv_folds, scoring="roc_auc", n_jobs=-1
    )

    # Feature importances
    feat_imp = None
    if hasattr(model, "feature_importances_"):
        feat_imp = dict(zip(FEATURE_COLS, model.feature_importances_.tolist()))
    elif hasattr(model, "coef_"):
        feat_imp = dict(zip(FEATURE_COLS, np.abs(model.coef_[0]).tolist()))

    cm = confusion_matrix(y_test, y_pred).tolist()

    return {
        "model_name": name,
        "model_object": model,
        "accuracy": round(accuracy_score(y_test, y_pred), 4),
        "precision_score": round(precision_score(y_test, y_pred, zero_division=0), 4),
        "recall": round(recall_score(y_test, y_pred, zero_division=0), 4),
        "f1_score": round(f1_score(y_test, y_pred, zero_division=0), 4),
        "roc_auc": round(roc_auc_score(y_test, y_proba), 4),
        "cross_val_mean": round(float(cv_scores.mean()), 4),
        "feature_importances": feat_imp,
        "confusion_matrix": cm,
        "training_time_seconds": round(elapsed, 3),
    }


# ── Main pipeline class ────────────────────────────────
class MLPipeline:
    def __init__(self, db: Session | None = None):
        self._db = db
        self._scaler: StandardScaler | None = None
        self._imputer: SimpleImputer | None = None

    def _get_db(self) -> Session:
        if self._db is not None:
            return self._db
        return SessionLocal()

    def _close_db(self, db: Session) -> None:
        if self._db is None:
            db.close()

    # ── Load data ──────────────────────────────────────
    def load_data(self) -> pd.DataFrame:
        db = self._get_db()
        try:
            rows = db.query(StartupDataset).all()
            if not rows:
                raise ValueError("No data in startup_dataset table. Upload a CSV first.")
            data = []
            for r in rows:
                data.append({col: getattr(r, col) for col in FEATURE_COLS + [TARGET_COL]})
            return pd.DataFrame(data)
        finally:
            self._close_db(db)

    # ── Preprocess ─────────────────────────────────────
    def preprocess(self, df: pd.DataFrame) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
        X = df[FEATURE_COLS].values.astype(float)
        y = df[TARGET_COL].values.astype(int)

        self._imputer = SimpleImputer(strategy="median")
        X = self._imputer.fit_transform(X)

        self._scaler = StandardScaler()
        X = self._scaler.fit_transform(X)

        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42, stratify=y
        )
        return X_train, X_test, y_train, y_test

    # ── Train all models in parallel ───────────────────
    def train_all(
        self,
        X_train: np.ndarray,
        y_train: np.ndarray,
        X_test: np.ndarray,
        y_test: np.ndarray,
    ) -> list[dict]:
        models = _get_models()

        results: list[dict] = Parallel(n_jobs=-1, prefer="threads")(
            delayed(_train_single_model)(name, model, X_train, y_train, X_test, y_test)
            for name, model in models.items()
        )

        # Sort by ROC-AUC descending
        results.sort(key=lambda r: r["roc_auc"], reverse=True)

        # Mark best
        for i, r in enumerate(results):
            r["is_best"] = i == 0

        return results

    # ── Save results to DB ─────────────────────────────
    def save_results(self, results: list[dict], run_label: str) -> None:
        db = self._get_db()
        try:
            for r in results:
                # Legacy table (MLModelResult)
                record = MLModelResult(
                    run_label=run_label,
                    model_name=r["model_name"],
                    accuracy=r["accuracy"],
                    precision_score=r["precision_score"],
                    recall=r["recall"],
                    f1_score=r["f1_score"],
                    roc_auc=r["roc_auc"],
                    cross_val_mean=r["cross_val_mean"],
                    is_best=r["is_best"],
                    feature_importances=r["feature_importances"],
                    confusion_matrix=r["confusion_matrix"],
                    training_time_seconds=r["training_time_seconds"],
                )
                db.add(record)

                # New Prisma-matching tables
                import uuid
                def _cuid(): return str(uuid.uuid4())[:25]
                model_id = _cuid()

                trained = TrainedModel(
                    id=model_id,
                    name=r["model_name"],
                    algorithm=r["model_name"],
                    version=run_label,
                    description=f"Trained during run {run_label}",
                    rocAuc=r["roc_auc"],
                    accuracy=r["accuracy"],
                    isBest=r["is_best"],
                )
                db.add(trained)

                # Metrics
                for metric_name, metric_value in [
                    ("accuracy", r["accuracy"]),
                    ("precision", r["precision_score"]),
                    ("recall", r["recall"]),
                    ("f1_score", r["f1_score"]),
                    ("roc_auc", r["roc_auc"]),
                    ("cross_val_mean", r["cross_val_mean"]),
                    ("training_time_seconds", r["training_time_seconds"]),
                ]:
                    db.add(TrainedModelMetric(
                        id=_cuid(),
                        modelId=model_id,
                        metricName=metric_name,
                        metricValue=metric_value,
                    ))

                # Feature importances
                if r.get("feature_importances"):
                    for feat_name, importance in r["feature_importances"].items():
                        db.add(FeatureImportance(
                            id=_cuid(),
                            modelId=model_id,
                            featureName=feat_name,
                            importance=importance,
                        ))

            db.commit()
        finally:
            self._close_db(db)

    # ── Save best model to disk ────────────────────────
    def save_best_model(self, results: list[dict]) -> str:
        best = next(r for r in results if r["is_best"])
        model_path = os.path.join(MODEL_DIR, "best_model.pkl")
        scaler_path = os.path.join(MODEL_DIR, "scaler.pkl")
        imputer_path = os.path.join(MODEL_DIR, "imputer.pkl")
        meta_path = os.path.join(MODEL_DIR, "meta.pkl")

        joblib.dump(best["model_object"], model_path)
        joblib.dump(self._scaler, scaler_path)
        joblib.dump(self._imputer, imputer_path)
        joblib.dump(
            {"model_name": best["model_name"], "roc_auc": best["roc_auc"]},
            meta_path,
        )
        return model_path

    # ── Full pipeline run ──────────────────────────────
    def run(self, run_label: str | None = None) -> list[dict]:
        if run_label is None:
            run_label = datetime.datetime.utcnow().strftime("run_%Y%m%d_%H%M%S")

        print(f"[MLPipeline] Loading data...")
        df = self.load_data()
        print(f"[MLPipeline] {len(df)} rows loaded.")

        print(f"[MLPipeline] Preprocessing...")
        X_train, X_test, y_train, y_test = self.preprocess(df)

        print(f"[MLPipeline] Training 12 models in parallel...")
        results = self.train_all(X_train, y_train, X_test, y_test)

        best = next(r for r in results if r["is_best"])
        print(f"[MLPipeline] Best model: {best['model_name']} (ROC-AUC: {best['roc_auc']})")

        print(f"[MLPipeline] Saving results to DB (run: {run_label})...")
        self.save_results(results, run_label)

        print(f"[MLPipeline] Saving best model to disk...")
        path = self.save_best_model(results)
        print(f"[MLPipeline] Done. Model saved at: {path}")

        # Strip model objects before returning (not JSON-serialisable)
        for r in results:
            r.pop("model_object", None)

        return results

    # ── Predict with saved best model ──────────────────
    @staticmethod
    def predict(features: dict[str, float]) -> dict:
        model_path = os.path.join(MODEL_DIR, "best_model.pkl")
        scaler_path = os.path.join(MODEL_DIR, "scaler.pkl")
        imputer_path = os.path.join(MODEL_DIR, "imputer.pkl")
        meta_path = os.path.join(MODEL_DIR, "meta.pkl")

        if not os.path.exists(model_path):
            raise FileNotFoundError("No trained model found. Run the pipeline first.")

        model = joblib.load(model_path)
        scaler = joblib.load(scaler_path)
        imputer = joblib.load(imputer_path)
        meta = joblib.load(meta_path)

        # Build feature vector in correct order
        X = np.array([[features.get(col, 0.0) for col in FEATURE_COLS]])
        X = imputer.transform(X)
        X = scaler.transform(X)

        proba = model.predict_proba(X)[0][1] if hasattr(model, "predict_proba") else float(model.predict(X)[0])
        survival_pct = round(proba * 100, 2)

        return {
            "survival_probability": survival_pct,
            "model_used": meta["model_name"],
            "model_roc_auc": meta["roc_auc"],
        }


# ── Auto Feature Engineering ───────────────────────────
class AutoFeatureEngineer:
    """
    Automatically generates new features from existing ones.
    Currently supports: Interaction terms (multiplication) for top numerical features.
    """
    def __init__(self, top_n_features: int = 5):
        self.top_n = top_n_features
        self.selected_features: list[str] = []

    def fit(self, df: pd.DataFrame, feature_cols: list[str]) -> None:
        # Simple heuristic: use all provided cols or top N
        self.selected_features = feature_cols[:self.top_n]

    def transform(self, df: pd.DataFrame) -> pd.DataFrame:
        df_new = df.copy()
        # Generate interaction terms
        import itertools
        for col1, col2 in itertools.combinations(self.selected_features, 2):
            new_col_name = f"{col1}_x_{col2}"
            df_new[new_col_name] = df_new[col1] * df_new[col2]
        return df_new


# ── Drift Detection ────────────────────────────────────
class DriftDetector:
    """
    Detects data drift using Population Stability Index (PSI).
    """
    @staticmethod
    def calculate_psi(expected: np.ndarray, actual: np.ndarray, buckets: int = 10) -> float:
        """
        Calculate PSI for a single feature.
        PSI < 0.1: No significant shift
        PSI 0.1 - 0.25: Moderate shift
        PSI > 0.25: Significant shift
        """
        def scale_range(input, min, max):
            input += (1e-6)  # Avoid zero division
            return (input - min) / (max - min)

        breakpoints = np.linspace(0, 100, buckets + 1)
        
        # simple binning
        exp_percents = np.histogram(expected, bins=buckets)[0] / len(expected)
        act_percents = np.histogram(actual, bins=buckets)[0] / len(actual)

        # Avoid zero division
        exp_percents = np.where(exp_percents == 0, 0.0001, exp_percents)
        act_percents = np.where(act_percents == 0, 0.0001, act_percents)

        psi_value = np.sum((act_percents - exp_percents) * np.log(act_percents / exp_percents))
        return float(psi_value)

    def check_drift(self, ref_df: pd.DataFrame, curr_df: pd.DataFrame, feature_cols: list[str]) -> dict[str, float]:
        drift_scores = {}
        for col in feature_cols:
            if col in ref_df.columns and col in curr_df.columns:
                score = self.calculate_psi(ref_df[col].values, curr_df[col].values)
                drift_scores[col] = round(score, 4)
        return drift_scores

