// Quick Gemini API test with multiple versions and models
const KEY = 'AIzaSyDJafwIbKZzgbzvQqmHxrH4T4rDz0wXSlg';
const VERSIONS = ['v1', 'v1beta'];
const MODELS = ['gemini-1.5-flash', 'gemini-1.5-pro', 'gemini-pro'];

async function testGemini() {
  for (const ver of VERSIONS) {
    for (const model of MODELS) {
      const url = `https://generativelanguage.googleapis.com/${ver}/models/${model}:generateContent?key=${KEY}`;
      process.stdout.write(`Testing ${ver}/${model}... `);
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: 'Say "OK"' }] }],
            generationConfig: { temperature: 0, maxOutputTokens: 10 }
          })
        });
        
        if (res.ok) {
          const data = await res.json();
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
          console.log(`OK ✓ response: ${text?.trim()}`);
          console.log(`\n✅ WORKING CONFIG: ${ver}/models/${model}`);
          return;
        } else {
          const err = await res.json().catch(() => ({}));
          console.log(`FAIL ${res.status}: ${err.error?.message || 'Unknown error'}`);
        }
      } catch(e) {
        console.log(`FAILED: ${e.message}`);
      }
    }
  }
  console.log('\n❌ All combinations failed. Please check if the API Key is restricted or expired.');
}

testGemini();
