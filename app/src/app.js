const path = require('node:path');
const express = require('express');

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

  app.get('/api/berichten', async (req, res) => {
    try {
      res.json(await db.getMessages());
    } catch (err) {
      console.error('Lezen mislukt:', err.message);
      res.status(500).json({ error: 'Database niet bereikbaar' });
    }
  });

  app.post('/api/berichten', async (req, res) => {
    const naam = String(req.body?.naam ?? '').trim();
    const tekst = String(req.body?.tekst ?? '').trim();

    if (!naam || !tekst || naam.length > 50 || tekst.length > 500) {
      return res.status(400).json({ error: 'Naam (max 50) en tekst (max 500) zijn verplicht' });
    }

    try {
      const bericht = await db.addMessage(naam, tekst);
      if (req.is('application/x-www-form-urlencoded')) return res.redirect(303, '/');
      res.status(201).json(bericht);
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

module.exports = { createApp };
