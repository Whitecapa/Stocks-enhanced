async function testChartMeta(ticker) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?interval=1d&range=1d`;
  try {
    const res = await fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`);
    if (res.ok) {
      const data = await res.json();
      const meta = data?.chart?.result?.[0]?.meta;
      console.log('Chart Meta for', ticker, ':', meta);
    }
  } catch (e) {
    console.error('Error:', e.message);
  }
}

testChartMeta('GOOG');
