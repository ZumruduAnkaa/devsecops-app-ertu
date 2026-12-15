const path = require('node:path');
const express = require('express');

function geheelGetal(waarde, min, max) {
  if (waarde === '' || waarde === null || waarde === undefined) return null;
  const n = Number(waarde);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
}

function valideerWedstrijd(body = {}) {
  const datum = String(body.datum ?? '').trim();
  const tegenstander = String(body.tegenstander ?? '').trim();
  const competitie = String(body.competitie ?? '').trim();
  const thuis = body.thuis === true || body.thuis === 'true' || body.thuis === 'on';
  const goals_voor = geheelGetal(body.goals_voor, 0, 20);
  const goals_tegen = geheelGetal(body.goals_tegen, 0, 20);
  const cijfer = geheelGetal(body.cijfer, 1, 10);

  const geldigeDatum = /^\d{4}-\d{2}-\d{2}$/.test(datum) && !Number.isNaN(Date.parse(datum));
  if (!geldigeDatum || !tegenstander || tegenstander.length > 60 || !competitie || competitie.length > 40) {
    return null;
  }
  if (goals_voor === null || goals_tegen === null || cijfer === null) {
    return null;
  }
  return { datum, tegenstander, competitie, thuis, goals_voor, goals_tegen, cijfer };
}

function createApp({ db, version, startedAt }) {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '10kb' }));
  app.use(express.urlencoded({ extended: false, limit: '10kb' }));
  app.use(express.static(path.join(__dirname, 'public')));

  app.get('/api/info', (req, res) => {
    res.json({
      version,
      startedAt: startedAt.toISOString(),
      uptimeSeconds: Math.floor((Date.now() - startedAt.getTime()) / 1000),
    });
  });

  app.get('/api/wedstrijden', async (req, res) => {
    try {
      res.json(await db.getWedstrijden());
    } catch (err) {
      console.error('Lezen mislukt:', err.message);
      res.status(500).json({ error: 'Database niet bereikbaar' });
    }
  });

  app.get('/api/stats', async (req, res) => {
    try {
      res.json(await db.getStats());
    } catch (err) {
      console.error('Stats mislukt:', err.message);
      res.status(500).json({ error: 'Database niet bereikbaar' });
    }
  });

  app.post('/api/wedstrijden', async (req, res) => {
    const wedstrijd = valideerWedstrijd(req.body);
    if (!wedstrijd) {
      return res.status(400).json({ error: 'Vul een geldige datum, tegenstander, competitie, score (0-20) en cijfer (1-10) in' });
    }

    try {
      const opgeslagen = await db.addWedstrijd(wedstrijd);
      if (req.is('application/x-www-form-urlencoded')) return res.redirect(303, '/');
      res.status(201).json(opgeslagen);
    } catch (err) {
      console.error('Schrijven mislukt:', err.message);
      res.status(500).json({ error: 'Database niet bereikbaar' });
    }
  });

  app.get('/health', async (req, res) => {
    const body = {
      status: 'ok',
      database: 'ok',
      version,
      uptimeSeconds: Math.floor((Date.now() - startedAt.getTime()) / 1000),
    };
    try {
      await db.ping();
      res.json(body);
    } catch (err) {
      res.status(503).json({ ...body, status: 'error', database: 'unreachable' });
    }
  });

  return app;
}

module.exports = { createApp, valideerWedstrijd };
