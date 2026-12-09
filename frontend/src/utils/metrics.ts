export function isAvailableMetric(value: unknown): value is number {
  return typeof value === "number" && value >= 0 && value <= 1;
}
