"""
VentureIQ Sync Scheduler
────────────────────────
Background async loop that periodically:
  1. Iterates over all active DataSourceConnections linked to the engine
  2. Tests connectivity
  3. Introspects tables & pulls data snapshots
  4. Triggers the analysis engine on fresh data
  5. Updates connection status and timestamps
"""

from __future__ import annotations

import asyncio
import logging
import datetime
from typing import Any

from sqlalchemy import create_engine as sa_create_engine, inspect, text
from sqlalchemy.orm import Session

from database import SessionLocal
from models import DataSourceConnection
from analysis_engine import AnalysisEngine

logger = logging.getLogger("ventureiq.scheduler")

# ═══════════════════════════════════════════════════════════
#  Connection URL builder
# ═══════════════════════════════════════════════════════════

ENGINE_DRIVERS: dict[str, str] = {
    "postgresql": "postgresql+psycopg2",
    "mysql": "mysql+pymysql",
    "sqlite": "sqlite",
    "mariadb": "mysql+pymysql",
}


def build_connection_url(conn: DataSourceConnection) -> str:
    """Build a SQLAlchemy-compatible connection URL from a DataSourceConnection."""
    driver = ENGINE_DRIVERS.get(conn.engine_type)
    if driver is None:
        raise ValueError(f"Unsupported engine type: {conn.engine_type}")

    if conn.engine_type == "sqlite":
        return f"sqlite:///{conn.database_name}"

    user_part = conn.username or ""
    if conn.password_encrypted:
        user_part += f":{conn.password_encrypted}"
    if user_part:
        user_part += "@"

    return f"{driver}://{user_part}{conn.host}:{conn.port}/{conn.database_name}"


# ═══════════════════════════════════════════════════════════
#  Connection tester
# ═══════════════════════════════════════════════════════════

def test_connection(conn: DataSourceConnection) -> tuple[bool, str, int]:
    """Test connectivity to an external database.

    Returns:
        (success, message, table_count)
    """
    try:
        url = build_connection_url(conn)
        ext_engine = sa_create_engine(url, pool_pre_ping=True, connect_args={"connect_timeout": 5} if conn.engine_type != "sqlite" else {})
        with ext_engine.connect() as c:
            c.execute(text("SELECT 1"))
        # Introspect table count
        inspector = inspect(ext_engine)
        tables = inspector.get_table_names()
        ext_engine.dispose()
        return True, "Connection successful", len(tables)
    except Exception as exc:
        msg = str(exc)
        return False, msg[:500], 0


# ═══════════════════════════════════════════════════════════
#  Data puller — introspect & sample from external DB
# ═══════════════════════════════════════════════════════════

def pull_external_data(conn: DataSourceConnection, max_rows: int = 5000) -> list[dict[str, Any]]:
    """Connect to the external DB, introspect tables, pull sample data."""
    url = build_connection_url(conn)
    ext_engine = sa_create_engine(url, pool_pre_ping=True)
    inspector = inspect(ext_engine)
    tables = inspector.get_table_names()

    all_rows: list[dict[str, Any]] = []

    with ext_engine.connect() as c:
        for table in tables[:20]:  # cap at 20 tables
            try:
                result = c.execute(text(f'SELECT * FROM "{table}" LIMIT {max_rows // max(len(tables), 1)}'))
                cols = list(result.keys())
                for row in result:
                    all_rows.append(dict(zip(cols, row)))
                    if len(all_rows) >= max_rows:
                        break
            except Exception:
                continue  # skip problematic tables

            if len(all_rows) >= max_rows:
                break

    ext_engine.dispose()
    return all_rows


# ═══════════════════════════════════════════════════════════
#  Sync Scheduler
# ═══════════════════════════════════════════════════════════

class SyncScheduler:
    """Background async scheduler that continuously refreshes databases
    and runs analysis."""

    def __init__(self, default_interval: int = 60):
        self.default_interval = default_interval
        self.running = False
        self._task: asyncio.Task | None = None
        self.engine = AnalysisEngine()
        self.last_run_at: datetime.datetime | None = None
        self.next_run_at: datetime.datetime | None = None
        self.total_runs: int = 0
        self.total_errors: int = 0

    @property
    def status(self) -> dict:
        return {
            "running": self.running,
            "last_run_at": self.last_run_at.isoformat() if self.last_run_at else None,
            "next_run_at": self.next_run_at.isoformat() if self.next_run_at else None,
            "total_runs": self.total_runs,
            "total_errors": self.total_errors,
            "default_interval_seconds": self.default_interval,
        }

    async def start(self) -> None:
        """Start the background sync loop."""
        if self.running:
            logger.warning("Scheduler already running")
            return
        self.running = True
        self._task = asyncio.create_task(self._loop())
        logger.info("Sync scheduler started (interval=%ds)", self.default_interval)

    async def stop(self) -> None:
        """Stop the background sync loop."""
        self.running = False
        if self._task:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
            self._task = None
        logger.info("Sync scheduler stopped")

    async def run_now(self) -> dict:
        """Trigger an immediate sync + analysis cycle."""
        return await asyncio.to_thread(self._sync_cycle)  # type: ignore

    # ── Internal loop ───────────────────────────────────────

    async def _loop(self) -> None:
        while self.running:
            self.next_run_at = datetime.datetime.utcnow() + datetime.timedelta(seconds=self.default_interval)
            try:
                await asyncio.sleep(self.default_interval)
                if not self.running:
                    break
                await asyncio.to_thread(self._sync_cycle)  # type: ignore
            except asyncio.CancelledError:
                break
            except Exception:
                logger.exception("Unexpected error in sync loop")
                self.total_errors += 1

    def _sync_cycle(self) -> dict:
        """Execute one full sync cycle across all linked connections."""
        db: Session = SessionLocal()
        results_summary: dict[str, Any] = {
            "timestamp": datetime.datetime.utcnow().isoformat(),
            "connections_processed": 0,
            "connections_failed": 0,
            "details": [],
        }

        try:
            connections = (
                db.query(DataSourceConnection)
                .filter(
                    DataSourceConnection.linked_to_engine == True,
                    DataSourceConnection.is_active == True,
                )
                .all()
            )

            for conn in connections:
                detail: dict[str, Any] = {"id": conn.id, "name": conn.name}
                try:
                    # Test connection first
                    ok, msg, table_count = test_connection(conn)
                    if not ok:
                        conn.status = "error"
                        conn.error_message = msg
                        detail["status"] = "connection_failed"
                        detail["error"] = msg
                        results_summary["connections_failed"] += 1
                        continue

                    conn.table_count = table_count
                    conn.status = "connected"
                    conn.error_message = None

                    # Run analysis
                    result = self.engine.run_analysis(db, conn)
                    detail["status"] = "success"
                    detail["risk"] = result.overall_risk
                    detail["success_probability"] = result.success_probability
                    results_summary["connections_processed"] += 1

                except Exception as exc:
                    error_msg = str(exc)
                    conn.status = "error"
                    conn.error_message = error_msg[:500]
                    detail["status"] = "analysis_failed"
                    detail["error"] = error_msg[:200]
                    results_summary["connections_failed"] += 1
                    logger.exception("Sync failed for connection %s", conn.name)

                results_summary["details"].append(detail)

            db.commit()

        finally:
            db.close()

        self.last_run_at = datetime.datetime.utcnow()
        self.total_runs += 1
        logger.info(
            "Sync cycle complete: %d processed, %d failed",
            results_summary["connections_processed"],
            results_summary["connections_failed"],
        )
        return results_summary


# ── Singleton instance ──────────────────────────────────
scheduler = SyncScheduler()
