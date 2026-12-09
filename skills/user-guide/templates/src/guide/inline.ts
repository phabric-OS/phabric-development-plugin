/* The guide's inline markup — see `types.ts` for what each marker means. */

export type InlineToken =
  | { t: 'text'; v: string }
  | { t: 'ui'; v: string }
  | { t: 'pin'; n: number }
  | { t: 'strong'; v: string }

const MARKUP = /\[\[([^\]]+)\]\]|\(\((\d+)\)\)|\*\*([^*]+)\*\*/g

export function parseInline(text: string): InlineToken[] {
  const out: InlineToken[] = []
  let last = 0
  for (const m of text.matchAll(MARKUP)) {
    const at = m.index ?? 0
    if (at > last) out.push({ t: 'text', v: text.slice(last, at) })
    if (m[1] !== undefined) out.push({ t: 'ui', v: m[1] })
    else if (m[2] !== undefined) out.push({ t: 'pin', n: Number(m[2]) })
    else out.push({ t: 'strong', v: m[3] })
    last = at + m[0].length
  }
  if (last < text.length) out.push({ t: 'text', v: text.slice(last) })
  return out
}

/** The text a reader sees, minus pin badges — what search indexes. */
export function plainText(text: string): string {
  return parseInline(text)
    .map(tok => (tok.t === 'pin' ? '' : tok.v))
    .join('')
}
