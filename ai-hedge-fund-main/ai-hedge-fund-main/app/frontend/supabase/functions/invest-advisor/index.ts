import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const GROQ_KEY      = Deno.env.get("GROQ_API_KEY") ?? "";
const CEREBRAS_KEY  = Deno.env.get("CEREBRAS_API_KEY") ?? "";
const SAMBANOVA_KEY = Deno.env.get("SAMBANOVA_API_KEY") ?? "";
const SUPABASE_URL  = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_KEY  = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// ═══════════════════════════════════════════════════════════════════════
// UNIFIED LLAMA CALLER  (Groq / Cerebras / SambaNova all speak OpenAI)
// ═══════════════════════════════════════════════════════════════════════
interface Provider { id: string; endpoint: string; key: string; model: string; }

const GROQ:      Provider = { id:"groq",      endpoint:"https://api.groq.com/openai/v1/chat/completions",      key:GROQ_KEY,      model:"llama-3.3-70b-versatile"        };
const CEREBRAS:  Provider = { id:"cerebras",  endpoint:"https://api.cerebras.ai/v1/chat/completions",          key:CEREBRAS_KEY,  model:"llama3.1-70b"                   };
const SAMBANOVA: Provider = { id:"sambanova", endpoint:"https://api.sambanova.ai/v1/chat/completions",         key:SAMBANOVA_KEY, model:"Meta-Llama-3.1-70B-Instruct"    };

async function callProvider(p: Provider, prompt: string, maxTokens = 900) {
  if (!p.key) throw new Error(`[${p.id}] No API key configured`);
  const res = await fetch(p.endpoint, {
    method: "POST",
    headers: { Authorization: `Bearer ${p.key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: p.model,
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      max_tokens: maxTokens,
      temperature: 0.15,
    }),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`[${p.id}] HTTP ${res.status}: ${txt.slice(0,120)}`);
  }
  const data = await res.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error(`[${p.id}] Empty content`);
  const usage = data.usage ?? {};
  return { parsed: JSON.parse(content), provider: p.id, tokensIn: usage.prompt_tokens ?? 0, tokensOut: usage.completion_tokens ?? 0 };
}

// Cascade: tries each provider in list until one succeeds
async function cascade(providers: Provider[], prompt: string, maxTokens?: number) {
  const errors: string[] = [];
  for (const p of providers) {
    try { return await callProvider(p, prompt, maxTokens); }
    catch (e: any) { errors.push(e.message); console.warn(`Cascade: ${e.message}`); }
  }
  throw new Error(`All providers failed: ${errors.join(" | ")}`);
}

// ═══════════════════════════════════════════════════════════════════════
// PROMPT A — GROQ  →  BASIC (verdict, sentiment, simulator, risk)
// ═══════════════════════════════════════════════════════════════════════
function promptBasic(ticker: string, name: string, price: number): string {
  return `You are an elite Wall Street investment committee. Analyze the stock ${ticker} (${name}) which is currently trading at $${price.toFixed(2)} USD today.

Your task: produce a BASIC investment analysis. Use your knowledge of this company's business model, recent earnings, competitive landscape, and macroeconomic factors.

Respond with ONLY a valid JSON object. No markdown fences, no explanations outside JSON.

{
  "verdict": "COMPRA",
  "confidence": 74,
  "simple_explanation": "One sentence explaining why in plain language",
  "risk_traffic_light": {
    "level": "Medio",
    "implication": "What this risk level means for a typical retail investor"
  },
  "friend_thesis": "2-3 sentence investment thesis explained to a non-expert friend",
  "simulator": {
    "bull_return_pct": 20,
    "bear_return_pct": -15,
    "bull_reason": "Main catalyst driving the optimistic case",
    "bear_reason": "Main risk driving the pessimistic case"
  },
  "sentiment": {
    "score": "Positivo",
    "main_factor": "Main driver of current market sentiment for this stock"
  }
}

RULES:
- verdict must be exactly "COMPRA", "VENTA", or "MANTENER"
- confidence must be an integer between 50 and 95
- bull_return_pct must be a realistic positive number for a 12-month bull case
- bear_return_pct must be a realistic NEGATIVE number for a 12-month bear case
- All text fields must be in Spanish
- Be specific to ${ticker} — do NOT use generic placeholders`;
}

// ═══════════════════════════════════════════════════════════════════════
// PROMPT B — CEREBRAS  →  TECHNICAL (MAs, RSI, MACD, trade signals)
// ═══════════════════════════════════════════════════════════════════════
function promptTechnical(ticker: string, name: string, price: number): string {
  const p = price;
  const support    = +(p * 0.94).toFixed(2);
  const resistance = +(p * 1.08).toFixed(2);
  return `You are a quantitative technical analyst. The stock ${ticker} (${name}) is trading at $${p.toFixed(2)} today.

Estimate realistic technical analysis values. Use your knowledge of ${ticker}'s typical trading range, volatility, and trend.

Respond with ONLY a valid JSON object. No markdown.

{
  "moving_averages": {
    "ma20": "$<20-day moving average near current price>",
    "ma50": "$<50-day moving average>",
    "ma200": "$<200-day moving average>",
    "status": "<Trend description in Spanish, e.g. 'Precio sobre las 3 medias — tendencia alcista'>",
    "crosses": "<Recent crossover signals in Spanish, or 'Sin cruces recientes'>"
  },
  "trade_signals": {
    "support": "$<key support level, MUST be below $${p.toFixed(2)}>",
    "resistance": "$<key resistance level, MUST be above $${p.toFixed(2)}>",
    "stop_loss": "$<recommended stop-loss, MUST be below support>",
    "take_profit": "$<recommended take-profit target, MUST be above resistance>"
  },
  "indicators": {
    "rsi": "<RSI-14 value as string, e.g. '58'>",
    "macd_signal": "<'alcista', 'bajista', or 'neutral'>",
    "divergence": "<any RSI or MACD divergence in Spanish>",
    "correlations": "<main index/ETF correlation for ${ticker}>"
  }
}

RULES:
- All price values must be realistic for a stock at $${p.toFixed(2)}
- support MUST be < $${p.toFixed(2)} (suggest around $${support})
- resistance MUST be > $${p.toFixed(2)} (suggest around $${resistance})
- stop_loss MUST be < support
- take_profit MUST be > resistance
- RSI must be a number string between 20 and 80
- All Spanish text must be clear and professional`;
}

// ═══════════════════════════════════════════════════════════════════════
// PROMPT C — SAMBANOVA  →  FUNDAMENTAL (ratios, scenarios, sector)
// ═══════════════════════════════════════════════════════════════════════
function promptFundamental(ticker: string, name: string, price: number): string {
  const p = price;
  return `You are a fundamental research analyst at a hedge fund. The stock ${ticker} (${name}) trades at $${p.toFixed(2)} today.

Provide fundamental analysis with realistic figures based on your knowledge of ${ticker}.

Respond with ONLY a valid JSON object. No markdown.

{
  "technical_sheet": {
    "pe_ratio":       { "val": "<P/E ratio number only, e.g. '31.2'>",    "desc": "Ratio precio/beneficio (P/E)" },
    "pb_ratio":       { "val": "<P/B ratio, e.g. '5.1'>",                 "desc": "Ratio precio/valor contable (P/B)" },
    "eps":            { "val": "$<EPS in USD, e.g. '$5.80'>",             "desc": "Beneficio por acción (últimos 12m)" },
    "beta":           { "val": "<Beta vs S&P500, e.g. '1.20'>",           "desc": "Volatilidad relativa vs S&P500" },
    "roe":            { "val": "<ROE as %, e.g. '28%'>",                  "desc": "Rentabilidad sobre fondos propios" },
    "free_cash_flow": { "val": "$<FCF, e.g. '$52B'>",                     "desc": "Flujo de caja libre anual" },
    "market_cap":     { "val": "$<Market cap, e.g. '$2.1T'>",             "desc": "Capitalización bursátil" },
    "vol_30d":        { "val": "<avg volume, e.g. '24M'>",                "desc": "Volumen promedio 30 días" },
    "high_52w":       { "val": "$<52w high >= $${p.toFixed(2)}>",         "desc": "Máximo de las últimas 52 semanas" },
    "low_52w":        { "val": "$<52w low <= $${p.toFixed(2)}>",          "desc": "Mínimo de las últimas 52 semanas" }
  },
  "sector_comparison": {
    "competitors": ["<competitor 1>", "<competitor 2>", "<competitor 3>"],
    "comparison": "<2 sentences comparing ${ticker} to sector peers in Spanish>"
  },
  "scenarios_3m": [
    { "type": "Optimista", "prob": "<X%>", "target": "$<target above $${p.toFixed(2)}>", "details": "<specific catalyst in Spanish>" },
    { "type": "Base",      "prob": "<Y%>", "target": "$<target near $${p.toFixed(2)}>",  "details": "<expected evolution in Spanish>" },
    { "type": "Pesimista", "prob": "<Z%>", "target": "$<target below $${p.toFixed(2)}>", "details": "<specific risk in Spanish>" }
  ]
}

RULES:
- high_52w MUST be >= $${p.toFixed(2)}
- low_52w MUST be <= $${p.toFixed(2)}
- The 3 scenario probabilities X+Y+Z must sum to exactly 100
- Optimista target MUST be > $${p.toFixed(2)}
- Pesimista target MUST be < $${p.toFixed(2)}
- Be specific to ${ticker} — use real known figures where possible`;
}

// ═══════════════════════════════════════════════════════════════════════
// LOGGING
// ═══════════════════════════════════════════════════════════════════════
async function logUsage(sb: any, opts: { userId?: string; model: string; tokensIn: number; tokensOut: number; ticker: string }) {
  try {
    await sb.from("api_logs").insert({
      user_id: opts.userId ?? null, model: opts.model, tokens_input: opts.tokensIn,
      tokens_output: opts.tokensOut, cache_hit: false, winner_model: opts.model, ticker: opts.ticker,
    });
  } catch (_) { /* non-blocking */ }
}

// ═══════════════════════════════════════════════════════════════════════
// MAIN HANDLER
// ═══════════════════════════════════════════════════════════════════════
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const sb = createClient(SUPABASE_URL, SUPABASE_KEY);

  try {
    const body = await req.json();
    const { ticker, companyName, price, mode, targetDate, userId, headlines } = body;
    if (!ticker) throw new Error("Ticker is required");
    const name = companyName || ticker;

    // ── DATE PREDICTION ────────────────────────────────────────────
    if (mode === "date-prediction" && targetDate && price > 0) {
      const p = `Analyze ${ticker} at $${price}. Target date: ${targetDate}. Return ONLY JSON: {"min_price":"$X","max_price":"$Y","confidence":70,"reasoning":"one sentence"}`;
      const r = await cascade([GROQ, CEREBRAS, SAMBANOVA], p, 200);
      return new Response(JSON.stringify(r.parsed), { headers: { ...cors, "Content-Type": "application/json" } });
    }

    // ── NEWS SENTIMENT ─────────────────────────────────────────────
    if (mode === "news-sentiment" && headlines?.length) {
      const p = `Classify sentiment for each headline about ${ticker}. Return ONLY JSON: {"sentiments":["Positivo","Negativo","Neutro",...]}. Headlines: ${JSON.stringify(headlines)}`;
      const r = await cascade([CEREBRAS, GROQ, SAMBANOVA], p, 200);
      return new Response(JSON.stringify(r.parsed), { headers: { ...cors, "Content-Type": "application/json" } });
    }

    // ── FULL PARALLEL ANALYSIS ─────────────────────────────────────
    if (!price || price <= 0) throw new Error(`Invalid price received: ${price}. Cannot analyze.`);

    console.log(`[Analysis] Starting parallel 3-way analysis for ${ticker} at $${price}`);

    // Run all 3 in parallel — each provider owns one domain
    const [basicResult, technicalResult, fundamentalResult] = await Promise.allSettled([
      cascade([GROQ, CEREBRAS, SAMBANOVA],        promptBasic(ticker, name, price),       900),
      cascade([CEREBRAS, GROQ, SAMBANOVA],         promptTechnical(ticker, name, price),   700),
      cascade([SAMBANOVA, CEREBRAS, GROQ],         promptFundamental(ticker, name, price), 900),
    ]);

    // Extract results with fallback defaults if a leg fails
    const basic = basicResult.status === "fulfilled" ? basicResult.value.parsed : {
      verdict: "MANTENER", confidence: 60,
      simple_explanation: "Análisis básico no disponible temporalmente.",
      risk_traffic_light: { level: "Medio", implication: "No disponible" },
      friend_thesis: "No disponible",
      simulator: { bull_return_pct: 10, bear_return_pct: -10, bull_reason: "N/A", bear_reason: "N/A" },
      sentiment: { score: "Neutro", main_factor: "N/A" },
    };

    const technical = technicalResult.status === "fulfilled" ? technicalResult.value.parsed : {
      moving_averages: { ma20: "N/A", ma50: "N/A", ma200: "N/A", status: "No disponible", crosses: "N/A" },
      trade_signals: { support: "N/A", resistance: "N/A", stop_loss: "N/A", take_profit: "N/A" },
      indicators: { rsi: "N/A", macd_signal: "N/A", divergence: "N/A", correlations: "N/A" },
    };

    const fundamental = fundamentalResult.status === "fulfilled" ? fundamentalResult.value.parsed : {
      technical_sheet: {},
      sector_comparison: { competitors: [], comparison: "N/A" },
      scenarios_3m: [],
    };

    // Log token usage for the providers that succeeded
    const logPromises = [];
    if (basicResult.status === "fulfilled") {
      logPromises.push(logUsage(sb, { userId, model: basicResult.value.provider, tokensIn: basicResult.value.tokensIn, tokensOut: basicResult.value.tokensOut, ticker }));
    }
    if (technicalResult.status === "fulfilled") {
      logPromises.push(logUsage(sb, { userId, model: technicalResult.value.provider, tokensIn: technicalResult.value.tokensIn, tokensOut: technicalResult.value.tokensOut, ticker }));
    }
    if (fundamentalResult.status === "fulfilled") {
      logPromises.push(logUsage(sb, { userId, model: fundamentalResult.value.provider, tokensIn: fundamentalResult.value.tokensIn, tokensOut: fundamentalResult.value.tokensOut, ticker }));
    }
    await Promise.all(logPromises);

    // Merge all three domains into final response
    const response = {
      basic,
      advanced: {
        technical_sheet:    fundamental.technical_sheet ?? {},
        moving_averages:    technical.moving_averages ?? {},
        trade_signals:      technical.trade_signals ?? {},
        sector_comparison:  fundamental.sector_comparison ?? {},
        scenarios_3m:       fundamental.scenarios_3m ?? [],
        indicators:         technical.indicators ?? {},
      },
      _providers: {
        basic:      basicResult.status === "fulfilled" ? basicResult.value.provider : "failed",
        technical:  technicalResult.status === "fulfilled" ? technicalResult.value.provider : "failed",
        fundamental: fundamentalResult.status === "fulfilled" ? fundamentalResult.value.provider : "failed",
      },
    };

    console.log(`[Analysis] Done. Providers: basic=${response._providers.basic}, tech=${response._providers.technical}, fund=${response._providers.fundamental}`);

    return new Response(JSON.stringify(response), {
      headers: { ...cors, "Content-Type": "application/json" },
    });

  } catch (err: any) {
    console.error("Handler error:", err.message);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500, headers: { ...cors, "Content-Type": "application/json" },
    });
  }
});
