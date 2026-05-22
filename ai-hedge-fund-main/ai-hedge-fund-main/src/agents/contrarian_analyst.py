from langchain_core.messages import HumanMessage
from src.graph.state import AgentState, show_agent_reasoning
from src.utils.progress import progress
import json

from src.tools.api import get_prices, get_financial_metrics

def contrarian_analyst_agent(state: AgentState, agent_id: str = "contrarian_analyst_agent"):
    """Looks for overbought/oversold conditions to go against the crowd."""
    data = state["data"]
    end_date = data["end_date"]
    tickers = data["tickers"]
    
    contrarian_analysis = {}

    for ticker in tickers:
        progress.update_status(agent_id, ticker, "Searching for contrarian signals")
        
        prices_data = get_prices(ticker=ticker, start_date=data["start_date"], end_date=end_date)
        metrics_data = get_financial_metrics(ticker=ticker, end_date=end_date, period="ttm", limit=1)

        if not prices_data or len(prices_data) < 14:
            progress.update_status(agent_id, ticker, "Failed: Insufficient data")
            continue
            
        prices = [p.close for p in prices_data]
        
        # Calculate a simple 14-day RSI proxy
        gains = []
        losses = []
        for i in range(1, 14):
            change = prices[-i] - prices[-i-1]
            if change > 0:
                gains.append(change)
            else:
                losses.append(abs(change))
                
        avg_gain = sum(gains) / 14 if gains else 0
        avg_loss = sum(losses) / 14 if losses else 0.001
        
        rs = avg_gain / avg_loss
        rsi = 100 - (100 / (1 + rs))
        
        # Check valuation stretch
        pe_ratio = metrics_data[0].price_to_earnings_ratio if metrics_data and metrics_data[0].price_to_earnings_ratio else 15
        
        signal = "neutral"
        confidence = 50
        details = []
        
        if rsi > 75 and pe_ratio > 35:
            signal = "bearish"
            confidence = 85
            details.append(f"Highly overbought (RSI: {rsi:.1f}) and overvalued (P/E: {pe_ratio:.1f}). Short opportunity.")
        elif rsi < 25 and pe_ratio > 0 and pe_ratio < 15:
            signal = "bullish"
            confidence = 80
            details.append(f"Highly oversold (RSI: {rsi:.1f}) and cheap (P/E: {pe_ratio:.1f}). Deep value opportunity.")
        else:
            details.append(f"RSI is {rsi:.1f}, no extreme sentiment found to bet against.")

        reasoning = {
            "contrarian_signal": {
                "signal": signal,
                "details": " ".join(details)
            }
        }

        contrarian_analysis[ticker] = {
            "signal": signal,
            "confidence": confidence,
            "reasoning": reasoning,
        }

        progress.update_status(agent_id, ticker, "Done", analysis=json.dumps(reasoning))

    message = HumanMessage(
        content=json.dumps(contrarian_analysis),
        name=agent_id,
    )

    if state["metadata"]["show_reasoning"]:
        show_agent_reasoning(contrarian_analysis, "Contrarian Analyst")

    state["data"]["analyst_signals"][agent_id] = contrarian_analysis
    progress.update_status(agent_id, None, "Done")
    
    return {
        "messages": [message],
        "data": data,
    }
