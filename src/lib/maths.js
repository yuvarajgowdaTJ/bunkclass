// Epsilon-safe bunk maths using integer target percent (e.g. 75).
// safe = floor(A/t - T)        -> floor((100A - pT) / p)
// must = ceil((tT - A) / (1-t)) -> ceil((pT - 100A) / (100 - p))
// Integer arithmetic keeps exact boundaries exact: 15/20 at 75% -> 0 safe.
export function attendanceStats(attended, total, targetPercent = 75) {
  const A = Math.max(0, attended | 0)
  const T = Math.max(0, total | 0)
  const p = Math.min(95, Math.max(50, Math.round(targetPercent)))
  const percent = T === 0 ? 0 : (A / T) * 100
  const safeBunks = T === 0 ? 0 : Math.max(0, Math.floor((100 * A - p * T) / p))
  const mustAttend = T === 0 || 100 * A >= p * T ? 0 : Math.ceil((p * T - 100 * A) / (100 - p))
  const status = T === 0 ? 'none' : percent >= p ? 'safe' : percent >= p - 5 ? 'warning' : 'critical'
  return { attended: A, total: T, missed: T - A, percent, safeBunks, mustAttend, status, targetPercent: p }
}

export function verdict(stats) {
  if (stats.total === 0) return 'No classes counted yet — add your portal numbers to begin.'
  if (stats.status === 'safe') {
    return stats.safeBunks > 0
      ? `Safe. You can miss ${stats.safeBunks} more ${stats.safeBunks === 1 ? 'class' : 'classes'} and stay at or above ${stats.targetPercent}%.`
      : `Safe, but on the edge — one miss drops you below ${stats.targetPercent}%.`
  }
  return `Attend the next ${stats.mustAttend} ${stats.mustAttend === 1 ? 'class' : 'classes'} in a row to reach ${stats.targetPercent}%.`
}

export const fmtPct = (n) => `${n.toFixed(1).replace(/\.0$/, '')}%`
export const todayStr = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
