exports.handler = async function() {
  const URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRL2Syde0ShaQBKT7ZaUC06nCwDIfN0L34yzOWkCf_qQ1T4BDHypriPL9zJEmaUnVWTGZoLjnAPL-3Q/pub?gid=1505404639&single=true&output=csv';
  try {
    const response = await fetch(URL);
    const text = await response.text();
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'text/plain', 'Access-Control-Allow-Origin': '*' },
      body: text
    };
  } catch (err) {
    return { statusCode: 500, body: 'Error: ' + err.message };
  }
};
