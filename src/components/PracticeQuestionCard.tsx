import { useState } from 'react'
import { Check, ChevronDown, ChevronUp } from 'lucide-react'
import type { CramQuestion } from '../types'
import { RichMath } from './RichMath'

interface PracticeQuestionCardProps {
  question: CramQuestion
  indexLabel: string
  selectedOption?: string
  draftText?: string
  isCompleted: boolean
  onSelectOption: (questionId: string, optionKey: string) => void
  onChangeDraft: (questionId: string, text: string) => void
  onToggleComplete: (questionId: string) => void
}

export function PracticeQuestionCard({
  question,
  indexLabel,
  selectedOption,
  draftText = '',
  isCompleted,
  onSelectOption,
  onChangeDraft,
  onToggleComplete,
}: PracticeQuestionCardProps) {
  const [showSolution, setShowSolution] = useState(false)

  const hasOptions = question.options.length > 0
  const officialKey = question.answerKeys.join('').trim().toUpperCase()
  const isAnswered = Boolean(selectedOption)
  const isRight =
    hasOptions &&
    Boolean(selectedOption) &&
    officialKey.length > 0 &&
    selectedOption!.toUpperCase() === officialKey

  const rawScore = String(question.score ?? '').trim()
  const formattedScore = rawScore ? (rawScore.endsWith('分') ? rawScore : `${rawScore} 分`) : ''
  const showCatSuffix =
    Boolean(question.category) && !indexLabel.includes(question.category!)

  return (
    <article className="question-block">
      <div className="question-block__meta">
        <span className="question-block__source">
          {question.isSyllabusNamed && (
            <strong className="question-block__syl-badge">【考纲原题】</strong>
          )}
          {indexLabel}
          {showCatSuffix ? ` · ${question.category}` : ''} {question.sourceLabel || question.paperTitle}
        </span>
        <span className="agate">
          {question.type} {formattedScore}
        </span>
      </div>

      <div className="question-block__stem">
        <RichMath text={question.stemMarkdown} />
      </div>

      {hasOptions ? (
        <div className="options-grid" role="group" aria-label={`${indexLabel}选项`}>
          {question.options.map((opt) => {
            const keyUpper = opt.key.trim().toUpperCase()
            const chosen = selectedOption?.toUpperCase() === keyUpper
            const correctKey = officialKey === keyUpper

            let stateClass = ''
            if (isAnswered) {
              if (correctKey) {
                stateClass = 'option-btn--correct'
              } else if (chosen) {
                stateClass = 'option-btn--wrong'
              }
            } else if (chosen) {
              stateClass = 'option-btn--selected'
            }

            return (
              <button
                key={opt.key}
                type="button"
                className={`option-btn ${stateClass}`.trim()}
                onClick={() => onSelectOption(question.id, keyUpper)}
              >
                <span className="option-btn__key">{keyUpper}.</span>
                <span className="option-btn__body">
                  <RichMath text={opt.text} inline />
                </span>
              </button>
            )
          })}
        </div>
      ) : (
        <div className="subjective-draft">
          <label
            className="subjective-draft__label"
            htmlFor={`draft-${question.id}`}
          >
            作答草稿区，可写下公式或结论后再对照解析
          </label>
          <textarea
            id={`draft-${question.id}`}
            className="subjective-draft__input"
            value={draftText}
            onChange={(e) => onChangeDraft(question.id, e.target.value)}
            placeholder="在此记录关键步骤、方程或最终答案"
          />
        </div>
      )}

      <div className="question-block__controls">
        {hasOptions && isAnswered && (
          <span
            className={`question-verdict ${isRight ? 'question-verdict--ok' : 'question-verdict--err'}`}
          >
            {isRight
              ? `作答正确，答案为 ${officialKey}`
              : `已选 ${selectedOption}，正确答案为 ${officialKey || '见下方解析'}`}
          </span>
        )}

        <button
          type="button"
          className="btn btn--subtle"
          onClick={() => setShowSolution((prev) => !prev)}
          aria-expanded={showSolution}
        >
          {showSolution ? (
            <>
              <ChevronUp size={16} aria-hidden="true" />
              <span>收起完整解析</span>
            </>
          ) : (
            <>
              <ChevronDown size={16} aria-hidden="true" />
              <span>展开完整推导解析</span>
            </>
          )}
        </button>

        {!hasOptions && (
          <button
            type="button"
            className={`btn ${isCompleted ? 'btn--checked' : 'btn--subtle'}`}
            onClick={() => onToggleComplete(question.id)}
          >
            <Check size={16} aria-hidden="true" />
            <span>{isCompleted ? '已标记练完' : '标记已练完'}</span>
          </button>
        )}
      </div>

      {showSolution && (
        <div className="question-block__answer">
          <RichMath text={question.answerMarkdown} />
        </div>
      )}
    </article>
  )
}
