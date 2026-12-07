const pad = (n: number) => String(n).padStart(2, '0');

export const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => isoDate(new Date());
export const thisMonth = () => today().slice(0, 7);

/** chave de mês AAAA-MM (m = 0..11) */
export const monthKey = (y: number, m: number) => `${y}-${pad(m + 1)}`;

export function addMonths(k: string, n: number) {
  const [y, m] = k.split('-').map(Number);
  const t = y * 12 + (m - 1) + n;
  return monthKey(Math.floor(t / 12), t % 12);
}

export const daysIn = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
export { pad };
