require('dotenv').config();

const app = require('./app');
const connectDatabase = require('./config/db');

const port = process.env.PORT || 3000;

// Connect first, then listen. A server that accepts requests without a
// database only produces confusing 500s.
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