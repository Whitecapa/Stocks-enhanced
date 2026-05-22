from langchain_core.messages import HumanMessage
from src.graph.state import AgentState, show_agent_reasoning
from src.utils.progress import progress
import json

from src.tools.api import get_prices

def macro_analyst_agent(state: AgentState, agent_id: str = "macro_analyst_agent"):
    """Analyzes broader market trends and momentum for macro positioning."""
    data = state["data"]
    end_date = data["end_date"]
    tickers = data["tickers"]
    
    macro_analysis = {}

    for ticker in tickers:
        progress.update_status(agent_id, ticker, "Analyzing macro trends & momentum")
        
        prices_data = get_prices(
            ticker=ticker,
            start_date=data["start_date"],
            end_date=end_date,
        )

        if not prices_data or len(prices_data) < 20:
            progress.update_status(agent_id, ticker, "Failed: Insufficient price data")
            continue
            
        prices = [p.close for p in prices_data]
        current_price = prices[-1]
        
        # Simple trend proxy (price vs moving average)
        sma_20 = sum(prices[-20:]) / 20
        trend_diff = (current_price - sma_20) / sma_20
        
        if trend_diff > 0.05:
            signal = "bullish"
            confidence = 70
            details = f"Strong upward macro momentum. Price is {trend_diff:.1%} above 20-day average."
        elif trend_diff < -0.05:
            signal = "bearish"
            confidence = 70
            details = f"Downward macro momentum. Price is {abs(trend_diff):.1%} below 20-day average."
        else:
            signal = "neutral"
            confidence = 50
            details = "Macro trends are currently neutral with no clear direction."

        reasoning = {
            "macro_signal": {
                "signal": signal,
                "details": details
            }
        }

        macro_analysis[ticker] = {
            "signal": signal,
            "confidence": confidence,
            "reasoning": reasoning,
        }

        progress.update_status(agent_id, ticker, "Done", analysis=json.dumps(reasoning))

    message = HumanMessage(
        content=json.dumps(macro_analysis),
        name=agent_id,
    )

    if state["metadata"]["show_reasoning"]:
        show_agent_reasoning(macro_analysis, "Macro Analyst")

    state["data"]["analyst_signals"][agent_id] = macro_analysis
    progress.update_status(agent_id, None, "Done")
    
    return {
        "messages": [message],
        "data": data,
    }
