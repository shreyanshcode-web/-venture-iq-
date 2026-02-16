"""
VentureIQ Analysis Engine
─────────────────────────
Probabilistic analysis pipeline that processes ingested data and outputs:
  • Risk scores (market, funding, team, product, regulatory, competition)
  • Monte Carlo simulations (conservative / expected / aggressive)
  • Trend metrics (moving averages, growth rate, momentum)
"""

from __future__ import annotations

import json
import logging
import datetime
from dataclasses import dataclass, field, asdict
from typing import Any

import numpy as np
from sqlalchemy.orm import Session

from models import (
    DataSourceConnection,
    AnalysisRun,
    AnalysisResult,
    CSVRow,
    CSVUpload,
)

logger = logging.getLogger("ventureiq.engine")

# ═══════════════════════════════════════════════════════════
#  Data structures
# ═══════════════════════════════════════════════════════════

@dataclass
class RiskScores:
    market_risk: float = 0.0
    funding_risk: float = 0.0
    team_risk: float = 0.0
    product_risk: float = 0.0
    regulatory_risk: float = 0.0
    competition_risk: float = 0.0
    overall_risk: float = 0.0
    success_probability: float = 0.0


@dataclass
class SimulationPoint:
    year: str
    p10: float
    median: float
    p90: float


@dataclass
class TrendMetrics:
    growth_rate: float = 0.0
    momentum: float = 0.0
    moving_avg_short: float = 0.0
    moving_avg_long: float = 0.0
    volatility: float = 0.0
    direction: str = "neutral"   # "up" | "down" | "neutral"


@dataclass
class AnalysisOutput:
    risk_scores: RiskScores = field(default_factory=RiskScores)
    simulations: dict[str, list[dict]] = field(default_factory=dict)
    trend: TrendMetrics = field(default_factory=TrendMetrics)
    summary: str = ""


# ═══════════════════════════════════════════════════════════
#  Monte Carlo Simulator
# ═══════════════════════════════════════════════════════════

class MonteCarloSimulator:
    """Runs n-iteration Monte Carlo simulations to produce p10/median/p90
    projections across a configurable time horizon."""

    def __init__(
        self,
        n_simulations: int = 10_000,
        horizon_years: int = 5,
        seed: int | None = None,
    ):
        self.n_simulations = n_simulations
        self.horizon_years = horizon_years
        self.rng = np.random.default_rng(seed)

    def run(
        self,
        initial_value: float,
        annual_growth_mean: float,
        annual_growth_std: float,
        scenario: str = "expected",
    ) -> list[dict]:
        """Simulate growth trajectories and return percentile envelopes.

        Args:
            initial_value: Starting capital / revenue (in $K).
            annual_growth_mean: Average annual growth rate (e.g. 0.15 = 15 %).
            annual_growth_std: Standard deviation of annual growth.
            scenario: One of 'conservative', 'expected', 'aggressive'.

        Returns:
            List of {year, p10, median, p90} dicts.
        """
        # Scenario-specific drift adjustments
        drift_map = {
            "conservative": -0.10,
            "expected": 0.0,
            "aggressive": 0.15,
        }
        drift = drift_map.get(scenario, 0.0)
        adj_mean = annual_growth_mean + drift

        trajectories = np.zeros((self.n_simulations, self.horizon_years + 1))
        trajectories[:, 0] = initial_value

        for yr in range(1, self.horizon_years + 1):
            growth = self.rng.normal(adj_mean, annual_growth_std, self.n_simulations)
            trajectories[:, yr] = trajectories[:, yr - 1] * (1 + growth)
            # Floor at zero (no negative values)
            trajectories[:, yr] = np.maximum(trajectories[:, yr], 0)

        results: list[dict] = []
        for yr in range(self.horizon_years + 1):
            col = trajectories[:, yr]
            results.append({
                "year": f"Y{yr}",
                "p10": round(float(np.percentile(col, 10)), 1),  # type: ignore
                "median": round(float(np.median(col)), 1),  # type: ignore
                "p90": round(float(np.percentile(col, 90)), 1),  # type: ignore
            })

        return results


# ═══════════════════════════════════════════════════════════
#  Risk Probability Calculator
# ═══════════════════════════════════════════════════════════

class RiskCalculator:
    """Computes risk scores from ingested data using weighted scoring +
    Bayesian probability estimation."""

    # Column-name hints → risk category mapping (case-insensitive substring)
    RISK_HINTS: dict[str, str] = {
        "revenue": "funding_risk",
        "funding": "funding_risk",
        "burn": "funding_risk",
        "cash": "funding_risk",
        "market": "market_risk",
        "tam": "market_risk",
        "sam": "market_risk",
        "customer": "market_risk",
        "team": "team_risk",
        "employee": "team_risk",
        "headcount": "team_risk",
        "product": "product_risk",
        "feature": "product_risk",
        "bug": "product_risk",
        "nps": "product_risk",
        "regulation": "regulatory_risk",
        "compliance": "regulatory_risk",
        "legal": "regulatory_risk",
        "competitor": "competition_risk",
        "competition": "competition_risk",
        "churn": "competition_risk",
    }

    # Weights for each risk category in overall score
    CATEGORY_WEIGHTS: dict[str, float] = {
        "market_risk": 0.20,
        "funding_risk": 0.25,
        "team_risk": 0.15,
        "product_risk": 0.15,
        "regulatory_risk": 0.10,
        "competition_risk": 0.15,
    }

    def compute(self, rows: list[dict[str, Any]]) -> RiskScores:
        """Analyse row data and produce risk scores (0-100)."""
        if not rows:
            return RiskScores(success_probability=50.0)

        # Bucket numeric values by detected risk category
        buckets: dict[str, list[float]] = {k: [] for k in self.CATEGORY_WEIGHTS}

        for row in rows:
            for col_name, value in row.items():
                if not isinstance(value, (int, float)):
                    try:
                        value = float(value)
                    except (ValueError, TypeError):
                        continue

                cat = self._classify_column(str(col_name))
                if cat:
                    buckets[cat].append(float(value))

        scores = RiskScores()
        for cat, values in buckets.items():
            if values:
                arr = np.array(values, dtype=float)
                # Coefficient of variation scaled to 0-100
                mean = np.mean(arr)
                std = np.std(arr)
                cv = (std / abs(mean)) if mean != 0 else 0
                # Bayesian-inspired scoring: higher CV → more uncertainty → higher risk
                risk = min(100.0, cv * 100 * 1.5)
                # Add a base-rate prior of 20 to prevent near-zero scores
                risk = (risk * 0.7) + (20 * 0.3)
                setattr(scores, cat, round(risk, 1))
            else:
                # No data for this category → moderate uncertainty
                setattr(scores, cat, 35.0)

        # Weighted overall risk
        overall = sum(
            getattr(scores, cat) * w for cat, w in self.CATEGORY_WEIGHTS.items()
        )
        scores.overall_risk = round(overall, 1)
        scores.success_probability = round(max(0, 100 - overall), 1)

        return scores

    def _classify_column(self, col: str) -> str | None:
        col_lower = col.lower()
        for hint, cat in self.RISK_HINTS.items():
            if hint in col_lower:
                return cat
        return None


# ═══════════════════════════════════════════════════════════
#  Trend Analyzer
# ═══════════════════════════════════════════════════════════

class TrendAnalyzer:
    """Detects growth/decline patterns, moving averages, and momentum."""

    def __init__(self, short_window: int = 3, long_window: int = 7):
        self.short_window = short_window
        self.long_window = long_window

    def analyze(self, values: list[float]) -> TrendMetrics:
        """Analyse a time-series of numeric values."""
        if len(values) < 2:
            return TrendMetrics()

        arr = np.array(values, dtype=float)

        # Growth rate: CAGR-style
        if arr[0] != 0:
            total_growth = (arr[-1] / arr[0]) - 1.0
            n_periods = len(arr) - 1
            cagr = (1 + total_growth) ** (1 / n_periods) - 1 if n_periods > 0 else 0
        else:
            cagr = 0.0

        # Moving averages
        ma_short = float(np.mean(arr[-self.short_window:])) if len(arr) >= self.short_window else float(np.mean(arr))
        ma_long = float(np.mean(arr[-self.long_window:])) if len(arr) >= self.long_window else float(np.mean(arr))

        # Momentum: difference of recent vs earlier averages
        midpoint = len(arr) // 2
        if midpoint > 0:
            recent = float(np.mean(arr[midpoint:]))
            earlier = float(np.mean(arr[:midpoint]))
            momentum = (recent - earlier) / abs(earlier) if earlier != 0 else 0.0
        else:
            momentum = 0.0

        # Volatility: annualised std of returns
        if len(arr) >= 3:
            returns = np.diff(arr) / np.abs(arr[:-1] + 1e-10)
            volatility = float(np.std(returns))
        else:
            volatility = 0.0

        # Direction
        if cagr > 0.02:
            direction = "up"
        elif cagr < -0.02:
            direction = "down"
        else:
            direction = "neutral"

        return TrendMetrics(
            growth_rate=round(cagr * 100, 2),
            momentum=round(momentum * 100, 2),
            moving_avg_short=round(ma_short, 2),
            moving_avg_long=round(ma_long, 2),
            volatility=round(volatility * 100, 2),
            direction=direction,
        )


# ═══════════════════════════════════════════════════════════
#  Main Analysis Engine
# ═══════════════════════════════════════════════════════════

class AnalysisEngine:
    """Orchestrates data ingestion → analysis → result storage."""

    def __init__(self):
        self.simulator = MonteCarloSimulator()
        self.risk_calc = RiskCalculator()
        self.trend_analyzer = TrendAnalyzer()

    # ── Public API ──────────────────────────────────────────

    def run_analysis(
        self,
        db: Session,
        connection: DataSourceConnection,
    ) -> AnalysisResult:
        """Run a full probabilistic analysis cycle for a connection.

        1. Create AnalysisRun record
        2. Pull data from the connection's ingested rows
        3. Compute risk scores
        4. Run Monte Carlo simulations
        5. Compute trend metrics
        6. Store AnalysisResult
        """
        run = AnalysisRun(
            connection_id=connection.id,
            status="running",
            started_at=datetime.datetime.utcnow(),
        )
        db.add(run)
        db.flush()

        try:
            # Gather data rows from CSV uploads linked to same user
            rows = self._gather_data(db, connection)

            # Risk calculation
            risk_scores = self.risk_calc.compute(rows)

            # Extract a primary numeric series for simulation & trend
            primary_series = self._extract_primary_series(rows)
            initial_value = primary_series[0] if primary_series else 1000.0

            # Estimate growth params from data
            growth_mean, growth_std = self._estimate_growth_params(primary_series)

            # Monte Carlo simulations
            sims = {}
            for scenario in ("conservative", "expected", "aggressive"):
                sims[scenario] = self.simulator.run(
                    initial_value=initial_value,
                    annual_growth_mean=growth_mean,
                    annual_growth_std=growth_std,
                    scenario=scenario,
                )

            # Trend analysis
            trend = self.trend_analyzer.analyze(primary_series) if primary_series else TrendMetrics()

            # Build summary
            summary = self._build_summary(risk_scores, trend, len(rows))

            # Save result
            result = AnalysisResult(
                connection_id=connection.id,
                run_id=run.id,
                market_risk=risk_scores.market_risk,
                funding_risk=risk_scores.funding_risk,
                team_risk=risk_scores.team_risk,
                product_risk=risk_scores.product_risk,
                regulatory_risk=risk_scores.regulatory_risk,
                competition_risk=risk_scores.competition_risk,
                overall_risk=risk_scores.overall_risk,
                success_probability=risk_scores.success_probability,
                simulation_data=sims,
                trend_data=asdict(trend),
                summary=summary,
            )
            db.add(result)

            # Update run status
            run.status = "completed"
            run.completed_at = datetime.datetime.utcnow()
            run.rows_processed = len(rows)

            # Update connection
            connection.last_sync_at = datetime.datetime.utcnow()
            connection.status = "connected"
            connection.error_message = None

            db.commit()
            db.refresh(result)
            logger.info(
                "Analysis complete for connection %s — %d rows, risk=%.1f%%",
                connection.name,
                len(rows),
                risk_scores.overall_risk,
            )
            return result

        except Exception as exc:
            run.status = "failed"
            run.completed_at = datetime.datetime.utcnow()
            run.error_log = str(exc)
            connection.status = "error"
            connection.error_message = str(exc)[:500]
            db.commit()
            logger.exception("Analysis failed for connection %s", connection.name)
            raise

    # ── Internal helpers ────────────────────────────────────

    def _gather_data(self, db: Session, connection: DataSourceConnection) -> list[dict]:
        """Pull parsed row dicts from CSV uploads belonging to the connection's user."""
        uploads = (
            db.query(CSVUpload)
            .filter(CSVUpload.user_id == connection.user_id)
            .order_by(CSVUpload.created_at.desc())
            .limit(10)
            .all()
        )

        rows: list[dict] = []
        for upload in uploads:
            csv_rows = (
                db.query(CSVRow)
                .filter(CSVRow.upload_id == upload.id)
                .order_by(CSVRow.row_index)
                .all()
            )
            for cr in csv_rows:
                try:
                    rows.append(json.loads(cr.data))
                except (json.JSONDecodeError, TypeError):
                    continue

        return rows

    def _extract_primary_series(self, rows: list[dict]) -> list[float]:
        """Find the first numeric column with enough data and return its values."""
        if not rows:
            return []

        # Try common financial column names first
        priority_cols = [
            "revenue", "sales", "income", "profit", "cash", "funding",
            "valuation", "mrr", "arr", "gmv", "amount", "value",
        ]
        all_cols = list(rows[0].keys()) if rows else []

        # Sort columns: priority first, then alphabetical
        ordered = sorted(
            all_cols,
            key=lambda c: next(
                (i for i, p in enumerate(priority_cols) if p in c.lower()),
                len(priority_cols),
            ),
        )

        for col in ordered:
            series: list[float] = []
            for row in rows:
                val = row.get(col)
                if val is None:
                    continue
                try:
                    series.append(float(val))
                except (ValueError, TypeError):
                    break
            if len(series) >= 3:
                return series

        return []

    def _estimate_growth_params(self, series: list[float]) -> tuple[float, float]:
        """Estimate mean and std of period-over-period growth from a numeric series."""
        if len(series) < 2:
            return 0.10, 0.15  # defaults

        arr = np.array(series, dtype=float)
        # Period-over-period growth rates
        prev = arr[:-1]
        prev = np.where(prev == 0, 1e-10, prev)  # avoid division by zero
        growth = (arr[1:] - prev) / np.abs(prev)

        return float(np.mean(growth)), max(float(np.std(growth)), 0.05)

    def _build_summary(self, risk: RiskScores, trend: TrendMetrics, n_rows: int) -> str:
        parts = [f"Analysed {n_rows} data points."]

        if risk.overall_risk < 33:
            parts.append("Overall risk profile is LOW — strong fundamentals detected.")
        elif risk.overall_risk < 66:
            parts.append("Overall risk profile is MODERATE — some areas need attention.")
        else:
            parts.append("Overall risk profile is HIGH — significant concerns identified.")

        parts.append(f"Success probability estimated at {risk.success_probability:.0f}%.")

        if trend.direction == "up":
            parts.append(f"Positive growth trend detected ({trend.growth_rate:+.1f}% CAGR).")
        elif trend.direction == "down":
            parts.append(f"Declining trend detected ({trend.growth_rate:+.1f}% CAGR).")
        else:
            parts.append("Growth trend is flat / neutral.")

        return " ".join(parts)
