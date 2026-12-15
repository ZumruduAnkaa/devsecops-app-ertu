const { Pool } = require('pg');

const KOLOMMEN = `id, to_char(datum, 'YYYY-MM-DD') AS datum, tegenstander, competitie, thuis,
                  goals_voor, goals_tegen, cijfer`;

function createDb() {
  const pool = new Pool({
    max: 5,
    connectionTimeoutMillis: 3000,
  });

  pool.on('error', (err) => {
    console.error('Databaseverbinding verbroken:', err.message);
  });

  return {
    async getWedstrijden() {
      const result = await pool.query(
        `SELECT ${KOLOMMEN} FROM wedstrijden ORDER BY datum DESC, id DESC LIMIT 100`
      );
      return result.rows;
    },

    async getStats() {
      const result = await pool.query(
        `SELECT COUNT(*)::int AS gespeeld,
                COUNT(*) FILTER (WHERE goals_voor > goals_tegen)::int AS gewonnen,
                COUNT(*) FILTER (WHERE goals_voor = goals_tegen)::int AS gelijk,
                COUNT(*) FILTER (WHERE goals_voor < goals_tegen)::int AS verloren,
                COALESCE(ROUND(AVG(cijfer), 1), 0)::float AS gemiddeld_cijfer
           FROM wedstrijden`
      );
      return result.rows[0];
    },

    async addWedstrijd(w) {
      const result = await pool.query(
        `INSERT INTO wedstrijden (datum, tegenstander, competitie, thuis, goals_voor, goals_tegen, cijfer)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING ${KOLOMMEN}`,
        [w.datum, w.tegenstander, w.competitie, w.thuis, w.goals_voor, w.goals_tegen, w.cijfer]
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
