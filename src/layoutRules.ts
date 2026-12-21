export function compactLayout(width: number, fontScale: number) {
  // Subtract page gutters and card padding before dividing the row into thirds.
  return (Math.min(width - 32, 520) - 48) / 3 < 86 * fontScale;
}
