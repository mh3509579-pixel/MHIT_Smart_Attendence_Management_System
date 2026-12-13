'use strict';

const path = require('path');
const express = require('express');
const cors = require('cors');

const { initPool, closePool, DB_CONFIG } = require('./db/pool');
const repo = require('./db/repository');

const port = process.env.PORT || 8000;
const root = __dirname;

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.get('/api/health', async (req, res) => {
  try {
    const conn = await require('./db/pool').getConnection();
    try {
      await conn.execute('SELECT 1 FROM dual');
    } finally {
      await conn.close();
    }
    res.json({ ok: true, database: `${DB_CONFIG.user}@${DB_CONFIG.connectString}` });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

app.get('/api/all', async (req, res) => {
  try {
    res.json(await repo.getAll());
  } catch (e) {
    console.error('GET /api/all', e);
    res.status(500).json({ ok: false, error: e.message });
  }
});

app.get('/api/:resource', async (req, res) => {
  try {
    res.json(await repo.getOne(req.params.resource));
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

app.post('/api/:resource', async (req, res) => {
  try {
    const count = await repo.replaceResource(req.params.resource, req.body);
    res.json({ ok: true, resource: req.params.resource, count });
  } catch (e) {
    console.error('POST /api/' + req.params.resource, e);
    res.status(400).json({ ok: false, error: e.message });
  }
});

app.use(express.static(root, { extensions: ['html'] }));

app.get('/', (req, res) => res.sendFile(path.join(root, 'index.html')));

(async () => {
  try {
    await initPool();
    console.log(`Connected to Oracle as ${DB_CONFIG.user} (${DB_CONFIG.connectString})`);
  } catch (e) {
    console.error('WARNING: Could not connect to Oracle at startup:', e.message);
    console.error('The static site will still be served, but API calls will fail.');
  }

  app.listen(port, () => {
    console.log(`MHIT Attendance System running at http://localhost:${port}/index.html`);
  });
})();

async function shutdown() {
  try { await closePool(); } catch (e) { /* ignore */ }
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
