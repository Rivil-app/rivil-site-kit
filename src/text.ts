/** Slash trimming without regular expressions: `/\/+$/` is quadratic on a long run of slashes. Browser-safe. */

export function trimEndSlashes(s: string): string {
  let end = s.length
  while (end > 0 && s[end - 1] === '/') end--
  return s.slice(0, end)
}

export function trimSlashes(s: string): string {
  const t = trimEndSlashes(s)
  let start = 0
  while (t[start] === '/') start++
  return t.slice(start)
}
