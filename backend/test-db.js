const { poolPromise } = require('./db');

async function testDatabase() {
  try {
    const pool = await poolPromise;

    const result = await pool.request().query(
      'SELECT DB_NAME() AS DatabaseName'
    );

    console.log('Database:', result.recordset[0].DatabaseName);
    console.log('Database connection successful!');
  } catch (error) {
    console.error('Database test failed:', error);
  } finally {
    process.exit();
  }
}

testDatabase();