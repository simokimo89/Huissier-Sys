import 'dotenv/config';
import app from './app.js';
import { testConnection, closeConnection } from './config/database.js';

const PORT = parseInt(process.env.PORT || '5000');

async function startServer() {
  // Test database connection
  const dbConnected = await testConnection();
  if (!dbConnected) {
    console.warn('[Server] Starting without database connection - some features will be unavailable');
  }

  // Start Express server
  const server = app.listen(PORT, () => {
    console.log('══════════════════════════════════════════');
    console.log('  مكتب المفوض القضائي - Huissier API Server');
    console.log(`  Environment : ${process.env.NODE_ENV || 'development'}`);
    console.log(`  Port        : ${PORT}`);
    console.log(`  Database    : ${dbConnected ? '✅ Connected' : '❌ Disconnected'}`);
    console.log('══════════════════════════════════════════');
  });

  // Graceful shutdown
  const shutdown = async (signal) => {
    console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await closeConnection();
      console.log('[Server] Closed all connections. Goodbye.');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((error) => {
  console.error('[Server] Failed to start:', error);
  process.exit(1);
});
