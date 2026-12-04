
const sql = require('mssql');
const path = require('path');

require('dotenv').config({
  path: path.join(__dirname, '.env')
});

const config = {
  server: process.env.DB_SERVER,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  port: parseInt(process.env.DB_PORT, 10) || 1433,
  options: {
    encrypt: process.env.DB_ENCRYPT === 'true',
    trustServerCertificate: true,
    enableArithAbort: true
  },
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000
  }
};

if (!config.server || !config.database || !config.user || !config.password) {
  console.error(
    'Database configuration is incomplete. Check DB_SERVER, DB_NAME, DB_USER and DB_PASSWORD in backend/.env'
  );
  process.exit(1);
}

const poolPromise = new sql.ConnectionPool(config)
  .connect()
  .then(pool => {
    console.log('Connected to SQL Server ✓');
    return pool;
  })
  .catch(err => {
  console.error('SQL Server connection failed.');
  console.error('Error code:', err.code);
  console.error('Error message:', err.message);
  console.error('Original error:', err.originalError?.message);
  process.exitCode = 1;
  throw err;
});

module.exports = { sql, poolPromise };
