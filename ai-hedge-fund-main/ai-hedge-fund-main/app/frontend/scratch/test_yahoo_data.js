async function fetchQuoteData(ticker) {
  const url = `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${ticker}`;
  const proxies = [
    `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`
  ];

  for (const proxyUrl of proxies) {
    try {
      console.log('Fetching from proxy:', proxyUrl.split('?')[0]);
      const res = await fetch(proxyUrl);
      const text = await res.text();
      console.log('Status code:', res.status);
      console.log('Response body snippet:', text.slice(0, 500));
      
      const json = JSON.parse(text);
      const result = json?.quoteResponse?.result?.[0];
      if (result) {
        console.log('Successfully parsed result!');
        console.log('Keys in result:', Object.keys(result));
        
        // Extract values
        const pe = result.trailingPE || result.forwardPE || 'N/A';
        const pb = result.priceToBook || 'N/A';
        const eps = result.epsTrailingTwelveMonths || 'N/A';
        const beta = result.beta || 'N/A';
        const marketCap = result.marketCap || 'N/A';
        const volume = result.regularMarketVolume || 'N/A';
        const high52w = result.fiftyTwoWeekHigh || 'N/A';
        const low52w = result.fiftyTwoWeekLow || 'N/A';
        const price = result.regularMarketPrice || 'N/A';

        console.log({ price, pe, pb, eps, beta, marketCap, volume, high52w, low52w });
        return result;
      } else {
        console.log('No result found in quote JSON:', json);
      }
    } catch (e) {
      console.log('Error fetching from proxy:', e.message);
    }
  }
  return null;
}

fetchQuoteData('GOOG').then(data => {
  console.log('Done.');
});
