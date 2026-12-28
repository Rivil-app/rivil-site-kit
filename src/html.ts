/**
 * Splits HTML into comments, tags and text in one pass. A regular expression for the same job is quadratic
 * on unclosed tags or comments (`<a<a<a…`, `<!--<!--…`). Pure and browser-safe.
 */

export type HtmlToken =
  | { type: 'comment'; raw: string }
  | { type: 'tag'; raw: string; name: string; close: boolean; attrs: string }
  | { type: 'text'; raw: string }

const LETTER = /[a-zA-Z]/
const NAME = /[\w-]/

export function* htmlTokens(html: string): Generator<HtmlToken> {
  const n = html.length
  // positions outside quotes from which no closing `>` can be reached, so they are walked only once
  const dead = new Uint8Array(n)
  let commentsClose = true

  const tagAt = (i: number): HtmlToken | null => {
    const close = html[i + 1] === '/'
    const start = i + (close ? 2 : 1)
    if (!LETTER.test(html[start] ?? '')) return null
    let j = start + 1
    while (j < n && NAME.test(html[j]!)) j++
    const nameEnd = j
    const walked: number[] = []
    while (j < n && !dead[j]) {
      const c = html[j]
      if (c === '>') return { type: 'tag', raw: html.slice(i, j + 1), name: html.slice(start, nameEnd), close, attrs: html.slice(nameEnd, j) }
      walked.push(j)
      if (c === '"' || c === "'") {
        const k = html.indexOf(c, j + 1)
        if (k < 0) break
        j = k + 1
      } else j++
    }
    for (const p of walked) dead[p] = 1
    return null
  }

  let i = 0
  while (i < n) {
    if (html[i] !== '<') {
      let j = html.indexOf('<', i)
      if (j < 0) j = n
      yield { type: 'text', raw: html.slice(i, j) }
      i = j
      continue
    }
    let token: HtmlToken | null = null
    if (commentsClose && html.startsWith('<!--', i)) {
      const end = html.indexOf('-->', i + 4)
      if (end < 0) commentsClose = false
      else token = { type: 'comment', raw: html.slice(i, end + 3) }
    }
    token ??= tagAt(i) ?? { type: 'text', raw: '<' }
    yield token
    i += token.raw.length
  }
}
