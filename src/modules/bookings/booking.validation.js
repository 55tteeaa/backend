export function isValidIsoDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

export function getTodayInRomania(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Bucharest',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const part = (type) => parts.find((item) => item.type === type).value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export function getCurrentHourInRomania(now = new Date()) {
  const hour = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Bucharest',
    hour: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now).find((item) => item.type === 'hour').value;
  return Number(hour);
}

export function validateBookingRequest(
  { date, startHour, endHour, purpose, maxHours },
  today,
  currentHour = getCurrentHourInRomania()
) {
  if (!isValidIsoDate(date) || date < today) return 'Alege o dată validă care nu este în trecut.';
  if (date === today && startHour <= currentHour) {
    return 'Alege un interval care începe după ora curentă.';
  }
  const day = new Date(`${date}T12:00:00.000Z`).getUTCDay();
  if (day === 0 || day === 6) return 'Rezervările sunt disponibile doar de luni până vineri.';
  if (
    !Number.isInteger(startHour) ||
    !Number.isInteger(endHour) ||
    startHour < 8 ||
    endHour > 17 ||
    endHour <= startHour
  ) {
    return 'Alege un interval valid între orele 08:00 și 17:00.';
  }
  if (endHour - startHour > 4) return 'Durata maximă a unei rezervări este de 4 ore.';
  if (!Number.isInteger(maxHours) || maxHours < 1 || endHour - startHour > maxHours) {
    return `Durata maximă pentru această resursă este de ${maxHours} ore.`;
  }
  if (typeof purpose !== 'string' || !purpose.trim() || purpose.trim().length > 500) {
    return 'Scopul rezervării trebuie să conțină între 1 și 500 de caractere.';
  }
  return null;
}
