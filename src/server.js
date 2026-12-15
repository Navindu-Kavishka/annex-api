require('dotenv').config();

const app = require('./app');
const connectDatabase = require('./config/db');

const port = process.env.PORT || 3000;

// connect database then listen
connectDatabase()
  .then(() => {
    app.listen(port, () => {
      console.log(`Annex API listening on http://localhost:${port}/api/v1`);
    });
  })
  .catch((error) => {
    console.error('Cannot start: ' + error.message);
    process.exit(1);
  });