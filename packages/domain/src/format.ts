/** Отображение рейтинга: целое, округление half-up. */
export function formatRating(rating: number): string {
  return String(Math.round(rating));
}

/** Отображение дельты: со знаком, 1 знак после запятой (2 — если дробь мельче). */
export function formatDelta(delta: number, digits = 1): string {
  const rounded = Number(delta.toFixed(digits));
  const sign = rounded > 0 ? "+" : rounded < 0 ? "−" : "";
  return `${sign}${Math.abs(rounded).toFixed(digits)}`;
}

/** Дата тренировки в виде «2 декабря 2026». */
export function formatDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

/** Короткая дата «02.12». */
export function formatShortDate(isoDate: string): string {
  const [, month, day] = isoDate.split("-");
  return `${day}.${month}`;
}