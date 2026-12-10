import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../../config/db.js';
import { getJwtSecret } from '../../config/security.js';
import { authenticate, requireAdmin } from '../../middleware/auth.js';
import { hashPassword, isValidPassword, verifyPassword } from './password.js';

const router = Router();

const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  department: true,
  role: true,
  mustChangePassword: true,
};

const normalizeEmail = (email) =>
  typeof email === 'string' ? email.trim().toLowerCase() : '';

const isValidEmail = (email) =>
  email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const isStudentEmail = (email) => email.endsWith('@student.usv.ro');

const toPublicUser = ({ id, name, email, department, role, mustChangePassword }) => ({
  id,
  name,
  email,
  department,
  role,
  mustChangePassword,
});

function issueToken(user) {
  return jwt.sign({ userId: user.id }, getJwtSecret(), { expiresIn: '8h' });
}

router.post('/register', async (req, res) => {
  const { name, email: submittedEmail, department, password } = req.body ?? {};
  const email = normalizeEmail(submittedEmail);

  if (
    typeof name !== 'string' ||
    name.trim().length < 2 ||
    name.trim().length > 100 ||
    !isValidEmail(email) ||
    !isStudentEmail(email) ||
    typeof department !== 'string' ||
    department.trim().length < 2 ||
    department.trim().length > 120 ||
    !isValidPassword(password)
  ) {
    return res.status(400).json({
      error: 'Completează datele valide; folosește un e-mail @student.usv.ro și o parolă de minimum 12 caractere.',
    });
  }

  try {
    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email,
        department: department.trim(),
        role: 'STUDENT',
        passwordHash: await hashPassword(password),
      },
      select: publicUserSelect,
    });
    const token = issueToken(user);
    res.status(201).json({ token, user });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({ error: 'Există deja un cont cu această adresă de e-mail.' });
    }
    throw error;
  }
});

router.post('/login', async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const { password } = req.body ?? {};
  if (!isValidEmail(email) || !isValidPassword(password)) {
    return res.status(400).json({ error: 'Adresa de e-mail sau parola este invalidă.' });
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { ...publicUserSelect, passwordHash: true },
  });
  const passwordMatches = user?.passwordHash
    ? await verifyPassword(password, user.passwordHash)
    : false;
  if (!passwordMatches) {
    return res.status(401).json({ error: 'Adresa de e-mail sau parola este incorectă.' });
  }

  res.json({ token: issueToken(user), user: toPublicUser(user) });
});

router.get('/me', authenticate, (req, res) => {
  res.json(toPublicUser(req.user));
});

router.post('/change-password', authenticate, async (req, res) => {
  const { currentPassword, newPassword } = req.body ?? {};
  if (!isValidPassword(newPassword)) {
    return res.status(400).json({ error: 'Parola nouă trebuie să aibă între 12 și 256 de caractere.' });
  }
  if (typeof currentPassword !== 'string' || !(await verifyPassword(currentPassword, req.user.passwordHash))) {
    return res.status(401).json({ error: 'Parola actuală este incorectă.' });
  }
  if (currentPassword === newPassword) {
    return res.status(400).json({ error: 'Alege o parolă diferită de cea actuală.' });
  }

  const user = await prisma.user.update({
    where: { id: req.user.id },
    data: { passwordHash: await hashPassword(newPassword), mustChangePassword: false },
    select: publicUserSelect,
  });
  res.json({ user });
});

router.get('/users', authenticate, requireAdmin, async (req, res) => {
  const users = await prisma.user.findMany({
    select: publicUserSelect,
    orderBy: [{ role: 'asc' }, { name: 'asc' }],
  });
  res.json(users);
});

router.post('/users/:id/reset-password', authenticate, requireAdmin, async (req, res) => {
  if (req.params.id === req.user.id) {
    return res.status(400).json({ error: 'Pentru contul propriu, folosește schimbarea parolei.' });
  }
  const temporaryPassword = randomBytes(18).toString('base64url');
  try {
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: {
        passwordHash: await hashPassword(temporaryPassword),
        mustChangePassword: true,
      },
      select: publicUserSelect,
    });
    res.json({ user, temporaryPassword });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Utilizatorul nu a fost găsit.' });
    }
    throw error;
  }
});

export default router;
