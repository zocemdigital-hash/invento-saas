export function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function randomFloat(min: number, max: number, decimals = 2): number {
  const value = Math.random() * (max - min) + min;
  return Math.round(value * 10 ** decimals) / 10 ** decimals;
}

export function pickRandom<T>(items: readonly T[]): T {
  return items[randomInt(0, items.length - 1)]!;
}

export function pickRandomMany<T>(items: T[], count: number): T[] {
  const copy = [...items];
  const result: T[] = [];
  for (let i = 0; i < count && copy.length > 0; i++) {
    const index = randomInt(0, copy.length - 1);
    result.push(copy.splice(index, 1)[0]!);
  }
  return result;
}

export function randomDateWithinDays(daysBack: number, from = new Date()): Date {
  const date = new Date(from);
  date.setDate(date.getDate() - randomInt(0, daysBack));
  date.setHours(randomInt(7, 20), randomInt(0, 59), randomInt(0, 59), 0);
  return date;
}

export function formatDocNumber(prefix: string, index: number, date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${prefix}-${y}${m}${d}-${String(index).padStart(4, "0")}`;
}

export function generateSku(categoryCode: string, index: number): string {
  return `${categoryCode}-${String(index).padStart(5, "0")}`;
}

export function generateBarcode(index: number): string {
  const base = `385${String(index).padStart(9, "0")}`;
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const n = Number(base[i]);
    sum += i % 2 === 0 ? n : n * 3;
  }
  const check = (10 - (sum % 10)) % 10;
  return base + String(check);
}

export function lineTotal(qty: number, price: number, discount = 0): number {
  return Math.round((qty * price - discount) * 100) / 100;
}

export const DEMO_EMPLOYEES = [
  "Ana Horvat",
  "Marko Babić",
  "Ivana Kovač",
  "Petar Marić",
  "Sandra Jurić",
  "Luca Rossi",
  "Maja Novak",
  "Davor Šimić",
];
