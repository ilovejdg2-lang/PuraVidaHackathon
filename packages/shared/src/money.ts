/** Fixed-scale money helpers. Scale 7 matches Stellar USDC. No IEEE floats. */

export const MONEY_SCALE = 7;
const SCALE_FACTOR = 10n ** BigInt(MONEY_SCALE);

export type MoneyString = string;

export function parseMoney(value: string): bigint {
  const trimmed = value.trim();
  if (!/^\d+(\.\d+)?$/.test(trimmed)) {
    throw new Error("Monto inválido");
  }
  const [whole, fraction = ""] = trimmed.split(".");
  if (fraction.length > MONEY_SCALE) {
    throw new Error("Demasiados decimales");
  }
  const normalized = fraction.padEnd(MONEY_SCALE, "0");
  return BigInt(whole) * SCALE_FACTOR + BigInt(normalized || "0");
}

export function formatMoney(units: bigint): MoneyString {
  const negative = units < 0n;
  const absolute = negative ? -units : units;
  const whole = absolute / SCALE_FACTOR;
  const fraction = (absolute % SCALE_FACTOR).toString().padStart(MONEY_SCALE, "0");
  const trimmedFraction = fraction.replace(/0+$/, "");
  const body =
    trimmedFraction.length > 0
      ? `${whole.toString()}.${trimmedFraction}`
      : whole.toString();
  return negative ? `-${body}` : body;
}

export function assertPositiveMoney(value: string): MoneyString {
  const units = parseMoney(value);
  if (units <= 0n) throw new Error("La meta debe ser mayor que cero");
  return formatMoney(units);
}

export function addMoney(a: string, b: string): MoneyString {
  return formatMoney(parseMoney(a) + parseMoney(b));
}

export function subMoney(a: string, b: string): MoneyString {
  return formatMoney(parseMoney(a) - parseMoney(b));
}

export function maxMoney(a: string, b: string): MoneyString {
  return parseMoney(a) >= parseMoney(b) ? formatMoney(parseMoney(a)) : formatMoney(parseMoney(b));
}

export function minMoney(a: string, b: string): MoneyString {
  return parseMoney(a) <= parseMoney(b) ? formatMoney(parseMoney(a)) : formatMoney(parseMoney(b));
}

export function moneyCmp(a: string, b: string): number {
  const left = parseMoney(a);
  const right = parseMoney(b);
  if (left === right) return 0;
  return left > right ? 1 : -1;
}

/** Percentage in basis points (10000 = 100.00%). Caps visual progress at 100%. */
export function progressBasisPoints(raised: string, goal: string): number {
  const goalUnits = parseMoney(goal);
  if (goalUnits <= 0n) return 0;
  const raisedUnits = parseMoney(raised);
  if (raisedUnits <= 0n) return 0;
  const bps = (raisedUnits * 10000n) / goalUnits;
  return bps > 10000n ? 10000 : Number(bps);
}

export function progressPercentLabel(raised: string, goal: string): string {
  const bps = progressBasisPoints(raised, goal);
  const whole = Math.floor(bps / 100);
  const fraction = bps % 100;
  return fraction === 0 ? `${whole}%` : `${whole}.${fraction.toString().padStart(2, "0")}%`;
}

export function remainingToGoal(raised: string, goal: string): MoneyString {
  const diff = parseMoney(goal) - parseMoney(raised);
  return formatMoney(diff > 0n ? diff : 0n);
}
