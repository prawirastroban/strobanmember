/** Six calendar months ending in the current month; missing months remain zero. */
export function homeSpkHistory(rows: { created_at: string }[], now = new Date()) {
  const months = Array.from({ length: 6 }, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    return { key: `${date.getFullYear()}-${date.getMonth()}`, month: date.toLocaleDateString("id-ID", { month: "short" }), count: 0 };
  });
  for (const row of rows) {
    const date = new Date(row.created_at);
    const month = months.find((m) => m.key === `${date.getFullYear()}-${date.getMonth()}`);
    if (month) month.count += 1;
  }
  return months;
}
