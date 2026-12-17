import { createApp } from './app';
import { config } from './config';
import { initDatabase } from './db/database';
import { seedDatabase } from './db/seed';

async function main() {
  await initDatabase();
  await seedDatabase();

  const app = createApp();
  app.listen(config.port, () => {
    console.log(`DeskFlow backend listening on http://localhost:${config.port}`);
  });
}

main().catch((err) => {
  console.error('Failed to start DeskFlow backend:', err);
  process.exit(1);
});
