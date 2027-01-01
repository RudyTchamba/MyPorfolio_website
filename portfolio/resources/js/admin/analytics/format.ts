const whole = new Intl.NumberFormat('en-GB');
const short = new Intl.NumberFormat('en-GB', { notation: 'compact', maximumFractionDigits: 1 });

export const num = (n: number) => whole.format(Math.round(n));
export const compact = (n: number) => (Math.abs(n) >= 10_000 ? short.format(n) : num(n));
export const ratio = (a: number, b: number) => (b ? a / b : 0);
export const percent = (share: number, digits = 0) => `${(share * 100).toFixed(digits)}%`;
export const duration = (seconds: number) => {
    const s = Math.round(seconds);
    return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`;
};
/** Relative change, or null when either side is unknown or there was nothing before. */
export const change = (now: number | null, before: number | null) => (now === null || !before ? null : (now - before) / before);
/** A count that may be unknown. */
export const orDash = (n: number | null, format: (n: number) => string = num) => (n === null ? '—' : format(n));
