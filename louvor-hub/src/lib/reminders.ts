export const REMINDER_OPTIONS = [
  { minutes: 60, label: '1 hora' },
  { minutes: 3 * 60, label: '3 horas' },
  { minutes: 12 * 60, label: '12 horas' },
  { minutes: 24 * 60, label: '1 dia' },
  { minutes: 2 * 24 * 60, label: '2 dias' },
];

export const reminderLabel = (min: number) => REMINDER_OPTIONS.find((o) => o.minutes === min)?.label ?? `${Math.round(min / 60)} h`;
