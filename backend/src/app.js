const express = require('express');
const cors = require('cors');
const compression = require('compression');
const helmet = require('helmet');
const { getAllowedOrigins } = require('./config/env');
const { sendError } = require('./utils/http');

const authRoutes = require('./routes/auth.routes');
const complaintRoutes = require('./routes/complaint.routes');
const adminRoutes = require('./routes/admin.routes');
const userRoutes = require('./routes/user.routes');
const configRoutes = require('./routes/config.routes');

const app = express();

const allowedOrigins = getAllowedOrigins();
app.disable('x-powered-by');
app.use(helmet());
app.use(compression());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin.replace(/\/$/, ''))) return callback(null, true);
    const error = new Error('Origin not allowed by CORS');
    error.status = 403;
    return callback(error);
  },
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

app.use('/api/auth', authRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/users', userRoutes);
app.use('/api/config', configRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date() }));

app.use('/api', (req, res) => res.status(404).json({ success: false, message: 'API endpoint not found' }));

// Global error handler
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  return sendError(res, err);
});

module.exports = app;
