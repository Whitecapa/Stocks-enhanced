"""
StockPulse AI — Convergence Engine
Combines signals from all 8 agents into a single unified recommendation
with probability-based scenarios and temporal projection.
"""
import json
from dataclasses import dataclass, field
from typing import Literal

from src.prediction.monte_carlo import (
    ProjectionResult,
    ScenarioResult,
    project_to_date,
    generate_scenarios,
)


# Agent personality metadata for UI display
AGENT_PERSONALITIES = {
    "value_analyst_agent": {
        "name": "Value Analyst",
        "personalities": ["Warren Buffett", "Ben Graham", "Charlie Munger", "Mohnish Pabrai"],
        "philosophy": "Seeks undervalued companies with strong competitive moats and margin of safety. Focuses on intrinsic value, DCF analysis, and long-term ownership.",
        "icon": "🧓",
    },
    "growth_analyst_agent": {
        "name": "Growth Analyst",
        "personalities": ["Cathie Wood", "Peter Lynch", "Phil Fisher"],
        "philosophy": "Invests in disruptive innovation and high-growth companies. Analyzes revenue growth, PEG ratio, and market opportunity.",
        "icon": "🚀",
    },
    "technical_analyst_agent": {
        "name": "Technical Analyst",
        "personalities": ["Quantitative Analysis"],
        "philosophy": "Uses chart patterns, trend analysis, momentum indicators (RSI, Bollinger, ADX) to identify optimal entry and exit points.",
        "icon": "📊",
    },
    "macro_analyst_agent": {
        "name": "Macro Analyst",
        "personalities": ["Stanley Druckenmiller", "Rakesh Jhunjhunwala"],
        "philosophy": "Analyzes macroeconomic trends, global sector rotation, and emerging market dynamics to identify asymmetric opportunities.",
        "icon": "🌍",
    },
    "risk_management_agent": {
        "name": "Risk Analyst",
        "personalities": ["Nassim Taleb"],
        "philosophy": "Focuses on tail risk, antifragility, and asymmetric payoffs. Uses barbell strategy and seeks positions with limited downside.",
        "icon": "⚡",
    },
    "sentiment_analyst_agent": {
        "name": "Sentiment Analyst",
        "personalities": ["Market Intelligence"],
        "philosophy": "Analyzes news sentiment, insider trading patterns, and social signals to gauge market mood and predict short-term movements.",
        "icon": "📰",
    },
    "contrarian_analyst_agent": {
        "name": "Contrarian Analyst",
        "personalities": ["Michael Burry", "Bill Ackman"],
        "philosophy": "Identifies overvalued assets and market bubbles. Makes contrarian bets against consensus and seeks activist opportunities.",
        "icon": "🔥",
    },
    "fundamentals_analyst_agent": {
        "name": "Fundamentals Analyst",
        "personalities": ["Aswath Damodaran"],
        "philosophy": "Deep analysis of financial statements, valuation models (DCF, comparables), and intrinsic value calculation with academic rigor.",
        "icon": "📚",
    },
}


@dataclass
class AgentDetail:
    """Detail of a single agent's analysis for UI display."""
    name: str
    personalities: list[str]
    philosophy: str
    icon: str
    signal: str  # bullish, bearish, neutral
    confidence: int  # 0-100
    key_insight: str = ""

    def to_dict(self) -> dict:
        return {
            "name": self.name,
            "personalities": self.personalities,
            "philosophy": self.philosophy,
            "icon": self.icon,
            "signal": self.signal,
            "confidence": self.confidence,
            "key_insight": self.key_insight,
        }


@dataclass
class ConvergedResult:
    """Final unified analysis result."""
    ticker: str
    company_name: str
    current_price: float
    action: str  # BUY, SELL, HOLD
    confidence: float  # 0-100
    risk_level: str  # LOW, MEDIUM, HIGH, VERY HIGH
    explanation: str
    projection: dict
    scenarios: list[dict]
    agent_details: list[dict]
    fundamentals_summary: dict = field(default_factory=dict)

    def to_dict(self) -> dict:
        return {
            "ticker": self.ticker,
            "company_name": self.company_name,
            "current_price": round(self.current_price, 2),
            "action": self.action,
            "confidence": round(self.confidence, 1),
            "risk_level": self.risk_level,
            "explanation": self.explanation,
            "projection": self.projection,
            "scenarios": self.scenarios,
            "agent_details": self.agent_details,
            "fundamentals_summary": self.fundamentals_summary,
        }


def converge_signals(
    ticker: str,
    analyst_signals: dict,
    current_price: float,
    daily_returns,
    target_date: str,
    company_name: str = "",
    fundamentals: dict = None,
) -> ConvergedResult:
    """
    Combine all agent signals into a single unified recommendation.

    Args:
        ticker: Stock ticker
        analyst_signals: Dict of {agent_id: {ticker: {signal, confidence, ...}}}
        current_price: Current stock price
        daily_returns: Historical daily returns (pd.Series)
        target_date: User-selected target date (YYYY-MM-DD)
        company_name: Company name for display
        fundamentals: Key fundamental metrics for summary

    Returns:
        ConvergedResult with unified recommendation
    """
    # 1. Extract and normalize signals from all agents
    agent_details = []
    signal_values = {"bullish": 1, "neutral": 0, "bearish": -1}
    weighted_sum = 0
    total_weight = 0

    # Weight by agent type (more weight to quantitative agents)
    agent_weights = {
        "value_analyst_agent": 0.15,
        "growth_analyst_agent": 0.12,
        "technical_analyst_agent": 0.18,
        "macro_analyst_agent": 0.10,
        "risk_management_agent": 0.15,
        "sentiment_analyst_agent": 0.08,
        "contrarian_analyst_agent": 0.10,
        "fundamentals_analyst_agent": 0.12,
    }

    agent_consensus = {}

    for agent_id, signals in analyst_signals.items():
        if agent_id.startswith("portfolio_manager"):
            continue

        ticker_signal = signals.get(ticker, {})
        signal = ticker_signal.get("signal", "neutral")
        confidence = ticker_signal.get("confidence", 50)

        # Get personality info
        personality = AGENT_PERSONALITIES.get(agent_id, {
            "name": agent_id,
            "personalities": [],
            "philosophy": "",
            "icon": "🤖",
        })

        # Extract key insight from reasoning
        reasoning = ticker_signal.get("reasoning", {})
        if isinstance(reasoning, dict):
            key_insight = _extract_key_insight(reasoning)
        elif isinstance(reasoning, str):
            key_insight = reasoning[:120]
        else:
            key_insight = ""

        detail = AgentDetail(
            name=personality["name"],
            personalities=personality["personalities"],
            philosophy=personality["philosophy"],
            icon=personality["icon"],
            signal=signal,
            confidence=int(confidence) if confidence else 50,
            key_insight=key_insight,
        )
        agent_details.append(detail)
        agent_consensus[agent_id] = {"signal": signal, "confidence": confidence}

        # Weighted voting
        weight = agent_weights.get(agent_id, 0.1)
        numeric_signal = signal_values.get(signal, 0)
        conf_weight = (confidence / 100) if confidence else 0.5
        weighted_sum += numeric_signal * weight * conf_weight
        total_weight += weight * conf_weight

    # 2. Determine final action
    if total_weight > 0:
        final_score = weighted_sum / total_weight
    else:
        final_score = 0

    if final_score > 0.2:
        action = "BUY"
    elif final_score < -0.2:
        action = "SELL"
    else:
        action = "HOLD"

    # Overall confidence based on consensus strength
    confidence = min(abs(final_score) * 100 * 1.5, 95)

    # 3. Risk level
    bull_count = sum(1 for a in agent_consensus.values() if a.get("signal") == "bullish")
    bear_count = sum(1 for a in agent_consensus.values() if a.get("signal") == "bearish")
    disagreement = min(bull_count, bear_count)

    if disagreement >= 3:
        risk_level = "VERY HIGH"
    elif disagreement >= 2:
        risk_level = "HIGH"
    elif disagreement >= 1:
        risk_level = "MEDIUM"
    else:
        risk_level = "LOW"

    # 4. Monte Carlo projection to user's target date
    projection = project_to_date(
        current_price=current_price,
        daily_returns=daily_returns,
        target_date=target_date,
        n_simulations=1000,
    )

    # 5. Generate scenarios
    scenarios = generate_scenarios(current_price, projection, agent_consensus)

    # 6. Generate explanation
    explanation = _generate_explanation(
        ticker, action, confidence, agent_details,
        projection, scenarios, risk_level, company_name,
    )

    # 7. Fundamentals summary
    fund_summary = fundamentals or {}

    return ConvergedResult(
        ticker=ticker,
        company_name=company_name or ticker,
        current_price=current_price,
        action=action,
        confidence=confidence,
        risk_level=risk_level,
        explanation=explanation,
        projection=projection.to_dict(),
        scenarios=[s.to_dict() for s in scenarios],
        agent_details=[a.to_dict() for a in agent_details],
        fundamentals_summary=fund_summary,
    )


def _extract_key_insight(reasoning: dict) -> str:
    """Extract a short key insight from agent reasoning."""
    # Try common keys
    for key in ["risk_adjustment", "reasoning", "summary", "signal"]:
        if key in reasoning and isinstance(reasoning[key], str):
            return reasoning[key][:120]

    # If reasoning has nested metrics, summarize top ones
    parts = []
    for k, v in list(reasoning.items())[:3]:
        if isinstance(v, (int, float)):
            parts.append(f"{k}: {v:.2f}")
        elif isinstance(v, str):
            parts.append(f"{k}: {v[:30]}")
    return ", ".join(parts) if parts else "Analysis completed"


def _generate_explanation(
    ticker, action, confidence, agent_details,
    projection, scenarios, risk_level, company_name,
) -> str:
    """Generate a human-readable explanation of the analysis."""
    bull_agents = [a for a in agent_details if a.signal == "bullish"]
    bear_agents = [a for a in agent_details if a.signal == "bearish"]
    neutral_agents = [a for a in agent_details if a.signal == "neutral"]

    name = company_name or ticker

    lines = [
        f"Based on the multi-agent analysis of {name} ({ticker}), "
        f"our system recommends **{action}** with {confidence:.0f}% confidence.",
        "",
        f"**Agent Consensus**: {len(bull_agents)} bullish, {len(neutral_agents)} neutral, {len(bear_agents)} bearish out of {len(agent_details)} analysts.",
    ]

    if bull_agents:
        names = ", ".join([a.name for a in bull_agents[:3]])
        lines.append(f"**Bullish signals from**: {names}.")

    if bear_agents:
        names = ", ".join([a.name for a in bear_agents[:3]])
        lines.append(f"**Bearish signals from**: {names}.")

    lines.append("")
    lines.append(
        f"**Projection to {projection.target_date}**: "
        f"Median price ${projection.median_price:.2f} "
        f"({projection.expected_return_pct:+.1f}%), "
        f"with {projection.probability_profit:.0f}% probability of profit."
    )
    lines.append(f"**Risk Level**: {risk_level}.")

    return "\n".join(lines)
