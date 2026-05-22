import { supabase } from './supabase';

// Curated list of major global stocks, European stocks, cryptos, and indices for instant offline matches
const POPULAR_TICKERS = [
  // US Tech Giants
  { symbol: 'AAPL', name: 'Apple Inc.', exchange: 'NASDAQ', type: 'EQUITY' },
  { symbol: 'MSFT', name: 'Microsoft Corporation', exchange: 'NASDAQ', type: 'EQUITY' },
  { symbol: 'NVDA', name: 'NVIDIA Corporation', exchange: 'NASDAQ', type: 'EQUITY' },
  { symbol: 'AMZN', name: 'Amazon.com, Inc.', exchange: 'NASDAQ', type: 'EQUITY' },
  { symbol: 'META', name: 'Meta Platforms, Inc.', exchange: 'NASDAQ', type: 'EQUITY' },
  { symbol: 'GOOGL', name: 'Alphabet Inc. (Class A)', exchange: 'NASDAQ', type: 'EQUITY' },
  { symbol: 'GOOG', name: 'Alphabet Inc. (Class C)', exchange: 'NASDAQ', type: 'EQUITY' },
  { symbol: 'TSLA', name: 'Tesla, Inc.', exchange: 'NASDAQ', type: 'EQUITY' },
  { symbol: 'NFLX', name: 'Netflix, Inc.', exchange: 'NASDAQ', type: 'EQUITY' },
  { symbol: 'AMD', name: 'Advanced Micro Devices, Inc.', exchange: 'NASDAQ', type: 'EQUITY' },
  { symbol: 'AVGO', name: 'Broadcom Inc.', exchange: 'NASDAQ', type: 'EQUITY' },
  { symbol: 'ASML', name: 'ASML Holding N.V.', exchange: 'NASDAQ', type: 'EQUITY' },
  { symbol: 'COST', name: 'Costco Wholesale Corporation', exchange: 'NASDAQ', type: 'EQUITY' },
  { symbol: 'ADBE', name: 'Adobe Inc.', exchange: 'NASDAQ', type: 'EQUITY' },
  { symbol: 'QCOM', name: 'QUALCOMM Incorporated', exchange: 'NASDAQ', type: 'EQUITY' },
  { symbol: 'TXN', name: 'Texas Instruments Incorporated', exchange: 'NASDAQ', type: 'EQUITY' },
  { symbol: 'INTC', name: 'Intel Corporation', exchange: 'NASDAQ', type: 'EQUITY' },
  { symbol: 'INTU', name: 'Intuit Inc.', exchange: 'NASDAQ', type: 'EQUITY' },
  { symbol: 'AMAT', name: 'Applied Materials, Inc.', exchange: 'NASDAQ', type: 'EQUITY' },
  { symbol: 'MU', name: 'Micron Technology, Inc.', exchange: 'NASDAQ', type: 'EQUITY' },
  { symbol: 'LRCX', name: 'Lam Research Corporation', exchange: 'NASDAQ', type: 'EQUITY' },
  { symbol: 'PANW', name: 'Palo Alto Networks, Inc.', exchange: 'NASDAQ', type: 'EQUITY' },
  { symbol: 'SNPS', name: 'Synopsys, Inc.', exchange: 'NASDAQ', type: 'EQUITY' },
  { symbol: 'CDNS', name: 'Cadence Design Systems, Inc.', exchange: 'NASDAQ', type: 'EQUITY' },
  { symbol: 'PLTR', name: 'Palantir Technologies Inc.', exchange: 'NYSE', type: 'EQUITY' },
  { symbol: 'CRM', name: 'Salesforce, Inc.', exchange: 'NYSE', type: 'EQUITY' },
  { symbol: 'NOW', name: 'ServiceNow, Inc.', exchange: 'NYSE', type: 'EQUITY' },
  { symbol: 'UBER', name: 'Uber Technologies, Inc.', exchange: 'NYSE', type: 'EQUITY' },
  { symbol: 'SHOP', name: 'Shopify Inc.', exchange: 'NYSE', type: 'EQUITY' },
  { symbol: 'SQ', name: 'Block, Inc.', exchange: 'NYSE', type: 'EQUITY' },
  { symbol: 'PYPL', name: 'PayPal Holdings, Inc.', exchange: 'NASDAQ', type: 'EQUITY' },
  { symbol: 'COIN', name: 'Coinbase Global, Inc.', exchange: 'NASDAQ', type: 'EQUITY' },
  { symbol: 'MSTR', name: 'MicroStrategy Incorporated', exchange: 'NASDAQ', type: 'EQUITY' },
  
  // Traditional US Giants
  { symbol: 'BRK-A', name: 'Berkshire Hathaway Inc. Class A', exchange: 'NYSE', type: 'EQUITY' },
  { symbol: 'BRK-B', name: 'Berkshire Hathaway Inc. Class B', exchange: 'NYSE', type: 'EQUITY' },
  { symbol: 'LLY', name: 'Eli Lilly and Company', exchange: 'NYSE', type: 'EQUITY' },
  { symbol: 'JPM', name: 'JPMorgan Chase & Co.', exchange: 'NYSE', type: 'EQUITY' },
  { symbol: 'V', name: 'Visa Inc.', exchange: 'NYSE', type: 'EQUITY' },
  { symbol: 'MA', name: 'Mastercard Incorporated', exchange: 'NYSE', type: 'EQUITY' },
  { symbol: 'WMT', name: 'Walmart Inc.', exchange: 'NYSE', type: 'EQUITY' },
  { symbol: 'UNH', name: 'UnitedHealth Group Incorporated', exchange: 'NYSE', type: 'EQUITY' },
  { symbol: 'HD', name: 'The Home Depot, Inc.', exchange: 'NYSE', type: 'EQUITY' },
  { symbol: 'PG', name: 'The Procter & Gamble Company', exchange: 'NYSE', type: 'EQUITY' },
  { symbol: 'JNJ', name: 'Johnson & Johnson', exchange: 'NYSE', type: 'EQUITY' },
  { symbol: 'MRK', name: 'Merck & Co., Inc.', exchange: 'NYSE', type: 'EQUITY' },
  { symbol: 'CVX', name: 'Chevron Corporation', exchange: 'NYSE', type: 'EQUITY' },
  { symbol: 'BAC', name: 'Bank of America Corporation', exchange: 'NYSE', type: 'EQUITY' },
  { symbol: 'ABBV', name: 'AbbVie Inc.', exchange: 'NYSE', type: 'EQUITY' },
  { symbol: 'PEP', name: 'PepsiCo, Inc.', exchange: 'NASDAQ', type: 'EQUITY' },
  { symbol: 'KO', name: 'The Coca-Cola Company', exchange: 'NYSE', type: 'EQUITY' },
  { symbol: 'XOM', name: 'Exxon Mobil Corporation', exchange: 'NYSE', type: 'EQUITY' },
  { symbol: 'TMO', name: 'Thermo Fisher Scientific Inc.', exchange: 'NYSE', type: 'EQUITY' },
  { symbol: 'DIS', name: 'The Walt Disney Company', exchange: 'NYSE', type: 'EQUITY' },
  { symbol: 'NKE', name: 'NIKE, Inc.', exchange: 'NYSE', type: 'EQUITY' },
  { symbol: 'MCD', name: 'McDonald\'s Corporation', exchange: 'NYSE', type: 'EQUITY' },
  { symbol: 'CAT', name: 'Caterpillar Inc.', exchange: 'NYSE', type: 'EQUITY' },
  { symbol: 'SBUX', name: 'Starbucks Corporation', exchange: 'NASDAQ', type: 'EQUITY' },
  { symbol: 'GE', name: 'General Electric Company', exchange: 'NYSE', type: 'EQUITY' },
  { symbol: 'IBM', name: 'International Business Machines', exchange: 'NYSE', type: 'EQUITY' },
  
  // Spanish & European Giants
  { symbol: 'SAN.MC', name: 'Banco Santander, S.A.', exchange: 'MCE', type: 'EQUITY' },
  { symbol: 'BBVA.MC', name: 'Banco Bilbao Vizcaya Argentaria', exchange: 'MCE', type: 'EQUITY' },
  { symbol: 'TEF.MC', name: 'Telefónica, S.A.', exchange: 'MCE', type: 'EQUITY' },
  { symbol: 'ITX.MC', name: 'Inditex, S.A.', exchange: 'MCE', type: 'EQUITY' },
  { symbol: 'IBE.MC', name: 'Iberdrola, S.A.', exchange: 'MCE', type: 'EQUITY' },
  { symbol: 'REP.MC', name: 'Repsol, S.A.', exchange: 'MCE', type: 'EQUITY' },
  { symbol: 'GRF.MC', name: 'Grifols, S.A.', exchange: 'MCE', type: 'EQUITY' },
  { symbol: 'CABK.MC', name: 'CaixaBank, S.A.', exchange: 'MCE', type: 'EQUITY' },
  { symbol: 'ACS.MC', name: 'ACS, Actividades de Construcción y Servicios', exchange: 'MCE', type: 'EQUITY' },
  { symbol: 'SLR.MC', name: 'Solaria Energía y Medio Ambiente', exchange: 'MCE', type: 'EQUITY' },
  { symbol: 'ASML.AS', name: 'ASML Holding N.V. (Amsterdam)', exchange: 'AMS', type: 'EQUITY' },
  { symbol: 'MC.PA', name: 'LVMH Moët Hennessy Louis Vuitton', exchange: 'PAR', type: 'EQUITY' },
  
  // Crypto
  { symbol: 'BTC-USD', name: 'Bitcoin USD', exchange: 'CCC', type: 'CRYPTOCURRENCY' },
  { symbol: 'ETH-USD', name: 'Ethereum USD', exchange: 'CCC', type: 'CRYPTOCURRENCY' },
  { symbol: 'SOL-USD', name: 'Solana USD', exchange: 'CCC', type: 'CRYPTOCURRENCY' },
  { symbol: 'BNB-USD', name: 'BNB USD', exchange: 'CCC', type: 'CRYPTOCURRENCY' },
  { symbol: 'XRP-USD', name: 'XRP USD', exchange: 'CCC', type: 'CRYPTOCURRENCY' },
  { symbol: 'ADA-USD', name: 'Cardano USD', exchange: 'CCC', type: 'CRYPTOCURRENCY' },
  { symbol: 'DOGE-USD', name: 'Dogecoin USD', exchange: 'CCC', type: 'CRYPTOCURRENCY' },
  
  // Indices & ETFs
  { symbol: '^GSPC', name: 'S&P 500 Index', exchange: 'SNP', type: 'INDEX' },
  { symbol: '^IXIC', name: 'NASDAQ Composite', exchange: 'Nasdaq GIDS', type: 'INDEX' },
  { symbol: '^DJI', name: 'Dow Jones Industrial Average', exchange: 'DJI', type: 'INDEX' },
  { symbol: '^RUT', name: 'Russell 2000 Index', exchange: 'Chicago Board Options Exchange', type: 'INDEX' },
  { symbol: 'SPY', name: 'SPDR S&P 500 ETF Trust', exchange: 'NYSEArca', type: 'ETF' },
  { symbol: 'QQQ', name: 'Invesco QQQ Trust, Series 1', exchange: 'NASDAQ', type: 'ETF' },
  { symbol: 'IWM', name: 'iShares Russell 2000 ETF', exchange: 'NYSEArca', type: 'ETF' }
];

// ── 1. SEARCH (debounced in UI, returns results only — never triggers analysis) ──
export async function searchTicker(query: string) {
  if (!query || query.length < 1) return [];
  
  const lowerQuery = query.trim().toLowerCase();
  
  // Instant matching against curated popular list
  const localMatches = POPULAR_TICKERS.filter(item => 
    item.symbol.toLowerCase().includes(lowerQuery) || 
    item.name.toLowerCase().includes(lowerQuery)
  );

  // Try fetching fresh data via CORS proxy
  const apiPromise = (async () => {
    const url = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(query)}&quotesCount=8&newsCount=0`;
    
    // Try corsproxy.io first for low latency
    try {
      const proxyUrl = `https://corsproxy.io/?${encodeURIComponent(url)}`;
      const response = await fetch(proxyUrl);
      if (response.ok) {
        const data = await response.json();
        return (data.quotes || []).map((item: any) => ({
          symbol: item.symbol,
          name: item.shortname || item.longname || item.symbol,
          exchange: item.exchange,
          type: item.quoteType || 'STOCK',
        }));
      }
    } catch { /* fallback to allorigins */ }

    // Fallback to allorigins win raw
    try {
      const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`;
      const response = await fetch(proxyUrl);
      if (response.ok) {
        const data = await response.json();
        return (data.quotes || []).map((item: any) => ({
          symbol: item.symbol,
          name: item.shortname || item.longname || item.symbol,
          exchange: item.exchange,
          type: item.quoteType || 'STOCK',
        }));
      }
    } catch { /* ignore and return empty list */ }

    return [];
  })();

  // Set a strict 700ms timeout for network requests so UI never hangs
  const timeoutPromise = new Promise<any[]>((resolve) => setTimeout(() => resolve([]), 700));

  try {
    const apiResults = await Promise.race([apiPromise, timeoutPromise]);
    
    // Combine local results and API results, maintaining local higher in order
    const merged = [...localMatches, ...apiResults];
    
    // Deduplicate on ticker symbols
    const seen = new Set<string>();
    const unique = merged.filter(item => {
      const key = item.symbol.toUpperCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    return unique.slice(0, 8);
  } catch {
    return localMatches.slice(0, 8);
  }
}

// ── 2. TICKER-SPECIFIC NEWS (uses company name for relevance) ──
export async function fetchTickerNews(ticker: string, companyName?: string) {
  const searchQuery = companyName ? `${companyName} ${ticker} stock` : `${ticker} stock`;
  // Primary: GNews API free tier (10 requests/day, ticker-specific)
  try {
    const gnewsUrl = `https://gnews.io/api/v4/search?q=${encodeURIComponent(searchQuery)}&lang=en&max=3&token=free`;
    const res = await fetch(gnewsUrl);
    if (res.ok) {
      const data = await res.json();
      if (data.articles?.length > 0) {
        return data.articles.slice(0, 3).map((a: any) => ({
          title: a.title,
          publisher: a.source?.name || 'News',
          link: a.url,
          publishedAt: a.publishedAt,
          thumbnail: a.image || null,
        }));
      }
    }
  } catch { /* fallback below */ }

  // Fallback: RSS2JSON parsing Google News RSS for this ticker
  try {
    const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(searchQuery)}&hl=en-US&gl=US&ceid=US:en`;
    const apiUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(rssUrl)}&count=3`;
    const res = await fetch(apiUrl);
    const data = await res.json();
    if (data.items?.length > 0) {
      return data.items.slice(0, 3).map((item: any) => ({
        title: item.title,
        publisher: item.author || 'Google News',
        link: item.link,
        publishedAt: item.pubDate,
        thumbnail: item.enclosure?.link || item.thumbnail || null,
      }));
    }
  } catch { /* fallback below */ }

  // Last fallback: Yahoo Finance search API news section
  try {
    const url = `https://query1.finance.yahoo.com/v1/finance/search?q=${ticker}&newsCount=3&quotesCount=0`;
    const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`;
    const response = await fetch(proxyUrl);
    const data = await response.json();
    return (data.news || []).slice(0, 3).map((n: any) => ({
      title: n.title,
      publisher: n.publisher,
      link: n.link,
      publishedAt: new Date(n.providerPublishTime * 1000).toISOString(),
      thumbnail: n.thumbnail?.resolutions?.[0]?.url || null,
    }));
  } catch { return []; }
}

// Rich stock market data structure from Yahoo Finance
export interface StockMarketData {
  price: number;
  high52w: number;
  low52w: number;
  previousClose: number;
}

// ── 3. PRICE & RICH MARKET DATA — fetches real price and 52w statistics without authentication/crumb restrictions ──
export async function fetchStockMarketData(ticker: string): Promise<StockMarketData> {
  const defaultData: StockMarketData = { price: 0, high52w: 0, low52w: 0, previousClose: 0 };
  
  // Source 1: Yahoo Finance chart via allorigins /raw
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?interval=1m&range=1d`;
    const res = await fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`);
    if (res.ok) {
      const data = await res.json();
      const meta = data?.chart?.result?.[0]?.meta;
      const price = meta?.regularMarketPrice || meta?.chartPreviousClose || 0;
      const high52w = meta?.fiftyTwoWeekHigh || price || 0;
      const low52w = meta?.fiftyTwoWeekLow || price || 0;
      const previousClose = meta?.previousClose || meta?.chartPreviousClose || price || 0;
      
      if (price && price > 0) {
        return { price, high52w, low52w, previousClose };
      }
    }
  } catch { /* try next */ }

  // Source 2: Yahoo Finance chart via corsproxy.io
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?interval=1d&range=5d`;
    const res = await fetch(`https://corsproxy.io/?${encodeURIComponent(url)}`);
    if (res.ok) {
      const data = await res.json();
      const meta = data?.chart?.result?.[0]?.meta;
      const price = meta?.regularMarketPrice || meta?.chartPreviousClose || 0;
      const high52w = meta?.fiftyTwoWeekHigh || price || 0;
      const low52w = meta?.fiftyTwoWeekLow || price || 0;
      const previousClose = meta?.previousClose || meta?.chartPreviousClose || price || 0;
      
      if (price && price > 0) {
        return { price, high52w, low52w, previousClose };
      }
    }
  } catch { /* try next */ }

  // Source 3: Yahoo Finance quoteSummary (price module) via allorigins
  try {
    const url = `https://query1.finance.yahoo.com/v10/finance/quoteSummary/${ticker}?modules=price`;
    const res = await fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`);
    if (res.ok) {
      const data = await res.json();
      const price = data?.quoteSummary?.result?.[0]?.price?.regularMarketPrice?.raw;
      if (price && price > 0) {
        return { price, high52w: price, low52w: price, previousClose: price };
      }
    }
  } catch { /* try next */ }

  // Source 4: Yahoo Finance chart via query2.finance.yahoo.com
  try {
    const url = `https://query2.finance.yahoo.com/v8/finance/chart/${ticker}?interval=1d&range=1d`;
    const res = await fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`);
    if (res.ok) {
      const data = await res.json();
      const meta = data?.chart?.result?.[0]?.meta;
      const price = meta?.regularMarketPrice || meta?.chartPreviousClose || 0;
      const high52w = meta?.fiftyTwoWeekHigh || price || 0;
      const low52w = meta?.fiftyTwoWeekLow || price || 0;
      const previousClose = meta?.previousClose || meta?.chartPreviousClose || price || 0;
      
      if (price && price > 0) {
        return { price, high52w, low52w, previousClose };
      }
    }
  } catch { /* give up */ }

  return defaultData;
}

export async function fetchCurrentPrice(ticker: string): Promise<number> {
  const data = await fetchStockMarketData(ticker);
  return data.price;
}

// ── 4. NEWS SENTIMENT (micro-prompt via Edge Function) ──
export async function getNewsSentiment(ticker: string, headlines: string[]): Promise<string[]> {
  try {
    const { data } = await supabase.functions.invoke('invest-advisor', {
      body: { ticker, mode: 'news-sentiment', headlines },
    });
    return data?.sentiments || headlines.map(() => 'Neutro');
  } catch { return headlines.map(() => 'Neutro'); }
}

// ── 5. DATE PREDICTION (lightweight, no credit) ──
export async function predictDate(ticker: string, companyName: string, price: number, targetDate: string) {
  const { data, error } = await supabase.functions.invoke('invest-advisor', {
    body: { ticker, companyName, price, mode: 'date-prediction', targetDate },
  });
  if (error) throw error;
  return data as { min_price: string; max_price: string; confidence: number; reasoning: string };
}

// ── 6. TYPES ──
export interface AnalysisResult {
  basic: {
    verdict: string;
    confidence: number;
    simple_explanation: string;
    risk_traffic_light: { level: string; implication: string };
    friend_thesis: string;
    simulator: {
      bull_return_pct: number;
      bear_return_pct: number;
      bull_reason: string;
      bear_reason: string;
    };
    sentiment: { score: string; main_factor: string };
  };
  advanced: {
    technical_sheet: Record<string, { val: string; desc: string }>;
    moving_averages: { ma20: string; ma50: string; ma200: string; status: string; crosses: string };
    trade_signals: { support: string; resistance: string; stop_loss: string; take_profit: string };
    sector_comparison: { competitors: string[]; comparison: string };
    scenarios_3m: { type: string; prob: string; target: string; details: string }[];
    indicators: { rsi: string; macd_signal: string; divergence: string; correlations: string };
  };
  current_price: number;
}

// ── 7. FULL ANALYSIS (with 15-min cache) ──
export async function analyzeStock(params: { ticker: string; name?: string; userId?: string }): Promise<AnalysisResult> {
  const { ticker, name, userId } = params;

  // Fetch real price first — never proceed with $0
  const currentPrice = await fetchCurrentPrice(ticker);
  if (!currentPrice || currentPrice <= 0) {
    throw new Error(`No se pudo obtener el precio actual de ${ticker}. Verifica que el símbolo sea correcto e inténtalo de nuevo.`);
  }

  // Cache check BEFORE any API call (only use cache if stored price was also valid)
  const fifteenMinsAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const { data: cached } = await supabase
    .from('analyses')
    .select('result_json')
    .eq('ticker', ticker)
    .gt('created_at', fifteenMinsAgo)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  // Only use cache if it contains real analysis data
  if (cached?.result_json?.basic?.verdict && cached?.result_json?.advanced) {
    await supabase.from('api_logs').insert({
      user_id: userId, model: 'cache', tokens_input: 0,
      tokens_output: 0, cache_hit: true, winner_model: 'cache', ticker,
    });
    return { ...cached.result_json, current_price: currentPrice } as AnalysisResult;
  }

  // Fresh parallel AI call — pass validated price
  const { data, error } = await supabase.functions.invoke('invest-advisor', {
    body: { ticker, companyName: name, price: currentPrice, userId },
  });

  if (error) throw new Error(`Error en el motor de análisis: ${error.message}`);
  if (!data?.basic?.verdict) throw new Error('El motor de IA devolvió una respuesta incompleta. Inténtalo de nuevo.');

  // Persist for cache
  if (userId) {
    try {
      await supabase.from('analyses').insert([{
        user_id: userId, ticker, company_name: name,
        action: data.basic?.verdict, confidence: data.basic?.confidence, result_json: data,
      }]);
    } catch { /* non-blocking */ }
  }

  return { ...data, current_price: currentPrice } as AnalysisResult;
}
