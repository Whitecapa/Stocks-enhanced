const GEMINI_KEY = 'AIzaSyDJafwIbKZzgbzvQqmHxrH4T4rDz0wXSlg';
const MODELS = ['gemini-2.0-flash', 'gemini-2.5-flash'];

const TICKERS = [
  'AAPL', 'MSFT', 'GOOGL', 'AMZN', 'TSLA', 'NVDA', 'META', 'NFLX', 'NU', 'MELI',
  'JPM', 'V', 'PYPL', 'SHOP', 'BABA', 'AMD', 'INTC', 'DIS', 'NKE', 'KO'
];

async function callGemini(prompt) {
  for (const model of MODELS) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_KEY}`;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.7, maxOutputTokens: 2048 },
        }),
      });
      if (!res.ok) continue;
      const data = await res.json();
      return data.candidates?.[0]?.content?.parts?.[0]?.text;
    } catch { continue; }
  }
  return null;
}

async function fetchPrice(ticker) {
  try {
    const res = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?interval=1m&range=1d`);
    const data = await res.json();
    return data.chart.result[0].meta.regularMarketPrice;
  } catch { return 150.0; }
}

const PROMPT = (ticker, price, lang) => `Analyze ${ticker} at current price $${price}. 
Respond in ${lang === 'es' ? 'Spanish' : 'English'}. 
Return strictly JSON: {"ticker": "${ticker}", "action": "BUY/SELL/HOLD", "median_price": <number>, "explanation": "<short summary in Spanish>"}
Ensure median_price > current price if action is BUY, and < current price if action is SELL.`;

async function runTest() {
  console.log(`🚀 Verifying logic for 20 diverse stocks...\n`);
  const results = [];

  for (const ticker of TICKERS) {
    const price = await fetchPrice(ticker);
    const text = await callGemini(PROMPT(ticker, price, 'es'));
    if (!text) continue;

    let res;
    try {
      const cleaned = text.replace(/^```json\s*/m, '').replace(/^```\s*/m, '').replace(/```\s*$/m, '').trim();
      res = JSON.parse(cleaned);
    } catch {
      const match = text.match(/\{[\s\S]*\}/);
      if (match) {
        try { res = JSON.parse(match[0]); } catch { 
          console.log(`❌ ${ticker}: Regex JSON parse fail`); 
          continue; 
        }
      } else {
        console.log(`❌ ${ticker}: No JSON found in response`);
        continue;
      }
    }

    const delta = ((res.median_price - price) / price) * 100;
    
    results.push({
      Ticker: ticker,
      Price: '$' + price.toFixed(2),
      Target: '$' + res.median_price.toFixed(2),
      Action: res.action,
      Return: delta.toFixed(1) + '%',
      Congruent: (res.action === 'BUY' && delta > 0) || (res.action === 'SELL' && delta < 0) || res.action === 'HOLD',
      Spanish: /[\u00C0-\u017F]/.test(res.explanation)
    });
    console.log(`✅ ${ticker}: ${res.action} (Current: $${price.toFixed(2)} -> Target: $${res.median_price.toFixed(2)})`);
    await new Promise(r => setTimeout(r, 500));
  }

  console.log('\n=== ANALYSIS VERIFICATION SUMMARY ===');
  console.table(results);
}

runTest();
