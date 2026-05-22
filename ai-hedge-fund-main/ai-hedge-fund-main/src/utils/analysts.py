"""Constants and utilities related to analysts configuration."""

from src.agents import portfolio_manager
from src.agents.value_analyst import value_analyst_agent
from src.agents.growth_agent import growth_analyst_agent
from src.agents.technicals import technical_analyst_agent
from src.agents.macro_analyst import macro_analyst_agent
from src.agents.nassim_taleb import nassim_taleb_agent
from src.agents.sentiment import sentiment_analyst_agent
from src.agents.contrarian_analyst import contrarian_analyst_agent
from src.agents.fundamentals import fundamentals_analyst_agent

# Define analyst configuration - single source of truth for the 8 Core Agents
ANALYST_CONFIG = {
    "value_analyst": {
        "display_name": "Value Analyst",
        "description": "Intrinsic value & margin of safety",
        "investing_style": "Focuses on intrinsic value and margin of safety using P/E, P/B, and cash flows.",
        "agent_func": value_analyst_agent,
        "type": "analyst",
        "order": 0,
    },
    "growth_analyst": {
        "display_name": "Growth Analyst",
        "description": "Disruptive growth & PEG ratio",
        "investing_style": "Analyzes growth trends, innovation, and revenue momentum.",
        "agent_func": growth_analyst_agent,
        "type": "analyst",
        "order": 1,
    },
    "technical_analyst": {
        "display_name": "Technical Analyst",
        "description": "RSI, Bollinger, trend & momentum",
        "investing_style": "Focuses on chart patterns, moving averages, and market trends.",
        "agent_func": technical_analyst_agent,
        "type": "analyst",
        "order": 2,
    },
    "macro_analyst": {
        "display_name": "Macro Analyst",
        "description": "Global macro & sector rotation",
        "investing_style": "Focuses on macroeconomic trends, broad momentum, and top-down positioning.",
        "agent_func": macro_analyst_agent,
        "type": "analyst",
        "order": 3,
    },
    "risk_analyst": {
        "display_name": "Risk Analyst",
        "description": "Tail risk & antifragility",
        "investing_style": "Focuses on tail risk, via negativa, and asymmetric payoffs.",
        "agent_func": nassim_taleb_agent,
        "type": "analyst",
        "order": 4,
    },
    "sentiment_analyst": {
        "display_name": "Sentiment Analyst",
        "description": "News sentiment & insider signals",
        "investing_style": "Gauges market sentiment, insider trading behavior, and news sentiment.",
        "agent_func": sentiment_analyst_agent,
        "type": "analyst",
        "order": 5,
    },
    "contrarian_analyst": {
        "display_name": "Contrarian Analyst",
        "description": "Overvaluation & short signals",
        "investing_style": "Looks for overbought/oversold extremes to bet against the herd.",
        "agent_func": contrarian_analyst_agent,
        "type": "analyst",
        "order": 6,
    },
    "fundamentals_analyst": {
        "display_name": "Fundamentals Analyst",
        "description": "DCF, financial statements & models",
        "investing_style": "Delves deeply into financial statements and valuation ratios.",
        "agent_func": fundamentals_analyst_agent,
        "type": "analyst",
        "order": 7,
    },
}

# Derive ANALYST_ORDER from ANALYST_CONFIG for backwards compatibility
ANALYST_ORDER = [(config["display_name"], key) for key, config in sorted(ANALYST_CONFIG.items(), key=lambda x: x[1]["order"])]


def get_analyst_nodes():
    """Get the mapping of analyst keys to their (node_name, agent_func) tuples."""
    return {key: (f"{key}_agent", config["agent_func"]) for key, config in ANALYST_CONFIG.items()}


def get_agents_list():
    """Get the list of agents for API responses."""
    return [
        {
            "key": key,
            "display_name": config["display_name"],
            "description": config["description"],
            "investing_style": config["investing_style"],
            "order": config["order"]
        }
        for key, config in sorted(ANALYST_CONFIG.items(), key=lambda x: x[1]["order"])
    ]
