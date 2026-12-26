// Форматирование чисел и дат (ru-RU).

const fmtTotal = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  maximumFractionDigits: 0,
});

// Цены в таблице — всегда с двумя знаками, чтобы колонки стояли ровно (tabular-nums).
const fmtLine = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const fmtQty = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });

const fmtDate = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const fmtEventDate = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
});

/** Итоговая сумма: 131 786 ₽ (без копеек). */
export function rub(kopecks: number): string {
  return fmtTotal.format(kopecks / 100);
}

/** Сумма в строке таблицы: 2 038,00 ₽. */
export function rubLine(kopecks: number | null): string {
  if (kopecks === null) return '—';
  return fmtLine.format(kopecks / 100);
}

export function qty(value: number): string {
  return fmtQty.format(value);
}

export function date(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return fmtDate.format(d);
}

export function eventDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return fmtEventDate.format(d);
}
