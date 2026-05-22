const KEYS = [
  'AIzaSyDJafwIbKZzgbzvQqmHxrH4T4rDz0wXSlg',
  'AIzaSyAD9KbQsCmMFYrLmgMUJlPE_scN5toGFqQ',
  'AIzaSyDxoScTlN8iJH5K8sCm8f_-GTLAs0axKSE',
  'AIzaSyB5N6qZ9hUVxsXd4BLAVQ3TKCIN8MPnSjo'
];

async function testKey(key, index) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: 'Hello' }] }] })
    });
    
    if (res.ok) {
      console.log(`✅ Key ${index + 1}: WORKING`);
      return true;
    } else if (res.status === 429) {
      console.log(`❌ Key ${index + 1}: RATE LIMITED (429)`);
    } else {
      const text = await res.text();
      console.log(`❌ Key ${index + 1}: ERROR ${res.status} - ${text.slice(0, 50)}...`);
    }
  } catch (e) {
    console.log(`❌ Key ${index + 1}: FETCH FAILED`);
  }
  return false;
}

async function run() {
  console.log('--- TESTING KEY POOL HEALTH ---');
  for (let i = 0; i < KEYS.length; i++) {
    await testKey(KEYS[i], i);
  }
}

run();
