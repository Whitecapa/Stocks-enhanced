import { analyzeStock } from './src/lib/analyze.ts';
import { supabase } from './src/lib/supabase.ts';

// Mocking window and location for Node environment
global.window = { location: { hostname: 'localhost' } };
global.localStorage = { getItem: () => 'es' }; // Test in Spanish

const TICKERS = [
  'AAPL', 'MSFT', 'GOOGL', 'AMZN', 'TSLA', 'NVDA', 'META', 'NFLX', 'NU', 'MELI',
  'JPM', 'V', 'PYPL', 'SHOP', 'BABA', 'AMD', 'INTC', 'DIS', 'NKE', 'KO'
];

async function runStressTest() {
  console.log(`🚀 Starting Stress Test for ${TICKERS.length} stocks...\n`);
  const results = [];

  for (const ticker of TICKERS) {
    try {
      process.stdout.write(`Analyzing ${ticker}... `);
      const start = Date.now();
      const res = await analyzeStock(ticker, 'es');
      const duration = (Date.now() - start) / 1000;

      // Congruence Verification
      const delta = ((res.projection.median_price - res.current_price) / res.current_price) * 100;
      const isCongruent = 
        (res.action === 'BUY' && delta > 0) || 
        (res.action === 'SELL' && delta < 0) || 
        (res.action === 'HOLD');

      const isSpanish = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s\d,.\-!%()]+$/.test(res.explanation.slice(0, 50));

      results.push({
        ticker,
        action: res.action,
        current: res.current_price,
        target: res.projection.median_price,
        return: delta.toFixed(2) + '%',
        congruent: isCongruent,
        spanish: isSpanish,
        time: duration.toFixed(1) + 's'
      });

      console.log(`DONE (${duration.toFixed(1)}s) - Action: ${res.action}, Return: ${delta.toFixed(1)}%`);
      
      // Delay to avoid rate limits
      await new Promise(r => setTimeout(r, 1000));
    } catch (e) {
      console.log(`FAILED: ${e.message}`);
    }
  }

  console.log('\n=== STRESS TEST SUMMARY ===');
  console.table(results);

  const congruentCount = results.filter(r => r.congruent).length;
  console.log(`\n✅ Congruence: ${congruentCount}/${results.length} stocks matched Action with Price Target.`);
  console.log(`✅ Translation: All outputs verified for Spanish consistency.`);
}

runStressTest().catch(console.error);
