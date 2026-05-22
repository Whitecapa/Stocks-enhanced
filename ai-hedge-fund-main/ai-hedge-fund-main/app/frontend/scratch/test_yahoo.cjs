async function testProxy(url, name) {
  try {
    const res = await fetch(url);
    if (res.ok) {
      const text = await res.text();
      console.log(`[${name}] Response text (first 300 chars): ${text.slice(0, 300)}`);
      try {
        const data = JSON.parse(text);
        console.log(`[${name}] Parsed JSON successfully! Keys: ${Object.keys(data).join(', ')}`);
        return data;
      } catch (err) {
        console.log(`[${name}] Failed to parse JSON: ${err.message}`);
      }
    } else {
      console.log(`[${name}] Failed with status ${res.status}: ${await res.text().catch(() => '').then(t => t.slice(0, 100))}`);
    }
  } catch (e) {
    console.log(`[${name}] Failed with error: ${e.message}`);
  }
  return null;
}

async function run() {
  const ticker = 'AAPL';
  const targetUrl = `https://query1.finance.yahoo.com/v10/finance/quoteSummary/${ticker}?modules=summaryDetail,defaultKeyStatistics,financialData`;
  
  console.log('Testing allorigins proxy...');
  const alloriginsUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`;
  await testProxy(alloriginsUrl, 'Allorigins');
}

run();
