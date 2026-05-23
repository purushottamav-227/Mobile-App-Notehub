import bcrypt from 'bcryptjs';
import { connectDatabase, isDatabaseReady } from './config/db';
import { env } from './config/env';
import { createApp } from './app';
import { UserModel } from './models/User';
import { createMemoryUser, findMemoryUserByEmail } from './store/memoryStore';

async function ensureAdminSeed() {
  const adminEmail = 'admin@notehub.com';

  if (isDatabaseReady()) {
    const existingAdmin = await UserModel.findOne({ email: adminEmail.toLowerCase() });
    if (existingAdmin) {
      return;
    }

    const passwordHash = await bcrypt.hash('admin123', 12);
    await UserModel.create({
      firstName: 'Admin',
      lastName: 'User',
      email: adminEmail,
      passwordHash,
      role: 'admin'
    });
    return;
  }

  if (!findMemoryUserByEmail(adminEmail, 'admin')) {
    await createMemoryUser({
      firstName: 'Admin',
      lastName: 'User',
      email: adminEmail,
      password: 'admin123',
      role: 'admin'
    });
  }
}

async function startServer() {
  await connectDatabase();
  await ensureAdminSeed();
  const app = createApp();

  app.listen(env.PORT, () => {
    console.log(`NoteHub backend listening on port ${env.PORT}`);
  });
}

void startServer().catch(error => {
  console.error('Failed to start backend service', error);
  process.exit(1);
});
