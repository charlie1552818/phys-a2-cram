import { useEffect, useState } from 'react'
import { ArrowLeft, ChevronLeft, ChevronRight, Layers, LayoutGrid } from 'lucide-react'
import type { CramDataset, ProgressState } from '../types'
import { PracticeQuestionCard } from './PracticeQuestionCard'
import { PhysLabStudio } from './physLab/PhysLabStudio'
import { inferAtlasKindFromText } from './formulaAtlas/formulaQuantityData'

interface FocusExerciseViewProps {
  dataset: CramDataset
  focusId: string
  progress: ProgressState
  onBackHome: () => void
  onChangeQuestionIndex: (focusId: string, index: number) => void
  onSelectOption: (questionId: string, optionKey: string) => void
  onChangeDraft: (questionId: string, text: string) => void
  onToggleQuestionComplete: (questionId: string) => void
}

export function FocusExerciseView({
  dataset,
  focusId,
  progress,
  onBackHome,
  onChangeQuestionIndex,
  onSelectOption,
  onChangeDraft,
  onToggleQuestionComplete,
}: FocusExerciseViewProps) {
  const group = dataset.focusExercises[focusId]
  const maxIdx = Math.max(0, (group?.questionIds.length ?? 1) - 1)
  const [activeIndex, setActiveIndex] = useState(() =>
    Math.min(Math.max(0, progress.focusIndexByGroup[focusId] ?? 0), maxIdx),
  )
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    const nextIdx = Math.min(
      Math.max(0, progress.focusIndexByGroup[focusId] ?? 0),
      Math.max(0, (dataset.focusExercises[focusId]?.questionIds.length ?? 1) - 1),
    )
    setActiveIndex(nextIdx)
    setShowAll(false)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [focusId])

  useEffect(() => {
    onChangeQuestionIndex(focusId, activeIndex)
  }, [focusId, activeIndex, onChangeQuestionIndex])

  if (!group) {
    return (
      <main className="container state-panel">
        <h2>未找到对应的重点习题组</h2>
        <button
          type="button"
          className="btn btn--primary"
          onClick={onBackHome}
        >
          返回提纲原文
        </button>
      </main>
    )
  }

  const moduleInfo = dataset.modules.find((m) => m.moduleNum === group.moduleNum)
  const questions = group.questionIds
    .map((qid) => dataset.questions[qid])
    .filter(Boolean)

  const doneCount = questions.filter(
    (q) =>
      Boolean(progress.answeredOptions[q.id]) ||
      Boolean(progress.completedQuestions[q.id]),
  ).length

  const visibleList = showAll
    ? questions.map((q, idx) => ({ q, idx }))
    : questions[activeIndex]
      ? [{ q: questions[activeIndex], idx: activeIndex }]
      : []

  return (
    <main className="container studio">
      <div className="studio__crumb">
        <button
          type="button"
          className="btn btn--secondary"
          onClick={onBackHome}
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>返回提纲原文</span>
        </button>
        <span className="agate">
          已完成 {doneCount} / {questions.length} 题
        </span>
      </div>

      <header className="studio__header">
        {moduleInfo && (
          <p className="studio__module-line">{moduleInfo.moduleTitle}</p>
        )}
        <h1 className="studio__title">官方提纲指定重点习题</h1>
        <p className="studio__summary">{group.lineText}</p>
      </header>

      <section className="card-tracker" aria-label="重点习题答题卡">
        <div className="card-tracker__top">
          <h2 className="card-tracker__heading">
            习题答题卡，共 {questions.length} 题
          </h2>
          <button
            type="button"
            className="btn btn--subtle"
            onClick={() => setShowAll((v) => !v)}
          >
            {showAll ? (
              <>
                <LayoutGrid size={16} aria-hidden="true" />
                <span>切回逐题模式</span>
              </>
            ) : (
              <>
                <Layers size={16} aria-hidden="true" />
                <span>展开全部题目</span>
              </>
            )}
          </button>
        </div>

        <div className="card-grid">
          {questions.map((q, idx) => {
            const isActive = !showAll && idx === activeIndex
            const isDone =
              Boolean(progress.answeredOptions[q.id]) ||
              Boolean(progress.completedQuestions[q.id])
            return (
              <button
                key={q.id}
                type="button"
                className={[
                  'card-tile',
                  isActive ? 'card-tile--active' : '',
                  isDone ? 'card-tile--checked' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => {
                  setActiveIndex(idx)
                  setShowAll(false)
                }}
              >
                <span className="card-tile__num">{idx + 1}</span>
                <span className="card-tile__tag">
                  {q.type.slice(0, 2)}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      <div className="slide-stage">
        <div className="practice-list">
          {visibleList.map(({ q, idx }) => (
            <div key={q.id} className="focus-question-wrap">
              <PhysLabStudio
                kind={inferAtlasKindFromText(q.chapterId, q.stemMarkdown)}
                showFormulaHeader
                compact
                bypassPredictionGate
              />
              <PracticeQuestionCard
                question={q}
                indexLabel={`第 ${idx + 1} 题`}
                selectedOption={progress.answeredOptions[q.id]}
                draftText={progress.subjectiveDrafts[q.id]}
                isCompleted={Boolean(progress.completedQuestions[q.id])}
                onSelectOption={onSelectOption}
                onChangeDraft={onChangeDraft}
                onToggleComplete={onToggleQuestionComplete}
              />
            </div>
          ))}
        </div>

        {!showAll && questions.length > 1 && (
          <div className="slide-stepper">
            <button
              type="button"
              className="btn btn--secondary"
              disabled={activeIndex === 0}
              onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
            >
              <ChevronLeft size={16} aria-hidden="true" />
              <span>上一题</span>
            </button>
            <span className="slide-stepper__pos agate">
              第 {activeIndex + 1} / {questions.length} 题
            </span>
            <button
              type="button"
              className="btn btn--primary"
              disabled={activeIndex >= questions.length - 1}
              onClick={() =>
                setActiveIndex((i) => Math.min(questions.length - 1, i + 1))
              }
            >
              <span>下一题</span>
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </main>
  )
}
