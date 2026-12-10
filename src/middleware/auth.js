import jwt from 'jsonwebtoken';
import { prisma } from '../config/db.js';
import { getJwtSecret } from '../config/security.js';

export const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token lipsă sau invalid.' });
  }

  let decoded;
  try {
    decoded = jwt.verify(authHeader.slice(7), getJwtSecret(), { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ error: 'Autentificare eșuată.' });
  }

  const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
  if (!user) return res.status(401).json({ error: 'Utilizator inexistent.' });
  req.user = user;

  const allowedDuringPasswordChange =
    req.baseUrl === '/api/auth' &&
    ((req.method === 'GET' && req.path === '/me') ||
      (req.method === 'POST' && req.path === '/change-password'));
  if (user.mustChangePassword && !allowedDuringPasswordChange) {
    return res.status(403).json({ error: 'Schimbă parola înainte de a continua.' });
  }

  next();
};

export const requireAdmin = (req, res, next) => {
  if (req.user?.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Acces permis doar administratorilor de resurse.' });
  }
  next();
};
