const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { getAllowedOrigins } = require('../config/env');

let io;

function disconnectAtExpiry(socket, expiresAt) {
  if (!Number.isFinite(expiresAt)) return;
  let timer;
  function checkExpiry() {
    const remaining = expiresAt - Date.now();
    if (remaining <= 0) return socket.disconnect(true);
    // Node timers have a maximum delay even if the configured JWT lasts longer.
    timer = setTimeout(checkExpiry, Math.min(remaining, 2147483647));
    timer.unref();
  }
  socket.once('disconnect', () => clearTimeout(timer));
  checkExpiry();
}

const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: getAllowedOrigins(),
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) return next(new Error('Authentication error'));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('name role');
      if (!user) return next(new Error('User not found'));
      socket.user = user;
      socket.data.expiresAt = decoded.exp * 1000;
      next();
    } catch {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    disconnectAtExpiry(socket, socket.data.expiresAt);
    if (!socket.connected) return;
    const user = socket.user;
    // Join personal room
    socket.join(`user_${user._id}`);
    // Admins join admin room
    if (user.role === 'admin') socket.join('admins');

    console.log(`✅ Socket connected: ${user.name} (${user.role})`);

    socket.on('disconnect', () => {
      console.log(`❌ Socket disconnected: ${user.name}`);
    });
  });

  return io;
};

const getIO = () => {
  if (!io) throw new Error('Socket not initialized');
  return io;
};

module.exports = { initSocket, getIO };
