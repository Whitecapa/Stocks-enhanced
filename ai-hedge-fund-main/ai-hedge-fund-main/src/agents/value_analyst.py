from langchain_core.messages import HumanMessage
from src.graph.state import AgentState, show_agent_reasoning
from src.utils.progress import progress
import json

from src.tools.api import get_financial_metrics

def value_analyst_agent(state: AgentState, agent_id: str = "value_analyst_agent"):
    """Analyzes intrinsic value and margin of safety."""
    data = state["data"]
    end_date = data["end_date"]
    tickers = data["tickers"]
    
    value_analysis = {}

    for ticker in tickers:
        progress.update_status(agent_id, ticker, "Fetching metrics for Value Analysis")
        
        financial_metrics = get_financial_metrics(
            ticker=ticker,
            end_date=end_date,
            period="ttm",
            limit=5,
        )

        if not financial_metrics:
            progress.update_status(agent_id, ticker, "Failed: No metrics found")
            continue

        metrics = financial_metrics[0]
        
        pe_ratio = metrics.price_to_earnings_ratio
        pb_ratio = metrics.price_to_book_ratio
        fcf_yield = metrics.free_cash_flow_yield
        
        score = 0
        details = []
        
        if pe_ratio and pe_ratio > 0 and pe_ratio < 20:
            score += 1
            details.append(f"P/E ({pe_ratio:.2f}) is attractive.")
        elif pe_ratio and pe_ratio >= 25:
            score -= 1
            details.append(f"P/E ({pe_ratio:.2f}) is expensive.")
            
        if pb_ratio and pb_ratio > 0 and pb_ratio < 3:
            score += 1
            details.append(f"P/B ({pb_ratio:.2f}) is attractive.")
        elif pb_ratio and pb_ratio >= 5:
            score -= 1
            details.append(f"P/B ({pb_ratio:.2f}) is expensive.")
            
        if fcf_yield and fcf_yield > 0.05:
            score += 1
            details.append(f"FCF Yield ({fcf_yield:.2%}) is strong.")
            
        if score >= 2:
            signal = "bullish"
        elif score <= -1:
            signal = "bearish"
        else:
            signal = "neutral"
            
        confidence = min(100, max(0, 50 + (score * 15)))

        reasoning = {
            "value_signal": {
                "signal": signal,
                "details": " ".join(details) if details else "Insufficient data for deep value analysis."
            }
        }

        value_analysis[ticker] = {
            "signal": signal,
            "confidence": confidence,
            "reasoning": reasoning,
        }

        progress.update_status(agent_id, ticker, "Done", analysis=json.dumps(reasoning))

    message = HumanMessage(
        content=json.dumps(value_analysis),
        name=agent_id,
    )

    if state["metadata"]["show_reasoning"]:
        show_agent_reasoning(value_analysis, "Value Analyst")

    state["data"]["analyst_signals"][agent_id] = value_analysis
    progress.update_status(agent_id, None, "Done")
    
    return {
        "messages": [message],
        "data": data,
    }
