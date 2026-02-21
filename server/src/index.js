import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import app from './app.js';

const bootstrap = async () => {
  await connectDatabase(env.mongoUri);
  app.listen(env.port, () => {
    console.log(`Server listening on http://localhost:${env.port}`);
  });
};

bootstrap().catch((error) => {
  console.error('Failed to start server', error);
  console.error(
    'Check that MongoDB is running and MONGODB_URI is correct in server/.env'
  );
  process.exit(1);
});
