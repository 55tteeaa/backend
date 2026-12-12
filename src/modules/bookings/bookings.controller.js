import { prisma } from '../../config/db.js';
import {
  getTodayInRomania,
  getCurrentHourInRomania,
  isValidIsoDate,
  validateBookingRequest,
} from './booking.validation.js';

export const getResourceSlots = async (req, res) => {
  const { resourceId } = req.params;
  const { startDate, endDate } = req.query;
  if (
    !isValidIsoDate(startDate) ||
    !isValidIsoDate(endDate) ||
    startDate > endDate ||
    Date.parse(`${endDate}T00:00:00Z`) - Date.parse(`${startDate}T00:00:00Z`) >
      31 * 24 * 60 * 60 * 1000
  ) {
    return res.status(400).json({ error: 'Intervalul de date solicitat este invalid.' });
  }

  const bookings = await prisma.booking.findMany({
    where: {
      resourceId,
      date: { gte: startDate, lte: endDate },
      status: { in: ['APPROVED', 'PENDING'] },
    },
    select: {
      date: true,
      startHour: true,
      endHour: true,
      status: true,
    },
  });

  res.json(bookings);
};

export const createBooking = async (req, res) => {
  const { resourceId, date, startHour, endHour, purpose } = req.body ?? {};
  if (typeof resourceId !== 'string' || !resourceId) {
    return res.status(400).json({ error: 'Resursa selectată este invalidă.' });
  }
  const resource = await prisma.resource.findUnique({ where: { id: resourceId } });
  if (!resource) return res.status(404).json({ error: 'Resursă inexistentă.' });
  const validationError = validateBookingRequest(
    { date, startHour, endHour, purpose, maxHours: resource.maxHours },
    getTodayInRomania()
  );
  if (validationError) return res.status(400).json({ error: validationError });

  let booking;
  try {
    booking = await prisma.$transaction(
      async (transaction) => {
        const conflict = await transaction.booking.findFirst({
          where: {
            resourceId,
            date,
            status: { in: ['APPROVED', 'PENDING'] },
            AND: [{ startHour: { lt: endHour } }, { endHour: { gt: startHour } }],
          },
          select: { id: true },
        });
        if (conflict) {
          const error = new Error('Intervalul selectat este deja ocupat.');
          error.statusCode = 409;
          throw error;
        }

        return transaction.booking.create({
          data: {
            userId: req.user.id,
            resourceId,
            date,
            startHour,
            endHour,
            purpose: purpose.trim(),
            status: resource.requiresApproval ? 'PENDING' : 'APPROVED',
          },
          include: { resource: true },
        });
      },
      { isolationLevel: 'Serializable' }
    );
  } catch (error) {
    if (error.statusCode === 409 || error.code === 'P2034') {
      return res.status(409).json({
        error: error.statusCode === 409 ? error.message : 'Intervalul selectat tocmai a fost rezervat.',
      });
    }
    throw error;
  }

  res.status(201).json(booking);
};

export const getMyBookings = async (req, res) => {
  try {
    const bookings = await prisma.booking.findMany({
      where: { userId: req.user.id },
      include: { resource: true },
      orderBy: [{ date: 'asc' }, { startHour: 'asc' }],
    });
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ error: 'Eroare la încărcarea rezervărilor.' });
  }
};

export const deleteBooking = async (req, res) => {
  const booking = await prisma.booking.findUnique({ where: { id: req.params.id } });
  if (!booking) return res.status(404).json({ error: 'Rezervare inexistentă.' });
  if (booking.userId !== req.user.id && req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Nu aveți permisiunea.' });
  }
  if (!['PENDING', 'APPROVED'].includes(booking.status)) {
    return res.status(409).json({ error: 'Această rezervare nu mai poate fi anulată.' });
  }
  if (
    req.user.role !== 'ADMIN' &&
    (booking.date < getTodayInRomania() ||
      (booking.date === getTodayInRomania() &&
        booking.startHour <= getCurrentHourInRomania()))
  ) {
    return res.status(409).json({ error: 'Rezervările trecute nu pot fi anulate.' });
  }
  const result = await prisma.booking.updateMany({
    where: { id: req.params.id, status: { in: ['PENDING', 'APPROVED'] } },
    data: { status: 'CANCELLED' },
  });
  if (result.count === 0) {
    return res.status(409).json({ error: 'Rezervarea a fost deja anulată sau soluționată.' });
  }
  res.json({ cancelled: true });
};

export const getAdminRequests = async (req, res) => {
  try {
    const { status = 'PENDING' } = req.query;
    if (!['PENDING', 'HISTORY', 'APPROVED', 'REJECTED'].includes(status)) {
      return res.status(400).json({ error: 'Filtrul de status este invalid.' });
    }
    const where =
      status === 'HISTORY'
        ? { status: { in: ['APPROVED', 'REJECTED', 'CANCELLED'] } }
        : { status };

    const requests = await prisma.booking.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            department: true,
            role: true,
          },
        },
        resource: true,
      },
      orderBy: [{ date: 'asc' }, { startHour: 'asc' }],
    });

    const pendingAll = await prisma.booking.findMany({
      where: { status: 'PENDING' },
      include: { resource: true },
      orderBy: [{ date: 'asc' }, { startHour: 'asc' }],
    });

    const uniqueDepartments = new Set(pendingAll.map((b) => b.resource.department)).size;
    const today = getTodayInRomania();
    const currentHour = getCurrentHourInRomania();
    const nextBooking =
      pendingAll.find(
        (booking) =>
          booking.date > today || (booking.date === today && booking.startHour > currentHour)
      ) || null;

    res.json({
      requests,
      stats: {
        pendingCount: pendingAll.length,
        uniqueResourcesCount: new Set(pendingAll.map((b) => b.resourceId)).size,
        departmentsCount: uniqueDepartments,
        nextBooking,
      },
    });
  } catch (err) {
    res.status(500).json({ error: 'Eroare la încărcarea cererilor.' });
  }
};

export const updateBookingStatus = async (req, res) => {
  const status = req.body?.status;
  if (!['APPROVED', 'REJECTED'].includes(status)) {
    return res.status(400).json({ error: 'Status invalid.' });
  }

  const existing = await prisma.booking.findUnique({
    where: { id: req.params.id },
    select: { id: true, status: true },
  });
  if (!existing) return res.status(404).json({ error: 'Rezervarea nu a fost găsită.' });
  if (existing.status !== 'PENDING') {
    return res.status(409).json({ error: 'Doar cererile în așteptare pot fi soluționate.' });
  }

  const updatedCount = await prisma.booking.updateMany({
    where: { id: req.params.id, status: 'PENDING' },
    data: { status },
  });
  if (updatedCount.count === 0) {
    return res.status(409).json({ error: 'Cererea a fost deja soluționată.' });
  }

  const updated = await prisma.booking.findUnique({
    where: { id: req.params.id },
    include: {
      user: { select: { id: true, name: true, email: true, department: true, role: true } },
      resource: true,
    },
  });

  res.json(updated);
};
