"""
StockPulse AI — Data Layer (yfinance)
Replaces the paid Financial Datasets API with free yfinance data.
Supports global stocks: US (AAPL, NU), Brazil (.SA), Europe (.DE, .L), etc.
"""
import datetime
import logging
import os
import time
import pandas as pd
import numpy as np
import yfinance as yf

logger = logging.getLogger(__name__)

from src.data.cache import get_cache
from src.data.models import (
    CompanyNews,
    FinancialMetrics,
    Price,
    LineItem,
    InsiderTrade,
)

# Global cache instance
_cache = get_cache()

# TTL for cache entries (1 hour)
_CACHE_TTL = 3600
_cache_timestamps: dict[str, float] = {}


def _is_cache_valid(cache_key: str) -> bool:
    """Check if cache entry is still valid based on TTL."""
    ts = _cache_timestamps.get(cache_key)
    if ts is None:
        return False
    return (time.time() - ts) < _CACHE_TTL


def _set_cache_ts(cache_key: str):
    """Record cache timestamp."""
    _cache_timestamps[cache_key] = time.time()


def get_prices(ticker: str, start_date: str, end_date: str, api_key: str = None) -> list[Price]:
    """Fetch price data from cache or yfinance."""
    cache_key = f"{ticker}_{start_date}_{end_date}"

    if cached := _cache.get_prices(cache_key):
        if _is_cache_valid(f"prices_{cache_key}"):
            return [Price(**p) for p in cached]

    try:
        t = yf.Ticker(ticker)
        df = t.history(start=start_date, end=end_date, auto_adjust=False)

        if df.empty:
            logger.warning("No price data from yfinance for %s", ticker)
            return []

        prices = []
        for idx, row in df.iterrows():
            prices.append(Price(
                open=float(row.get("Open", 0)),
                close=float(row.get("Close", 0)),
                high=float(row.get("High", 0)),
                low=float(row.get("Low", 0)),
                volume=int(row.get("Volume", 0)),
                time=idx.strftime("%Y-%m-%d"),
            ))

        _cache.set_prices(cache_key, [p.model_dump() for p in prices])
        _set_cache_ts(f"prices_{cache_key}")
        return prices

    except Exception as e:
        logger.warning("Failed to fetch prices for %s: %s", ticker, e)
        return []


def get_financial_metrics(
    ticker: str,
    end_date: str,
    period: str = "ttm",
    limit: int = 10,
    api_key: str = None,
) -> list[FinancialMetrics]:
    """Fetch financial metrics from yfinance .info and .financials."""
    cache_key = f"{ticker}_{period}_{end_date}_{limit}"

    if cached := _cache.get_financial_metrics(cache_key):
        if _is_cache_valid(f"metrics_{cache_key}"):
            return [FinancialMetrics(**m) for m in cached]

    try:
        t = yf.Ticker(ticker)
        info = t.info or {}

        metrics = FinancialMetrics(
            ticker=ticker,
            report_period=end_date,
            period=period,
            currency=info.get("currency", "USD"),
            market_cap=info.get("marketCap"),
            enterprise_value=info.get("enterpriseValue"),
            price_to_earnings_ratio=info.get("trailingPE"),
            price_to_book_ratio=info.get("priceToBook"),
            price_to_sales_ratio=info.get("priceToSalesTrailing12Months"),
            enterprise_value_to_ebitda_ratio=info.get("enterpriseToEbitda"),
            enterprise_value_to_revenue_ratio=info.get("enterpriseToRevenue"),
            free_cash_flow_yield=_safe_div(info.get("freeCashflow"), info.get("marketCap")),
            peg_ratio=info.get("pegRatio"),
            gross_margin=info.get("grossMargins"),
            operating_margin=info.get("operatingMargins"),
            net_margin=info.get("profitMargins"),
            return_on_equity=info.get("returnOnEquity"),
            return_on_assets=info.get("returnOnAssets"),
            return_on_invested_capital=None,
            asset_turnover=None,
            inventory_turnover=None,
            receivables_turnover=None,
            days_sales_outstanding=None,
            operating_cycle=None,
            working_capital_turnover=None,
            current_ratio=info.get("currentRatio"),
            quick_ratio=info.get("quickRatio"),
            cash_ratio=None,
            operating_cash_flow_ratio=None,
            debt_to_equity=info.get("debtToEquity"),
            debt_to_assets=None,
            interest_coverage=None,
            revenue_growth=info.get("revenueGrowth"),
            earnings_growth=info.get("earningsGrowth"),
            book_value_growth=None,
            earnings_per_share_growth=None,
            free_cash_flow_growth=None,
            operating_income_growth=None,
            ebitda_growth=None,
            payout_ratio=info.get("payoutRatio"),
            earnings_per_share=info.get("trailingEps"),
            book_value_per_share=info.get("bookValue"),
            free_cash_flow_per_share=None,
        )

        result = [metrics]
        _cache.set_financial_metrics(cache_key, [m.model_dump() for m in result])
        _set_cache_ts(f"metrics_{cache_key}")
        return result

    except Exception as e:
        logger.warning("Failed to fetch metrics for %s: %s", ticker, e)
        return []


def search_line_items(
    ticker: str,
    line_items: list[str],
    end_date: str,
    period: str = "ttm",
    limit: int = 10,
    api_key: str = None,
) -> list[LineItem]:
    """Fetch financial line items from yfinance financials/balance_sheet/cashflow."""
    try:
        t = yf.Ticker(ticker)

        # Gather all financial data
        financials = t.financials if t.financials is not None else pd.DataFrame()
        balance = t.balance_sheet if t.balance_sheet is not None else pd.DataFrame()
        cashflow = t.cashflow if t.cashflow is not None else pd.DataFrame()

        # Combine all data sources
        all_data = pd.concat([financials, balance, cashflow], axis=0)

        if all_data.empty:
            return []

        results = []
        # Each column is a reporting period
        for col in all_data.columns[:limit]:
            report_date = col.strftime("%Y-%m-%d") if hasattr(col, "strftime") else str(col)

            item_data = {
                "ticker": ticker,
                "report_period": report_date,
                "period": period,
                "currency": "USD",
            }

            # Map requested line items to available data
            for line_item in line_items:
                # Try to find the line item in our data (case-insensitive fuzzy match)
                value = _find_line_item(all_data, col, line_item)
                if value is not None:
                    item_data[line_item] = float(value) if not pd.isna(value) else None

            results.append(LineItem(**item_data))

        return results[:limit]

    except Exception as e:
        logger.warning("Failed to fetch line items for %s: %s", ticker, e)
        return []


def get_insider_trades(
    ticker: str,
    end_date: str,
    start_date: str | None = None,
    limit: int = 1000,
    api_key: str = None,
) -> list[InsiderTrade]:
    """Fetch insider trades from yfinance."""
    cache_key = f"{ticker}_{start_date or 'none'}_{end_date}_{limit}"

    if cached := _cache.get_insider_trades(cache_key):
        if _is_cache_valid(f"insider_{cache_key}"):
            return [InsiderTrade(**trade) for trade in cached]

    try:
        t = yf.Ticker(ticker)
        insider_df = t.insider_transactions

        if insider_df is None or insider_df.empty:
            return []

        trades = []
        for _, row in insider_df.iterrows():
            trade_date = str(row.get("Start Date", row.get("Date", "")))
            if hasattr(row.get("Start Date", row.get("Date", None)), "strftime"):
                trade_date = row.get("Start Date", row.get("Date")).strftime("%Y-%m-%d")

            trades.append(InsiderTrade(
                ticker=ticker,
                issuer=None,
                name=str(row.get("Insider", row.get("Name", ""))),
                title=str(row.get("Position", row.get("Title", ""))),
                is_board_director=None,
                transaction_date=trade_date,
                transaction_shares=_safe_float(row.get("Shares", row.get("Transaction Shares"))),
                transaction_price_per_share=_safe_float(row.get("Value", 0)),
                transaction_value=None,
                shares_owned_before_transaction=None,
                shares_owned_after_transaction=None,
                security_title=str(row.get("Text", "")),
                filing_date=trade_date,
            ))

        if trades:
            _cache.set_insider_trades(cache_key, [t.model_dump() for t in trades])
            _set_cache_ts(f"insider_{cache_key}")

        return trades[:limit]

    except Exception as e:
        logger.warning("Failed to fetch insider trades for %s: %s", ticker, e)
        return []


def get_company_news(
    ticker: str,
    end_date: str,
    start_date: str | None = None,
    limit: int = 20,
    api_key: str = None,
) -> list[CompanyNews]:
    """Fetch company news from yfinance."""
    cache_key = f"{ticker}_{start_date or 'none'}_{end_date}_{limit}"

    if cached := _cache.get_company_news(cache_key):
        if _is_cache_valid(f"news_{cache_key}"):
            return [CompanyNews(**n) for n in cached]

    try:
        t = yf.Ticker(ticker)
        news_list = t.news or []

        news_items = []
        for item in news_list[:limit]:
            content = item.get("content", {}) if isinstance(item.get("content"), dict) else {}
            pub_date = content.get("pubDate", item.get("pubDate", ""))
            provider = content.get("provider", {})
            provider_name = provider.get("displayName", "Unknown") if isinstance(provider, dict) else str(provider) if provider else "Unknown"

            news_items.append(CompanyNews(
                ticker=ticker,
                title=content.get("title", item.get("title", "No title")),
                author=None,
                source=provider_name,
                date=pub_date[:10] if pub_date else end_date,
                url=content.get("canonicalUrl", {}).get("url", item.get("link", "")),
                sentiment=None,
            ))

        if news_items:
            _cache.set_company_news(cache_key, [n.model_dump() for n in news_items])
            _set_cache_ts(f"news_{cache_key}")

        return news_items

    except Exception as e:
        logger.warning("Failed to fetch news for %s: %s", ticker, e)
        return []


def get_market_cap(
    ticker: str,
    end_date: str,
    api_key: str = None,
) -> float | None:
    """Fetch market cap from yfinance."""
    try:
        t = yf.Ticker(ticker)
        info = t.info or {}
        return info.get("marketCap")
    except Exception as e:
        logger.warning("Failed to fetch market cap for %s: %s", ticker, e)
        return None


def prices_to_df(prices: list[Price]) -> pd.DataFrame:
    """Convert prices to a DataFrame."""
    df = pd.DataFrame([p.model_dump() for p in prices])
    df["Date"] = pd.to_datetime(df["time"])
    df.set_index("Date", inplace=True)
    numeric_cols = ["open", "close", "high", "low", "volume"]
    for col in numeric_cols:
        df[col] = pd.to_numeric(df[col], errors="coerce")
    df.sort_index(inplace=True)
    return df


def get_price_data(ticker: str, start_date: str, end_date: str, api_key: str = None) -> pd.DataFrame:
    """Get price data as DataFrame."""
    prices = get_prices(ticker, start_date, end_date, api_key=api_key)
    return prices_to_df(prices)


# ─── Helpers ──────────────────────────────────────────────

def _safe_div(a, b):
    """Safe division returning None on failure."""
    try:
        if a is None or b is None or b == 0:
            return None
        return float(a) / float(b)
    except (TypeError, ValueError, ZeroDivisionError):
        return None


def _safe_float(value):
    """Safely convert to float."""
    try:
        if value is None or (isinstance(value, float) and np.isnan(value)):
            return None
        return float(value)
    except (TypeError, ValueError):
        return None


def _find_line_item(all_data: pd.DataFrame, col, line_item: str):
    """Find a line item in financial data with fuzzy matching."""
    line_lower = line_item.lower().replace("_", " ")

    for idx in all_data.index:
        idx_lower = str(idx).lower().replace("_", " ")
        if line_lower in idx_lower or idx_lower in line_lower:
            return all_data.loc[idx, col]

    # Direct match attempt
    if line_item in all_data.index:
        return all_data.loc[line_item, col]

    return None
