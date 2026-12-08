/** Formatação de datas e números em português do Brasil (sem depender do Intl do Hermes). */

const WEEKDAYS = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
const WEEKDAYS_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];
const MONTHS_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

const d = (v: string | Date) => (typeof v === 'string' ? new Date(v) : v);
const pad = (n: number) => String(n).padStart(2, '0');

/** "19:30" */
export const formatTime = (v: string | Date) => {
  const x = d(v);
  return `${pad(x.getHours())}:${pad(x.getMinutes())}`;
};

/** "19:30 – 21:30" */
export const formatTimeRange = (start: string, end: string) => `${formatTime(start)} – ${formatTime(end)}`;

/** "Sáb, 30 nov" */
export const formatShortDate = (v: string | Date) => {
  const x = d(v);
  return `${WEEKDAYS_SHORT[x.getDay()]}, ${x.getDate()} ${MONTHS_SHORT[x.getMonth()]}`;
};

/** "Sábado, 30 de novembro" */
export const formatLongDate = (v: string | Date) => {
  const x = d(v);
  return `${WEEKDAYS[x.getDay()]}, ${x.getDate()} de ${MONTHS[x.getMonth()]}`;
};

/** "Qua" */
export const formatWeekdayShort = (v: string | Date) => WEEKDAYS_SHORT[d(v).getDay()];
/** "04" */
export const formatDay = (v: string | Date) => pad(d(v).getDate());
/** "DEZ" */
export const formatMonthShort = (v: string | Date) => MONTHS_SHORT[d(v).getMonth()].toUpperCase();
/** "Dezembro de 2026" */
export const formatMonthYear = (v: string | Date) => {
  const x = d(v);
  const m = MONTHS[x.getMonth()];
  return `${m[0].toUpperCase()}${m.slice(1)} de ${x.getFullYear()}`;
};

const startOfDay = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate());

/** Dias de calendário entre hoje e a data. */
export const daysFromNow = (v: string | Date, now = new Date()) =>
  Math.round((startOfDay(d(v)).getTime() - startOfDay(now).getTime()) / 86_400_000);

/** "hoje", "amanhã", "em 2 dias", "há 3 dias" */
export const formatRelativeDay = (v: string | Date, now = new Date()) => {
  const n = daysFromNow(v, now);
  if (n === 0) return 'hoje';
  if (n === 1) return 'amanhã';
  if (n === -1) return 'ontem';
  return n > 1 ? `em ${n} dias` : `há ${-n} dias`;
};

/** Separador do chat: "Hoje", "Ontem", "Sáb, 30 nov" */
export const formatChatDay = (v: string | Date, now = new Date()) => {
  const n = daysFromNow(v, now);
  if (n === 0) return 'Hoje';
  if (n === -1) return 'Ontem';
  return formatShortDate(v);
};

/** "0:42" */
export const formatDuration = (sec: number) => {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${pad(s % 60)}`;
};

/** "Boa noite" / "Bom dia" / "Boa tarde" */
export const greeting = (now = new Date()) => {
  const h = now.getHours();
  if (h >= 5 && h < 12) return 'Bom dia';
  if (h >= 12 && h < 18) return 'Boa tarde';
  return 'Boa noite';
};

/** "1 música" / "6 músicas" */
export const plural = (n: number, singular: string, pluralForm = `${singular}s`) =>
  `${n} ${n === 1 ? singular : pluralForm}`;

/** "MS" a partir de "Marcos Silva" */
export const initials = (name: string) => {
  const parts = name
    .replace(/\./g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : (parts[0][1] ?? '');
  return `${first}${last}`.toUpperCase();
};

/** Remove acentos e caixa para buscas. */
export const normalizeSearch = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim();

/** "youtube.com/watch?v=…" para exibição. */
export const prettyUrl = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '');

/** "agora", "há 4 min", "há 2 h", "ontem", "há 3 dias", "Sáb, 30 nov" */
export const formatTimeAgo = (v: string | Date, now = Date.now()) => {
  const diff = Math.max(0, now - d(v).getTime()) / 1000;
  if (diff < 60) return 'agora';
  if (diff < 3600) return `há ${Math.floor(diff / 60)} min`;
  if (diff < 86_400) return `há ${Math.floor(diff / 3600)} h`;
  const days = daysFromNow(v, new Date(now));
  if (days === -1) return 'ontem';
  if (days >= -6) return `há ${-days} dias`;
  return formatShortDate(v);
};
