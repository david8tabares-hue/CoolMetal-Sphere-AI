import fs from 'node:fs';
import { openStore } from './db.js';
import { createApp } from './app.js';

if (fs.existsSync('.env')) process.loadEnvFile('.env');

const port = Number(process.env.PORT || 3000);
const store = await openStore();
const app = createApp(store);
await app.locals.ready;

const server = app.listen(port, () => {
  console.log(`Control financiero en http://localhost:${port}`);
  console.log(`Base de datos: ${store.engine} (${store.location})`);
});

const shutdown = async () => {
  server.close();
  await app.locals.regenerate().catch(() => {});
  await store.close();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
