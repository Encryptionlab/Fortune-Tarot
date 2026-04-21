const counters = new Map<string, number>();

export function incrementMetric(metric: string) {
  counters.set(metric, (counters.get(metric) ?? 0) + 1);
}

export function getMetricsSnapshot() {
  return Object.fromEntries(counters.entries());
}
