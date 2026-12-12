const { createApp } = require('./app');
const { createDb } = require('./db');

const PORT = Number(process.env.PORT) || 3000;
const VERSION = process.env.APP_VERSION || 'dev';
const STARTED_AT = new Date();

const db = createDb();
const app = createApp({ db, version: VERSION, startedAt: STARTED_AT });

const server = app.listen(PORT, () => {
  console.log(`App versie ${VERSION} luistert op poort ${PORT}`);
});

function shutdown(signal) {
  console.log(`${signal} ontvangen, afsluiten...`);
  server.close(async () => {
    await db.close();
    process.exit(0);
  });
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
