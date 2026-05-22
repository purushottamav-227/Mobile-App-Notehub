import { connectDatabase } from './config/db';
import { env } from './config/env';
import { createApp } from './app';

async function startServer() {
  await connectDatabase();
  const app = createApp();

  app.listen(env.PORT, () => {
    console.log(`NoteHub backend listening on port ${env.PORT}`);
  });
}

void startServer().catch(error => {
  console.error('Failed to start backend service', error);
  process.exit(1);
});
