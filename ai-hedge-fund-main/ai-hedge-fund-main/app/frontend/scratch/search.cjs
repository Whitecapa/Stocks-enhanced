const fs = require('fs');
const path = require('path');

const targetPatterns = ['28.5', '120B', '1.8B', '3.80', '138', '155'];
const searchDir = path.resolve(__dirname, '..');
const ignoreDirs = ['node_modules', '.git', 'dist', '.firebase', '.temp', 'poetry.lock'];

function search(dir) {
  let files;
  try {
    files = fs.readdirSync(dir);
  } catch (e) {
    return;
  }
  for (const file of files) {
    const fullPath = path.join(dir, file);
    let stat;
    try {
      stat = fs.statSync(fullPath);
    } catch (e) {
      continue;
    }
    if (stat.isDirectory()) {
      if (ignoreDirs.some(d => file.includes(d))) continue;
      search(fullPath);
    } else if (stat.isFile()) {
      const ext = path.extname(file);
      if (['.json', '.js', '.ts', '.tsx', '.jsonl', '.html', '.css', '.yaml', '.yml'].includes(ext)) {
        try {
          const content = fs.readFileSync(fullPath, 'utf8');
          for (const pattern of targetPatterns) {
            if (content.includes(pattern)) {
              console.log(`Found "${pattern}" in: ${fullPath}`);
            }
          }
        } catch (e) {}
      }
    }
  }
}

search(searchDir);
console.log('Search completed.');
