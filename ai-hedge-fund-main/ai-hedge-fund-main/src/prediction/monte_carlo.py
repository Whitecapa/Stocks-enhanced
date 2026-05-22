"""
StockPulse AI — Monte Carlo Projection Engine
Projects stock prices to a user-specified target date using Monte Carlo simulation.
"""
import numpy as np
import pandas as pd
from datetime import date, datetime
from dataclasses import dataclass


@dataclass
class ProjectionResult:
    """Result of Monte Carlo projection to a specific target date."""
    target_date: str
    days_forward: int
    current_price: float
    median_price: float
    mean_price: float
    expected_return_pct: float
    probability_profit: float  # 0-100
    confidence_interval_95: tuple[float, float]
    confidence_interval_80: tuple[float, float]
    worst_case_5pct: float
    best_case_5pct: float
    all_simulated_paths: np.ndarray | None = None  # For chart visualization

    def to_dict(self) -> dict:
        return {
            "target_date": self.target_date,
            "days_forward": self.days_forward,
            "current_price": round(self.current_price, 2),
            "median_price": round(self.median_price, 2),
            "mean_price": round(self.mean_price, 2),
            "expected_return_pct": round(self.expected_return_pct, 2),
            "probability_profit": round(self.probability_profit, 1),
            "confidence_interval_95": [round(self.confidence_interval_95[0], 2), round(self.confidence_interval_95[1], 2)],
            "confidence_interval_80": [round(self.confidence_interval_80[0], 2), round(self.confidence_interval_80[1], 2)],
            "worst_case_5pct": round(self.worst_case_5pct, 2),
            "best_case_5pct": round(self.best_case_5pct, 2),
        }


@dataclass
class ScenarioResult:
    """A single scenario (Bullish, Base, Bearish)."""
    name: str
    probability: float  # 0-100
    target_price: float
    expected_return_pct: float
    description: str

    def to_dict(self) -> dict:
        return {
            "name": self.name,
            "probability": round(self.probability, 1),
            "target_price": round(self.target_price, 2),
            "expected_return_pct": round(self.expected_return_pct, 2),
            "description": self.description,
        }


def project_to_date(
    current_price: float,
    daily_returns: pd.Series,
    target_date: str,
    n_simulations: int = 1000,
    include_paths: bool = False,
) -> ProjectionResult:
    """
    Run Monte Carlo simulation to project price to a specific target date.

    Args:
        current_price: Current stock price
        daily_returns: Historical daily returns (pd.Series)
        target_date: Target date string (YYYY-MM-DD)
        n_simulations: Number of Monte Carlo simulations
        include_paths: Whether to include all simulated paths (for charting)

    Returns:
        ProjectionResult with statistics
    """
    target = datetime.strptime(target_date, "%Y-%m-%d").date()
    today = date.today()
    days_forward = max(1, (target - today).days)

    # Clean returns
    clean_returns = daily_returns.dropna()
    if len(clean_returns) < 5:
        # Not enough data, return current price as projection
        return ProjectionResult(
            target_date=target_date,
            days_forward=days_forward,
            current_price=current_price,
            median_price=current_price,
            mean_price=current_price,
            expected_return_pct=0.0,
            probability_profit=50.0,
            confidence_interval_95=(current_price * 0.8, current_price * 1.2),
            confidence_interval_80=(current_price * 0.9, current_price * 1.1),
            worst_case_5pct=current_price * 0.8,
            best_case_5pct=current_price * 1.2,
        )

    # Calculate drift and volatility from historical data
    mu = clean_returns.mean()
    sigma = clean_returns.std()

    # Generate random walks using Geometric Brownian Motion
    np.random.seed(42)  # Reproducibility
    random_walks = np.random.normal(mu, sigma, (n_simulations, days_forward))

    # Calculate cumulative returns and price paths
    cumulative_returns = np.cumsum(random_walks, axis=1)
    price_paths = current_price * np.exp(cumulative_returns)

    # Final prices at target date
    final_prices = price_paths[:, -1]

    # Calculate statistics
    median_price = float(np.median(final_prices))
    mean_price = float(np.mean(final_prices))

    result = ProjectionResult(
        target_date=target_date,
        days_forward=days_forward,
        current_price=current_price,
        median_price=median_price,
        mean_price=mean_price,
        expected_return_pct=((median_price - current_price) / current_price) * 100,
        probability_profit=float(np.mean(final_prices > current_price) * 100),
        confidence_interval_95=(
            float(np.percentile(final_prices, 2.5)),
            float(np.percentile(final_prices, 97.5)),
        ),
        confidence_interval_80=(
            float(np.percentile(final_prices, 10)),
            float(np.percentile(final_prices, 90)),
        ),
        worst_case_5pct=float(np.percentile(final_prices, 5)),
        best_case_5pct=float(np.percentile(final_prices, 95)),
    )

    if include_paths:
        # Sample 50 paths for visualization
        sample_idx = np.random.choice(n_simulations, min(50, n_simulations), replace=False)
        result.all_simulated_paths = price_paths[sample_idx]

    return result


def generate_scenarios(
    current_price: float,
    projection: ProjectionResult,
    agent_consensus: dict,
) -> list[ScenarioResult]:
    """
    Generate 3 scenarios (Bullish, Base, Bearish) with probabilities
    based on Monte Carlo results and agent consensus.
    """
    # Count bullish/bearish/neutral signals from agents
    bull_count = sum(1 for a in agent_consensus.values() if a.get("signal") == "bullish")
    bear_count = sum(1 for a in agent_consensus.values() if a.get("signal") == "bearish")
    total = max(len(agent_consensus), 1)

    bull_ratio = bull_count / total
    bear_ratio = bear_count / total

    # Adjust scenario probabilities based on agent consensus
    base_bull_prob = 30 + (bull_ratio * 20)  # 30-50%
    base_bear_prob = 20 + (bear_ratio * 20)  # 20-40%
    base_prob = 100 - base_bull_prob - base_bear_prob

    bullish = ScenarioResult(
        name="Bullish",
        probability=round(base_bull_prob, 1),
        target_price=projection.best_case_5pct,
        expected_return_pct=((projection.best_case_5pct - current_price) / current_price) * 100,
        description=f"Strong momentum continues. {bull_count}/{total} analysts are bullish. "
                    f"Price could reach ${projection.best_case_5pct:.2f} by {projection.target_date}.",
    )

    base_case = ScenarioResult(
        name="Base Case",
        probability=round(base_prob, 1),
        target_price=projection.median_price,
        expected_return_pct=projection.expected_return_pct,
        description=f"Most likely outcome based on historical patterns. "
                    f"Expected price: ${projection.median_price:.2f} ({projection.expected_return_pct:+.1f}%).",
    )

    bearish = ScenarioResult(
        name="Bearish",
        probability=round(base_bear_prob, 1),
        target_price=projection.worst_case_5pct,
        expected_return_pct=((projection.worst_case_5pct - current_price) / current_price) * 100,
        description=f"Downside risk scenario. {bear_count}/{total} analysts signal caution. "
                    f"Price could drop to ${projection.worst_case_5pct:.2f}.",
    )

    return [bullish, base_case, bearish]
