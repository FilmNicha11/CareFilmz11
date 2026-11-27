const THAI_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

/**
 * Converts an ISO date string (YYYY-MM-DD) selected from a calendar picker
 * into Thai Buddhist Era 6-digit format: ววดดปป (e.g., 150847)
 */
export function isoDateToDDMMYY(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return '';
  const ceYear = Number(match[1]);
  const month = match[2];
  const day = match[3];
  if (ceYear < 1900 || ceYear > 2100) return '';
  const beYear = ceYear + 543;
  const yy = String(beYear).slice(-2);
  return `${day}${month}${yy}`;
}

/**
 * Formats an ISO date string (YYYY-MM-DD) into readable Thai Buddhist Era text.
 */
export function formatThaiDateLong(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return '';
  const ceYear = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const monthName = THAI_MONTHS[monthIdx] ?? '';
  return `${day} ${monthName} ${ceYear + 543}`;
}

/**
 * Formats stored DDMMYY (ววดดปป) or DDMMYYYY (ววดดปปปป) into human-readable DD/MM/YY
 */
export function formatDobDisplay(dob: string): string {
  const clean = dob.replace(/\D/g, '');
  if (clean.length === 6) {
    return `${clean.slice(0, 2)}/${clean.slice(2, 4)}/${clean.slice(4, 6)}`;
  }
  if (clean.length === 8) {
    return `${clean.slice(0, 2)}/${clean.slice(2, 4)}/${clean.slice(4, 8)}`;
  }
  return dob;
}

/**
 * Formats a Date object as YYYY-MM-DD HH:mm:ss in Asia/Bangkok timezone
 */
export function formatBangkokDateTime(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  return `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')}:${get('second')}`;
}
