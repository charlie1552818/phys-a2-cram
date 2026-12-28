import katex from 'katex'

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function resolveAssetUrl(src: string): string {
  const cleaned = src.trim().replace(/^\.?\//, '')
  const base = import.meta.env.BASE_URL || '/'
  if (/^https?:\/\//i.test(cleaned)) {
    return cleaned
  }
  return `${base}${cleaned}`
}

export function renderDisplayFormula(tex: string): string {
  const stripped = tex.trim().replace(/^\$\$|\$\$$/g, '').replace(/^\$|\$$/g, '').trim()
  try {
    return katex.renderToString(stripped, {
      displayMode: true,
      throwOnError: false,
      strict: false,
      trust: false,
    })
  } catch {
    return `<code>${escapeHtml(stripped)}</code>`
  }
}

export function renderRichMath(markdown: string): string {
  if (!markdown) return ''

  const tokens: string[] = []
  const stash = (html: string): string => {
    const idx = tokens.length
    tokens.push(html)
    return `\u0000TOK${idx}\u0000`
  }

  let text = markdown.replace(/\r\n/g, '\n')

  // 1. Stash markdown images before escaping
  text = text.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_m, alt: string, url: string) => {
    const safeAlt = escapeHtml(alt || '物理题图')
    const safeUrl = escapeHtml(resolveAssetUrl(url))
    return stash(`<img src="${safeUrl}" alt="${safeAlt}" loading="lazy" />`)
  })

  // 2. Stash display math $$...$$ and \[...\]
  text = text.replace(/\$\$([\s\S]+?)\$\$/g, (_m, expr: string) => {
    try {
      return stash(
        katex.renderToString(expr.trim(), {
          displayMode: true,
          throwOnError: false,
          strict: false,
        }),
      )
    } catch {
      return stash(`<code>${escapeHtml(expr.trim())}</code>`)
    }
  })

  text = text.replace(/\\\[([\s\S]+?)\\\]/g, (_m, expr: string) => {
    try {
      return stash(
        katex.renderToString(expr.trim(), {
          displayMode: true,
          throwOnError: false,
          strict: false,
        }),
      )
    } catch {
      return stash(`<code>${escapeHtml(expr.trim())}</code>`)
    }
  })

  // 3. Stash inline math \(...\) and $...$
  text = text.replace(/\\\((.+?)\\\)/g, (_m, expr: string) => {
    try {
      return stash(
        katex.renderToString(expr.trim(), {
          displayMode: false,
          throwOnError: false,
          strict: false,
        }),
      )
    } catch {
      return stash(`<code>${escapeHtml(expr.trim())}</code>`)
    }
  })

  text = text.replace(/(?<!\\)\$(?!\$)([^\n$]+?)(?<!\\)\$/g, (_m, expr: string) => {
    try {
      return stash(
        katex.renderToString(expr.trim(), {
          displayMode: false,
          throwOnError: false,
          strict: false,
        }),
      )
    } catch {
      return stash(`<code>${escapeHtml(expr.trim())}</code>`)
    }
  })

  // 4. Stash inline code `...`
  text = text.replace(/`([^`\n]+)`/g, (_m, code: string) => {
    return stash(`<code>${escapeHtml(code)}</code>`)
  })

  // 5. Escape raw HTML in remaining prose
  text = escapeHtml(text)

  // 6. Bold formatting
  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')

  // 7. Split into paragraphs / bullet lists
  const blocks = text.split(/\n{2,}/).filter((b) => b.trim().length > 0)
  const htmlBlocks = blocks.map((block) => {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean)
    const isList = lines.length > 1 && lines.every((l) => /^[-*•]\s+/.test(l))
    if (isList) {
      const items = lines
        .map((l) => `<li>${l.replace(/^[-*•]\s+/, '')}</li>`)
        .join('')
      return `<ul>${items}</ul>`
    }
    return `<p>${lines.join('<br />')}</p>`
  })

  let out = htmlBlocks.join('')
  // 8. Restore stashed HTML tokens
  out = out.replace(/\u0000TOK(\d+)\u0000/g, (_m, num: string) => tokens[Number(num)] ?? '')
  return out
}
