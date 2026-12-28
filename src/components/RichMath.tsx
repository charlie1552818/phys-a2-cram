import { useMemo } from 'react'
import { renderDisplayFormula, renderRichMath } from '../utils/math'

interface RichMathProps {
  text: string
  className?: string
  inline?: boolean
}

export function RichMath({ text, className = '', inline = false }: RichMathProps) {
  const html = useMemo(() => {
    const rendered = renderRichMath(text)
    if (inline) {
      return rendered.replace(/^<p>([\s\S]*)<\/p>$/, '$1')
    }
    return rendered
  }, [text, inline])

  if (inline) {
    return (
      <span
        className={`rich-math ${className}`.trim()}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    )
  }

  return (
    <div
      className={`rich-math ${className}`.trim()}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

export function DisplayFormula({ tex }: { tex: string }) {
  const html = useMemo(() => renderDisplayFormula(tex), [tex])
  return <div className="formula-item" dangerouslySetInnerHTML={{ __html: html }} />
}
