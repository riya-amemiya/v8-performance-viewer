export function cellStyle(ratio: number): string {
  const strength = Math.min(Math.abs(Math.log2(ratio)), 1) * 55;
  return `background:color-mix(in oklab, var(--${ratio < 1 ? 'better' : 'worse'}) ${strength.toFixed(0)}%, var(--neutral))`;
}
