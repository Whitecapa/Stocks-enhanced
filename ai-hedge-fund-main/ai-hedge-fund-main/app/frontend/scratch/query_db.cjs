const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://txwwhsrumqclwvnbtdta.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR4d3doc3J1bXFjbHd2bmJ0ZHRhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc4OTYyNDEsImV4cCI6MjA5MzQ3MjI0MX0.dsK080Ih5EwMuv8zESxiUi1b7dQaAdkWj-uyzZnX-Rw';

const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const { data, error } = await supabase
    .from('analyses')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(10);

  if (error) {
    console.error('Error fetching analyses:', error);
  } else {
    console.log(`Found ${data.length} recent analyses:`);
    data.forEach((row, i) => {
      console.log(`\n--- Analysis #${i + 1} ---`);
      console.log(`ID: ${row.id}`);
      console.log(`Created At: ${row.created_at}`);
      console.log(`Ticker: ${row.ticker}`);
      console.log(`Action: ${row.action}`);
      console.log(`Confidence: ${row.confidence}`);
      console.log('Result JSON current_price:', row.result_json?.current_price);
      console.log('Result JSON basic verdict:', row.result_json?.basic?.verdict);
      console.log('Result JSON advanced PE:', row.result_json?.advanced?.technical_sheet?.pe_ratio);
      console.log('Full Result JSON:', JSON.stringify(row.result_json, null, 2).slice(0, 300) + '...');
    });
  }
}

run();
