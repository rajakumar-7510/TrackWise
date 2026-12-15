import 'dotenv/config';
import connectDB, { closeDB } from './config/db.js';
import app from './app.js';

const PORT = Number(process.env.PORT) || 5000;

const startServer = async () => {
  await connectDB();
  const server = app.listen(PORT, () => {
    console.log(`TrackWise API server listening on port ${PORT}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await closeDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
};

startServer();
