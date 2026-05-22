async function fetchCurrentPrice(ticker) {
  // Source 1: Yahoo Finance chart via allorigins /raw
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?interval=1m&range=1d`;
    const res = await fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`);
    if (res.ok) {
      const data = await res.json();
      const price = data?.chart?.result?.[0]?.meta?.regularMarketPrice
        || data?.chart?.result?.[0]?.meta?.chartPreviousClose;
      console.log('Source 1 response price:', price);
      if (price && price > 0) return price;
    }
  } catch (e) { console.log('Source 1 error:', e.message); }

  // Source 2: Yahoo Finance v8 via corsproxy.io
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?interval=1d&range=5d`;
    const res = await fetch(`https://corsproxy.io/?${encodeURIComponent(url)}`);
    if (res.ok) {
      const data = await res.json();
      const price = data?.chart?.result?.[0]?.meta?.regularMarketPrice
        || data?.chart?.result?.[0]?.meta?.chartPreviousClose;
      console.log('Source 2 response price:', price);
      if (price && price > 0) return price;
    }
  } catch (e) { console.log('Source 2 error:', e.message); }

  // Source 3: Yahoo Finance quoteSummary via allorigins
  try {
    const url = `https://query1.finance.yahoo.com/v10/finance/quoteSummary/${ticker}?modules=price`;
    const res = await fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`);
    if (res.ok) {
      const data = await res.json();
      const price = data?.quoteSummary?.result?.[0]?.price?.regularMarketPrice?.raw;
      console.log('Source 3 response price:', price);
      if (price && price > 0) return price;
    }
  } catch (e) { console.log('Source 3 error:', e.message); }

  // Source 4: Yahoo Finance search quote
  try {
    const url = `https://query2.finance.yahoo.com/v8/finance/chart/${ticker}?interval=1d&range=1d`;
    const res = await fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`);
    if (res.ok) {
      const data = await res.json();
      const price = data?.chart?.result?.[0]?.meta?.regularMarketPrice;
      console.log('Source 4 response price:', price);
      if (price && price > 0) return price;
    }
  } catch (e) { console.log('Source 4 error:', e.message); }

  return 0;
}

fetchCurrentPrice('GOOG').then(price => {
  console.log('Final price fetched for GOOG:', price);
});
