require('dotenv').config();
const { validateEnv } = require('./config/env');
validateEnv();
const http = require('http');
const app = require('./app');
const connectDB = require('./config/db');
const { initSocket } = require('./sockets/socket');

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

connectDB().then((db) => {
  const io = initSocket(server);
  let stopping = false;
  async function shutdown() {
    if (stopping) return;
    stopping = true;
    // Stop accepting requests and finish active responses before closing MongoDB.
    const deadline = setTimeout(() => process.exit(1), 25000);
    deadline.unref();
    try {
      await io.close();
      await db.disconnect();
    } catch (err) {
      console.error('Shutdown failed:', err.message);
      process.exitCode = 1;
    }
  }
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
  server.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
  });
}).catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
