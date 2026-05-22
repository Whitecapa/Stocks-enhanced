"""
StockPulse AI — Analysis API Route
Main endpoint that runs multi-agent analysis and returns converged results.
"""
import logging
from datetime import datetime, date
from dateutil.relativedelta import relativedelta
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from src.main import run_hedge_fund
from src.tools.api import get_prices, prices_to_df, get_financial_metrics
from src.prediction.convergence import converge_signals
import yfinance as yf

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api", tags=["analysis"])


class AnalyzeRequest(BaseModel):
    ticker: str = Field(..., description="Stock ticker symbol (e.g., AAPL, NU, MELI)")
    target_date: str = Field(..., description="Target projection date (YYYY-MM-DD)")
    model_name: str = Field(default="gemini-2.5-flash-preview-05-20")
    model_provider: str = Field(default="Google")


class TickerSearchResult(BaseModel):
    symbol: str
    name: str
    exchange: str
    type: str


@router.post("/analyze")
async def analyze_stock(request: AnalyzeRequest):
    """
    Run full multi-agent analysis on a stock and return converged recommendation.
    """
    ticker = request.ticker.upper().strip()
    target_date = request.target_date

    # Validate target date
    try:
        td = datetime.strptime(target_date, "%Y-%m-%d").date()
        if td <= date.today():
            raise HTTPException(400, "Target date must be in the future")
    except ValueError:
        raise HTTPException(400, "Invalid date format. Use YYYY-MM-DD")

    # Calculate analysis window (1 year of historical data)
    end_date = date.today().strftime("%Y-%m-%d")
    start_date = (date.today() - relativedelta(months=12)).strftime("%Y-%m-%d")

    # Validate ticker exists
    try:
        t = yf.Ticker(ticker)
        info = t.info or {}
        company_name = info.get("longName", info.get("shortName", ticker))
        if not info.get("regularMarketPrice") and not info.get("currentPrice"):
            # Try to get at least some price data
            hist = t.history(period="5d")
            if hist.empty:
                raise HTTPException(404, f"Ticker '{ticker}' not found or has no data")
    except HTTPException:
        raise
    except Exception as e:
        logger.warning("Ticker validation failed for %s: %s", ticker, e)
        raise HTTPException(404, f"Could not find ticker '{ticker}'. Check the symbol and try again.")

    # Get current price
    current_price = info.get("currentPrice") or info.get("regularMarketPrice") or info.get("previousClose", 0)
    if not current_price:
        prices = get_prices(ticker, start_date, end_date)
        if prices:
            current_price = prices[-1].close
        else:
            raise HTTPException(500, "Could not determine current price")

    # Build a simple portfolio for the analysis
    portfolio = {
        "cash": 100000,
        "margin_requirement": 0.0,
        "margin_used": 0.0,
        "positions": {
            ticker: {
                "long": 0, "short": 0,
                "long_cost_basis": 0.0, "short_cost_basis": 0.0,
                "short_margin_used": 0.0,
            }
        },
        "realized_gains": {ticker: {"long": 0.0, "short": 0.0}},
    }

    try:
        # Run the multi-agent hedge fund analysis
        result = run_hedge_fund(
            tickers=[ticker],
            start_date=start_date,
            end_date=end_date,
            portfolio=portfolio,
            show_reasoning=True,
            model_name=request.model_name,
            model_provider=request.model_provider,
        )

        analyst_signals = result.get("analyst_signals", {})

        # Get historical returns for Monte Carlo
        prices = get_prices(ticker, start_date, end_date)
        if prices:
            prices_df = prices_to_df(prices)
            daily_returns = prices_df["close"].pct_change().dropna()
        else:
            import pandas as pd
            daily_returns = pd.Series([0.001])  # Fallback

        # Get key fundamentals for display
        metrics = get_financial_metrics(ticker, end_date)
        fundamentals = {}
        if metrics:
            m = metrics[0]
            fundamentals = {
                "market_cap": m.market_cap,
                "pe_ratio": m.price_to_earnings_ratio,
                "pb_ratio": m.price_to_book_ratio,
                "roe": m.return_on_equity,
                "revenue_growth": m.revenue_growth,
                "profit_margin": m.net_margin,
                "debt_to_equity": m.debt_to_equity,
                "current_ratio": m.current_ratio,
                "eps": m.earnings_per_share,
            }

        # Converge all signals into final recommendation
        converged = converge_signals(
            ticker=ticker,
            analyst_signals=analyst_signals,
            current_price=current_price,
            daily_returns=daily_returns,
            target_date=target_date,
            company_name=company_name,
            fundamentals=fundamentals,
        )

        return converged.to_dict()

    except Exception as e:
        logger.error("Analysis failed for %s: %s", ticker, e, exc_info=True)
        raise HTTPException(500, f"Analysis failed: {str(e)}")


@router.get("/search/{query}")
async def search_tickers(query: str):
    """Search for stock tickers by name or symbol."""
    if len(query) < 1:
        return []

    try:
        # Use yfinance search
        results = []
        # Try direct ticker first
        t = yf.Ticker(query.upper())
        info = t.info or {}
        if info.get("longName") or info.get("shortName"):
            results.append({
                "symbol": query.upper(),
                "name": info.get("longName", info.get("shortName", "")),
                "exchange": info.get("exchange", ""),
                "type": info.get("quoteType", "EQUITY"),
            })
        return results[:10]
    except Exception:
        return []


@router.get("/health")
async def health():
    return {"status": "ok", "service": "StockPulse AI"}
