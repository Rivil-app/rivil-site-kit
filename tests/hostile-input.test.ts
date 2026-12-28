import { describe, expect, it } from 'vitest'

import { htmlToMarkdown, markdownPathOf, pageToMarkdown } from '../src/ai.js'
import { htmlTokens } from '../src/html.js'
import { imageAt } from '../src/images.js'
import { redirectKey } from '../src/seo.js'
import { trimSlashes } from '../src/text.js'
import { consentParts, isEmail, textToHtml } from '../src/web.js'

/** Each input took seconds with the regular expressions that were here before. */
const quick = (fn: () => unknown) => {
  const start = performance.now()
  fn()
  expect(performance.now() - start).toBeLessThan(1000)
}

const N = 100_000

describe('hostile input stays linear', () => {
  it('slashes', () => {
    quick(() => redirectKey(`${'/'.repeat(N)}a`))
    quick(() => markdownPathOf(`${'/'.repeat(N)}a`))
    quick(() => trimSlashes(`a${'/'.repeat(N)}a`))
  })

  it('unclosed tags and comments', () => {
    for (const part of ['<a', '<!--', '<a "', "<a '>", '<title', '<html ']) {
      quick(() => htmlToMarkdown(part.repeat(N / 5)))
      quick(() => pageToMarkdown(`<main>${part.repeat(N / 5)}</main>`, { url: 'https://x.ro/' }))
    }
  })

  it('forms', () => {
    quick(() => isEmail(`a@${'.'.repeat(N)}@`))
    quick(() => consentParts('['.repeat(N)))
    quick(() => consentParts('[a](http://'.repeat(N / 10)))
    quick(() => textToHtml(`-${' '.repeat(N)}\u2028x`))
  })
})

describe('same results as before', () => {
  it('tags, quotes and comments', () => {
    const html = '<p title="a>b">x <!-- y --> z</p><a href=\'/c\' < d>'
    expect([...htmlTokens(html)].map((t) => [t.type, t.raw])).toEqual([
      ['tag', '<p title="a>b">'],
      ['text', 'x '],
      ['comment', '<!-- y -->'],
      ['text', ' z'],
      ['tag', '</p>'],
      ['tag', "<a href='/c' < d>"],
    ])
    expect([...htmlTokens('a < b <!-- c')].map((t) => t.raw).join('|')).toBe('a |<| b |<|!-- c')
  })

  it('emails', () => {
    for (const ok of ['a@b.ro', ' a.b@c.d.ro ', 'a@b..c']) expect(isEmail(ok)).toBe(true)
    for (const bad of ['a@b', 'a@.ro', 'a@b.', 'a b@c.ro', 'a@@b.ro', '@b.ro']) expect(isEmail(bad)).toBe(false)
  })

  it('only the Unsplash host gets a width', () => {
    expect(imageAt('https://evil.ro/images.unsplash.com/a.jpg?w=1000', 600)).toBe('https://evil.ro/images.unsplash.com/a.jpg?w=1000')
    expect(imageAt('https://images.unsplash.com/photo-1?w=1000', 600)).toBe('https://images.unsplash.com/photo-1?w=600')
  })
})
