import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './modules/auth/auth.routes.js';
import resourceRoutes from './modules/resources/resources.routes.js';
import bookingRoutes from './modules/bookings/bookings.routes.js';
import { getJwtSecret } from './config/security.js';
import { prisma } from './config/db.js';

dotenv.config();
getJwtSecret();

const app = express();
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json({ limit: '7mb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'campus-cercetare-backend' });
});

app.get('/api/ready', async (req, res, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ready', database: 'connected' });
  } catch (error) {
    next(error);
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/resources', resourceRoutes);
app.use('/api/bookings', bookingRoutes);

app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Cererea este prea mare. Dimensiunea maximă a imaginii este 5 MB.' });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Cererea conține date JSON invalide.' });
  }
  next(err);
});

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Endpoint-ul solicitat nu există.' });
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  console.error('Unhandled API error:', err);
  res.status(500).json({ error: 'A apărut o eroare internă a serverului.' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Backend API running on http://localhost:${PORT}`);
});
