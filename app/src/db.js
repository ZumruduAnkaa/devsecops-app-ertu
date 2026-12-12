const { Pool } = require('pg');

function createDb() {
  const pool = new Pool({
    max: 5,
    connectionTimeoutMillis: 3000,
  });

  pool.on('error', (err) => {
    console.error('Databaseverbinding verbroken:', err.message);
  });

  return {
    async getMessages() {
      const result = await pool.query(
        'SELECT id, naam, tekst, aangemaakt_op FROM berichten ORDER BY aangemaakt_op DESC LIMIT 50'
      );
      return result.rows;
    },

    async addMessage(naam, tekst) {
      const result = await pool.query(
        'INSERT INTO berichten (naam, tekst) VALUES ($1, $2) RETURNING id, naam, tekst, aangemaakt_op',
        [naam, tekst]
      );
      return result.rows[0];
    },

    async ping() {
      await pool.query('SELECT 1');
    },

    async close() {
      await pool.end();
    },
  };
}

module.exports = { createDb };
