import { env, isCloudinaryConfigured, isSmtpConfigured } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { createApp } from './app.js';
import { seedDatabaseIfEmpty } from './seed/seedData.js';

async function startServer() {
  const { mode } = await connectDatabase();

  if (env.autoSeedDev && !env.isProd) {
    await seedDatabaseIfEmpty();
  }

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`\n=== Campus Finder API Server ===`);
    console.log(`URL:      http://localhost:${env.port}`);
    console.log(`Database: ${mode}`);
    console.log(`Storage:  ${isCloudinaryConfigured ? 'Cloudinary' : 'Local Dev Uploads (/uploads)'}`);
    console.log(`Email:    ${isSmtpConfigured ? 'SMTP Configured' : 'Dev Console Fallback'}\n`);
  });

  const shutdown = async () => {
    console.log('\nShutting down Campus Finder API...');
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start Campus Finder API:', err);
  process.exit(1);
});
