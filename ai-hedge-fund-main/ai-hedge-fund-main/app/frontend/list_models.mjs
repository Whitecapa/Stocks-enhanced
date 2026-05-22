const KEY = 'AIzaSyDJafwIbKZzgbzvQqmHxrH4T4rDz0wXSlg';

async function listModels() {
  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${KEY}`;
  try {
    const res = await fetch(url);
    const data = await res.json();
    if (res.ok) {
      console.log('Available Models:');
      data.models.forEach(m => console.log(`- ${m.name}`));
    } else {
      console.log(`Error ${res.status}: ${JSON.stringify(data)}`);
    }
  } catch (e) {
    console.log(`Failed: ${e.message}`);
  }
}

listModels();
