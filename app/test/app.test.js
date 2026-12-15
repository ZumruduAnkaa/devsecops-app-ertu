const { test } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const { createApp, valideerWedstrijd } = require('../src/app');

function fakeDb({ werkt = true } = {}) {
  const wedstrijden = [];
  const check = () => { if (!werkt) throw new Error('weg'); };
  return {
    async getWedstrijden() { check(); return wedstrijden; },
    async getStats() {
      check();
      return {
        gespeeld: wedstrijden.length,
        gewonnen: wedstrijden.filter((w) => w.goals_voor > w.goals_tegen).length,
        gelijk: wedstrijden.filter((w) => w.goals_voor === w.goals_tegen).length,
        verloren: wedstrijden.filter((w) => w.goals_voor < w.goals_tegen).length,
        gemiddeld_cijfer: 0,
      };
    },
    async addWedstrijd(w) {
      check();
      const opgeslagen = { id: wedstrijden.length + 1, ...w };
      wedstrijden.unshift(opgeslagen);
      return opgeslagen;
    },
    async ping() { check(); },
  };
}

const opties = (db) => ({ db, version: 'test123', startedAt: new Date(Date.now() - 5000) });

const derby = {
  datum: '2026-11-01',
  tegenstander: 'Galatasaray',
  competitie: 'Süper Lig',
  thuis: true,
  goals_voor: 2,
  goals_tegen: 0,
  cijfer: 9,
};

test('GET /health geeft 200 als de database werkt', async () => {
  const res = await request(createApp(opties(fakeDb()))).get('/health');
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.status, 'ok');
  assert.strictEqual(res.body.database, 'ok');
});

test('GET /health geeft 503 als de database niet bereikbaar is', async () => {
  const res = await request(createApp(opties(fakeDb({ werkt: false })))).get('/health');
  assert.strictEqual(res.status, 503);
  assert.strictEqual(res.body.database, 'unreachable');
});

test('POST en GET /api/wedstrijden schrijven en lezen een wedstrijd', async () => {
  const app = createApp(opties(fakeDb()));
  const post = await request(app).post('/api/wedstrijden').send(derby);
  assert.strictEqual(post.status, 201);
  const get = await request(app).get('/api/wedstrijden');
  assert.strictEqual(get.body.length, 1);
  assert.strictEqual(get.body[0].tegenstander, 'Galatasaray');
});

test('GET /api/stats telt een overwinning', async () => {
  const app = createApp(opties(fakeDb()));
  await request(app).post('/api/wedstrijden').send(derby);
  const res = await request(app).get('/api/stats');
  assert.strictEqual(res.body.gespeeld, 1);
  assert.strictEqual(res.body.gewonnen, 1);
});

test('POST /api/wedstrijden weigert ongeldige invoer', async () => {
  const res = await request(createApp(opties(fakeDb()))).post('/api/wedstrijden').send({ ...derby, cijfer: 11 });
  assert.strictEqual(res.status, 400);
});

test('valideerWedstrijd weigert een foute datum en een negatieve score', () => {
  assert.strictEqual(valideerWedstrijd({ ...derby, datum: '1-11-2026' }), null);
  assert.strictEqual(valideerWedstrijd({ ...derby, goals_voor: -1 }), null);
  assert.ok(valideerWedstrijd(derby));
});

test('GET /api/info toont versie en uptime', async () => {
  const res = await request(createApp(opties(fakeDb()))).get('/api/info');
  assert.strictEqual(res.body.version, 'test123');
  assert.ok(res.body.uptimeSeconds >= 5);
});
