const express = require('express');

const app = express();

app.use(express.json());

// Render and any uptime monitor can ask this without a token.
app.get('/api/v1/health', (req, res) => {
  res.json({ status: 'ok' });
});

module.exports = app;