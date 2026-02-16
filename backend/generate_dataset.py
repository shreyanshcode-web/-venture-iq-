"""
Generate a realistic synthetic startup dataset and insert into MySQL.

Usage:
    python generate_dataset.py            # generates 1000 rows
    python generate_dataset.py --rows 5000
"""

from __future__ import annotations

import argparse
import numpy as np
from database import SessionLocal, create_tables
from models import StartupDataset


def generate(n: int = 1000, seed: int = 42) -> list[dict]:
    rng = np.random.default_rng(seed)
    rows = []

    for _ in range(n):
        industry_growth = rng.normal(0.08, 0.06)        # mean 8%, std 6%
        competition = rng.uniform(0.1, 1.0)              # 0.1 = low, 1.0 = saturated
        initial_capital = rng.lognormal(12, 1.2)         # median ~$160k
        monthly_burn = rng.lognormal(9.5, 0.8)           # median ~$13k
        founder_exp = max(0, rng.normal(6, 4))           # years
        team_size = max(1, int(rng.lognormal(1.5, 0.7))) # median ~4
        cac = rng.lognormal(4.5, 1.0)                    # median ~$90
        ltv = rng.lognormal(6, 1.2)                      # median ~$400
        time_to_market = max(1, rng.normal(12, 6))       # months
        market_size = rng.lognormal(20, 2)               # median ~$500M

        # Survival probability based on realistic factors
        score = (
            0.15 * np.clip(industry_growth / 0.15, 0, 1)
            + 0.15 * (1 - competition)
            + 0.10 * np.clip(initial_capital / 1_000_000, 0, 1)
            + 0.10 * np.clip(1 - monthly_burn / initial_capital, 0, 1)
            + 0.10 * np.clip(founder_exp / 15, 0, 1)
            + 0.05 * np.clip(team_size / 20, 0, 1)
            + 0.10 * np.clip(ltv / cac / 5, 0, 1) if cac > 0 else 0
            + 0.05 * np.clip(1 - time_to_market / 36, 0, 1)
            + 0.10 * np.clip(np.log10(max(market_size, 1)) / 12, 0, 1)
        )

        # Add noise and threshold
        score += rng.normal(0, 0.08)
        success = 1 if score > 0.45 else 0

        rows.append({
            "industry_growth_rate": round(float(industry_growth), 4),
            "competition_density": round(float(competition), 4),
            "initial_capital": round(float(initial_capital), 2),
            "monthly_burn": round(float(monthly_burn), 2),
            "founder_experience_years": round(float(founder_exp), 1),
            "team_size": int(team_size),
            "customer_acquisition_cost": round(float(cac), 2),
            "lifetime_value": round(float(ltv), 2),
            "time_to_market": round(float(time_to_market), 1),
            "market_size": round(float(market_size), 2),
            "success": success,
        })

    return rows


def insert_to_db(rows: list[dict]) -> int:
    create_tables()
    db = SessionLocal()
    try:
        for row in rows:
            db.add(StartupDataset(**row))
        db.commit()
        return len(rows)
    finally:
        db.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--rows", type=int, default=1000)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()

    print(f"Generating {args.rows} synthetic startup rows...")
    data = generate(args.rows, args.seed)

    success_count = sum(1 for r in data if r["success"] == 1)
    fail_count = len(data) - success_count
    print(f"  Success: {success_count} ({100*success_count/len(data):.1f}%)")
    print(f"  Failure: {fail_count} ({100*fail_count/len(data):.1f}%)")

    print("Inserting into database...")
    count = insert_to_db(data)
    print(f"Done. {count} rows inserted into startup_dataset table.")
