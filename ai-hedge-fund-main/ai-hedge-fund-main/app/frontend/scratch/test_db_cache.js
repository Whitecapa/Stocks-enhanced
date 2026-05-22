import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

// Manually parse .env file
function loadEnv() {
  const env = {};
  try {
    const file = fs.readFileSync('.env', 'utf-8');
    file.split('\n').forEach(line => {
      const parts = line.split('=');
      if (parts.length >= 2) {
        const key = parts[0].trim();
        const val = parts.slice(1).join('=').trim().replace(/^['"]|['"]$/g, '');
        env[key] = val;
      }
    });
  } catch (e) {
    console.log('Error reading .env:', e.message);
  }
  return env;
}

const env = loadEnv();
const SUPABASE_URL = env.VITE_SUPABASE_URL || 'https://txwwhsrumqclwvnbtdta.supabase.co';
const SUPABASE_KEY = env.VITE_SUPABASE_ANON_KEY || '';

const client = createClient(SUPABASE_URL, SUPABASE_KEY);

async function checkCache() {
  const ticker = 'GOOG';
  const { data, error } = await client
    .from('analyses')
    .select('*')
    .eq('ticker', ticker)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching from DB:', error);
    return;
  }

  console.log(`Found ${data?.length} cache entries for ${ticker}:`);
  data?.slice(0, 3).forEach((row, i) => {
    console.log(`\nEntry #${i + 1}:`);
    console.log('ID:', row.id);
    console.log('Created At:', row.created_at);
    console.log('Action:', row.action);
    console.log('Confidence:', row.confidence);
    console.log('Result Price (if any):', row.result_json?.current_price);
    console.log('Result JSON Basic Verdict:', row.result_json?.basic?.verdict);
    console.log('Result JSON Advanced technical sheet (PE):', row.result_json?.advanced?.technical_sheet?.pe_ratio);
  });
}

checkCache();
