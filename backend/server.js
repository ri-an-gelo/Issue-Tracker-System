require('dotenv').config();
const app = require('./app');
const { testConnection } = require('./config/db');

const PORT = Number(process.env.PORT || 5000);

async function startServer() {
  try {
    await testConnection();
    console.log('MySQL database connection established.');
  } catch (err) {
    console.error('WARNING: Could not connect to MySQL database on startup:', err.message);
    console.error('Please verify DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, and DB_NAME in backend/.env.');
  }

  app.listen(PORT, () => {
    console.log(`Issue Tracker API server running on http://localhost:${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  });
}

startServer();
