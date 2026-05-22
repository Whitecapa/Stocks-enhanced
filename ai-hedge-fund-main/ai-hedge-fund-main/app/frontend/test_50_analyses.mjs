// Predistox — 50 Analysis Batch Test (Node.js ESM)
// node test_50_analyses.mjs

import { writeFileSync } from 'fs';

const GROQ_KEY = process.env.GROQ_KEY || 'YOUR_GROQ_API_KEY_HERE';

const TICKERS = [
  { ticker:'AAPL',name:'Apple Inc',price:189 }, { ticker:'MSFT',name:'Microsoft',price:415 },
  { ticker:'GOOGL',name:'Alphabet',price:175 }, { ticker:'AMZN',name:'Amazon',price:186 },
  { ticker:'TSLA',name:'Tesla',price:178 }, { ticker:'NVDA',name:'NVIDIA',price:1100 },
  { ticker:'META',name:'Meta Platforms',price:478 }, { ticker:'BRKB',name:'Berkshire Hathaway',price:406 },
  { ticker:'JPM',name:'JPMorgan Chase',price:198 }, { ticker:'V',name:'Visa',price:275 },
  { ticker:'JNJ',name:'Johnson & Johnson',price:147 }, { ticker:'WMT',name:'Walmart',price:68 },
  { ticker:'XOM',name:'ExxonMobil',price:112 }, { ticker:'MA',name:'Mastercard',price:462 },
  { ticker:'PG',name:'Procter & Gamble',price:162 }, { ticker:'HD',name:'Home Depot',price:338 },
  { ticker:'BAC',name:'Bank of America',price:38 }, { ticker:'DIS',name:'Walt Disney',price:102 },
  { ticker:'NFLX',name:'Netflix',price:622 }, { ticker:'PYPL',name:'PayPal',price:62 },
  { ticker:'INTC',name:'Intel',price:21 }, { ticker:'AMD',name:'AMD',price:158 },
  { ticker:'CRM',name:'Salesforce',price:278 }, { ticker:'ORCL',name:'Oracle',price:122 },
  { ticker:'ADBE',name:'Adobe',price:383 }, { ticker:'NU',name:'Nubank',price:14.5 },
  { ticker:'MELI',name:'MercadoLibre',price:2050 }, { ticker:'PBR',name:'Petrobras',price:15.2 },
  { ticker:'ITUB',name:'Itau Unibanco',price:7.8 }, { ticker:'VALE',name:'Vale',price:11.4 },
  { ticker:'BTC',name:'Bitcoin',price:68000 }, { ticker:'ETH',name:'Ethereum',price:3200 },
  { ticker:'BNB',name:'BNB',price:580 }, { ticker:'SOL',name:'Solana',price:172 },
  { ticker:'SPY',name:'S&P 500 ETF',price:528 }, { ticker:'QQQ',name:'Nasdaq 100 ETF',price:446 },
  { ticker:'GLD',name:'Gold ETF',price:228 }, { ticker:'TLT',name:'Treasury Bonds ETF',price:92 },
  { ticker:'VTI',name:'Total Market ETF',price:245 }, { ticker:'ASML',name:'ASML Holding',price:798 },
  { ticker:'SAP',name:'SAP SE',price:218 }, { ticker:'NVO',name:'Novo Nordisk',price:98 },
  { ticker:'TSM',name:'TSMC',price:172 }, { ticker:'BABA',name:'Alibaba',price:88 },
  { ticker:'PDD',name:'PDD Holdings',price:142 }, { ticker:'SHOP',name:'Shopify',price:72 },
  { ticker:'SPOT',name:'Spotify',price:302 }, { ticker:'UBER',name:'Uber',price:78 },
  { ticker:'PLTR',name:'Palantir',price:22 },
];

function buildPrompt(ticker, name, price) {
  return `Eres un comité de analistas cuantitativos de Wall Street. ACTIVO: ${ticker} (${name}) a $${price} USD. Devuelve SOLO JSON válido (sin markdown, sin explicaciones):
{"basic":{"verdict":"COMPRA","confidence":78,"simple_explanation":"Explicacion breve","risk_traffic_light":{"level":"Medio","implication":"Implicacion para el inversor"},"friend_thesis":"Tesis como a un amigo","simulator":{"bull_return_pct":20,"bear_return_pct":-12,"bull_reason":"Razon alcista","bear_reason":"Razon bajista"},"sentiment":{"score":"Positivo","main_factor":"Factor dominante"}},"advanced":{"technical_sheet":{"pe_ratio":{"val":"25","desc":"P/E"},"pb_ratio":{"val":"3","desc":"P/B"},"eps":{"val":"$4","desc":"EPS"},"beta":{"val":"1.2","desc":"Beta"},"roe":{"val":"20%","desc":"ROE"},"free_cash_flow":{"val":"$2B","desc":"FCF"},"market_cap":{"val":"$100B","desc":"Cap"},"vol_30d":{"val":"20M","desc":"Vol30d"},"high_52w":{"val":"$200","desc":"Max52"},"low_52w":{"val":"$100","desc":"Min52"}},"moving_averages":{"ma20":"$148","ma50":"$140","ma200":"$125","status":"Precio sobre las 3 medias","crosses":"Golden cross hace 30 dias"},"trade_signals":{"support":"$140","resistance":"$160","stop_loss":"$135","take_profit":"$165"},"sector_comparison":{"competitors":["Comp1","Comp2"],"comparison":"Analisis breve"},"scenarios_3m":[{"type":"Optimista","prob":"30%","target":"$180","details":"Catalizador"},{"type":"Base","prob":"50%","target":"$165","details":"Evolucion normal"},{"type":"Pesimista","prob":"20%","target":"$140","details":"Riesgo"}],"indicators":{"rsi":"55","macd_signal":"alcista","divergence":"Sin divergencias","correlations":"SPY, QQQ"}}}`;
}

async function analyzeOne(item, index) {
  const start = Date.now();
  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${GROQ_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'user', content: buildPrompt(item.ticker, item.name, item.price) }],
        response_format: { type: 'json_object' },
        max_tokens: 1500,
        temperature: 0.3,
      }),
    });

    const latencyMs = Date.now() - start;

    if (res.status === 429) {
      const retryAfter = res.headers.get('retry-after') || 60;
      return { ...item, index, status: 'RATE_LIMITED', latencyMs, error: `429 retry-after=${retryAfter}s` };
    }
    if (!res.ok) {
      const err = await res.text();
      return { ...item, index, status: 'HTTP_ERROR', latencyMs, error: `HTTP ${res.status}: ${err.slice(0,100)}` };
    }

    const data = await res.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) return { ...item, index, status: 'EMPTY', latencyMs, error: 'No content in response' };

    let parsed;
    try { parsed = JSON.parse(content); }
    catch (e) { return { ...item, index, status: 'JSON_ERROR', latencyMs, error: `JSON parse: ${e.message}`, raw: content.slice(0,100) }; }

    const verdict = (parsed.basic?.verdict ?? 'UNKNOWN').toUpperCase();
    const confidence = parsed.basic?.confidence ?? 0;
    const bullPct = parsed.basic?.simulator?.bull_return_pct ?? null;
    const bearPct = parsed.basic?.simulator?.bear_return_pct ?? null;
    const rsiRaw = parsed.advanced?.indicators?.rsi ?? null;
    const rsi = rsiRaw !== null ? parseFloat(rsiRaw) : null;
    const tokensIn = data.usage?.prompt_tokens ?? 0;
    const tokensOut = data.usage?.completion_tokens ?? 0;

    // Coherence validation
    const coherenceIssues = [];
    if (!['COMPRA','VENTA','MANTENER'].includes(verdict)) coherenceIssues.push(`verdict="${verdict}" no válido`);
    if (typeof confidence !== 'number' || confidence < 0 || confidence > 100) coherenceIssues.push(`confidence=${confidence} fuera de rango`);
    if (bullPct !== null && bullPct < 0) coherenceIssues.push(`bull_return_pct=${bullPct} debería ser positivo`);
    if (bearPct !== null && bearPct > 0) coherenceIssues.push(`bear_return_pct=${bearPct} debería ser negativo`);
    if (rsi !== null && (rsi < 0 || rsi > 100)) coherenceIssues.push(`rsi=${rsi} fuera de 0-100`);
    if (!parsed.advanced?.technical_sheet) coherenceIssues.push('technical_sheet ausente');
    if (!parsed.advanced?.scenarios_3m?.length) coherenceIssues.push('scenarios_3m ausente');
    const prob = parsed.advanced?.scenarios_3m?.reduce((s, sc) => s + parseFloat(sc.prob), 0);
    if (prob && Math.abs(prob - 100) > 5) coherenceIssues.push(`suma de probabilidades = ${prob}% (esperado 100%)`);

    return {
      ...item, index, status: 'OK', verdict, confidence, bullPct, bearPct, rsi,
      tokensIn, tokensOut, latencyMs,
      coherenceIssues, coherenceOk: coherenceIssues.length === 0,
      hasAdvanced: !!parsed.advanced?.technical_sheet,
      riskLevel: parsed.basic?.risk_traffic_light?.level ?? 'N/A',
      sentimentScore: parsed.basic?.sentiment?.score ?? 'N/A',
      macdSignal: parsed.advanced?.indicators?.macd_signal ?? 'N/A',
    };
  } catch (e) {
    return { ...item, index, status: 'EXCEPTION', latencyMs: Date.now() - start, error: e.message };
  }
}

async function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function main() {
  console.log('🚀 Predistox — 50 Analysis Batch Test');
  console.log(`📅 ${new Date().toISOString()}\n`);

  const results = [];
  const BATCH = 5;         // 5 parallel calls
  const DELAY_MS = 2100;   // 2.1s between batches → stays under 30 RPM

  for (let i = 0; i < TICKERS.length; i += BATCH) {
    const batch = TICKERS.slice(i, i + BATCH);
    process.stdout.write(`Batch ${Math.floor(i/BATCH)+1}/${Math.ceil(TICKERS.length/BATCH)} [${batch.map(t=>t.ticker).join(',')}]... `);
    const batchRes = await Promise.all(batch.map((item, j) => analyzeOne(item, i + j + 1)));
    results.push(...batchRes);
    const ok = batchRes.filter(r => r.status === 'OK').length;
    console.log(`${ok}/${batchRes.length} OK`);
    batchRes.filter(r => r.status !== 'OK').forEach(r => console.log(`  ❌ ${r.ticker}: ${r.status} — ${r.error}`));
    batchRes.filter(r => r.status === 'OK' && r.coherenceIssues?.length > 0).forEach(r => console.log(`  ⚠️  ${r.ticker}: ${r.coherenceIssues.join(' | ')}`));
    if (i + BATCH < TICKERS.length) await sleep(DELAY_MS);
  }

  // ── Aggregate stats ──
  const ok = results.filter(r => r.status === 'OK');
  const errors = results.filter(r => r.status !== 'OK');
  const coherenceFails = ok.filter(r => !r.coherenceOk);
  const totalIn = ok.reduce((s, r) => s + (r.tokensIn||0), 0);
  const totalOut = ok.reduce((s, r) => s + (r.tokensOut||0), 0);
  const avgLatency = ok.reduce((s, r) => s + r.latencyMs, 0) / (ok.length || 1);
  const avgConf = ok.reduce((s, r) => s + r.confidence, 0) / (ok.length || 1);
  const verdicts = { COMPRA: 0, VENTA: 0, MANTENER: 0, OTHER: 0 };
  ok.forEach(r => { if (verdicts[r.verdict] !== undefined) verdicts[r.verdict]++; else verdicts.OTHER++; });
  const risks = { Bajo: 0, Medio: 0, Alto: 0 };
  ok.forEach(r => { if (risks[r.riskLevel] !== undefined) risks[r.riskLevel]++; });

  const report = {
    metadata: {
      timestamp: new Date().toISOString(),
      model: 'groq/llama-3.3-70b-versatile',
      totalTickers: TICKERS.length,
    },
    summary: {
      successRate: `${((ok.length / TICKERS.length)*100).toFixed(1)}%`,
      ok: ok.length, errors: errors.length,
      coherenceOk: ok.length - coherenceFails.length,
      coherenceFails: coherenceFails.length,
      coherencePassRate: `${(((ok.length - coherenceFails.length) / (ok.length||1))*100).toFixed(1)}%`,
      avgLatencyMs: Math.round(avgLatency),
      avgConfidence: parseFloat(avgConf.toFixed(1)),
      totalTokensIn: totalIn,
      totalTokensOut: totalOut,
      totalTokens: totalIn + totalOut,
      estimatedGroqTPDUsed: `${(((totalIn + totalOut) / 100000) * 100).toFixed(1)}% of 100K daily`,
    },
    verdictDistribution: verdicts,
    riskDistribution: risks,
    coherenceFailures: coherenceFails.map(r => ({ ticker: r.ticker, issues: r.coherenceIssues })),
    errors: errors.map(r => ({ ticker: r.ticker, status: r.status, error: r.error })),
    results: results.map(r => ({
      index: r.index, ticker: r.ticker, name: r.name, price: r.price,
      status: r.status, verdict: r.verdict, confidence: r.confidence,
      bullPct: r.bullPct, bearPct: r.bearPct, rsi: r.rsi,
      riskLevel: r.riskLevel, sentiment: r.sentimentScore, macd: r.macdSignal,
      tokensIn: r.tokensIn, tokensOut: r.tokensOut, latencyMs: r.latencyMs,
      coherenceOk: r.coherenceOk, coherenceIssues: r.coherenceIssues, error: r.error,
    })),
  };

  const ts = new Date().toISOString().replace(/[:.]/g,'').slice(0,15);
  const filename = `test_results_${ts}.json`;
  writeFileSync(filename, JSON.stringify(report, null, 2));

  console.log('\n' + '═'.repeat(60));
  console.log('RESULTS SUMMARY');
  console.log('═'.repeat(60));
  console.log(`✅ Success: ${ok.length}/50 (${report.summary.successRate})`);
  console.log(`❌ Errors:  ${errors.length}`);
  console.log(`🧠 Coherence pass: ${report.summary.coherenceOk}/50 (${report.summary.coherencePassRate})`);
  console.log(`⚡ Avg latency: ${Math.round(avgLatency)}ms`);
  console.log(`📊 Avg confidence: ${avgConf.toFixed(1)}%`);
  console.log(`🔢 Tokens: ${totalIn.toLocaleString()} in + ${totalOut.toLocaleString()} out = ${(totalIn+totalOut).toLocaleString()}`);
  console.log(`💰 Groq TPD used: ${report.summary.estimatedGroqTPDUsed}`);
  console.log(`📈 Verdicts: COMPRA=${verdicts.COMPRA} VENTA=${verdicts.VENTA} MANTENER=${verdicts.MANTENER}`);
  console.log(`🛡️  Risk: Bajo=${risks.Bajo} Medio=${risks.Medio} Alto=${risks.Alto}`);
  console.log(`\n📄 Full report: ${filename}`);

  return report;
}

main().catch(e => { console.error('Fatal:', e); process.exit(1); });
