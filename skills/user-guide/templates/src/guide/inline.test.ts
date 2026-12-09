import { describe, expect, it } from 'vitest'
import { parseInline, plainText } from './inline'

describe('guide inline markup', () => {
  it('splits UI labels, pin references and bold out of running text', () => {
    expect(parseInline('Click [[Edit]] ((4)) then **save**.')).toEqual([
      { t: 'text', v: 'Click ' },
      { t: 'ui', v: 'Edit' },
      { t: 'text', v: ' ' },
      { t: 'pin', n: 4 },
      { t: 'text', v: ' then ' },
      { t: 'strong', v: 'save' },
      { t: 'text', v: '.' },
    ])
  })

  it('reads as plain text with the markup gone and pins dropped', () => {
    expect(plainText('Click [[Edit]] ((4)) then **save**.')).toBe('Click Edit  then save.')
  })

  it('leaves an unclosed marker as literal text', () => {
    expect(parseInline('Open [[x and ((y')).toEqual([{ t: 'text', v: 'Open [[x and ((y' }])
  })

  it('returns no tokens for an empty string', () => {
    expect(parseInline('')).toEqual([])
  })
})
