import { useEffect, useMemo, useState } from 'react'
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

const CATEGORY_ORDER = [
  '考纲点名原题',
  '全部',
  '课件例题',
  '课堂练习题',
  '课后练习题',
  '教材课后习题',
  '个人错题记录',
  '模拟与真题',
] as const

const MISSING_PAPER_NOTICE: Record<string, string> = {
  'focus-m1-1':
    '原纸质教材第 11 章扫描页尚未录入，考纲点名思考题 11-4、5、6、8、10、11 与习题 11-4～20、26、28、33 可对照纸质书第 29 至 34 页复习；下方提供第 11 章课件例题、课堂练习与课后作业供配套演练。',
  'focus-m1-2':
    '第 12 章考纲点名例题 12-1、12-2、12-3 已完整收录于「考纲点名原题」页签；其余思考题 12-1～5、9、10 与习题 12-1～7、10～17、19、20 可对照纸质书第 58 至 62 页复习，或切换右侧页签刷配套课件例题与作业。',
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
  const allQuestions = useMemo(
    () =>
      (group?.questionIds ?? [])
        .map((qid) => dataset.questions[qid])
        .filter(Boolean),
    [group, dataset.questions],
  )

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {
      考纲点名原题: 0,
      全部: allQuestions.length,
    }
    for (const q of allQuestions) {
      if (q.isSyllabusNamed) {
        map['考纲点名原题'] += 1
      }
      const cat = q.category || '模拟与真题'
      map[cat] = (map[cat] ?? 0) + 1
    }
    return map
  }, [allQuestions])

  const defaultCat = (categoryCounts['考纲点名原题'] ?? 0) > 0 ? '考纲点名原题' : '课件例题'
  const [selectedCat, setSelectedCat] = useState<string>(defaultCat)
  const [showAll, setShowAll] = useState(false)

  const availableCategories = useMemo(
    () => CATEGORY_ORDER.filter((cat) => (categoryCounts[cat] ?? 0) > 0),
    [categoryCounts],
  )

  const questions = useMemo(() => {
    if (selectedCat === '全部') return allQuestions
    if (selectedCat === '考纲点名原题') {
      return allQuestions.filter((q) => Boolean(q.isSyllabusNamed))
    }
    return allQuestions.filter((q) => (q.category || '模拟与真题') === selectedCat)
  }, [allQuestions, selectedCat])

  const maxIdx = Math.max(0, questions.length - 1)
  const [activeIndex, setActiveIndex] = useState(() =>
    Math.min(Math.max(0, progress.focusIndexByGroup[focusId] ?? 0), maxIdx),
  )

  useEffect(() => {
    const nextGroupQs = (dataset.focusExercises[focusId]?.questionIds ?? [])
      .map((qid) => dataset.questions[qid])
      .filter(Boolean)
    const nextNamedCount = nextGroupQs.filter((q) => Boolean(q.isSyllabusNamed)).length
    const nextDefaultCat = nextNamedCount > 0 ? '考纲点名原题' : '课件例题'
    const nextLen =
      nextNamedCount > 0
        ? nextNamedCount
        : nextGroupQs.filter((q) => q.category === '课件例题').length || nextGroupQs.length
    setSelectedCat(nextDefaultCat)
    const nextIdx = Math.min(
      Math.max(0, progress.focusIndexByGroup[focusId] ?? 0),
      Math.max(0, nextLen - 1),
    )
    setActiveIndex(nextIdx)
    setShowAll(false)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [focusId, dataset.focusExercises, dataset.questions])

  useEffect(() => {
    if (activeIndex > maxIdx) {
      setActiveIndex(0)
    }
  }, [activeIndex, maxIdx])

  useEffect(() => {
    if (selectedCat === defaultCat) {
      onChangeQuestionIndex(focusId, activeIndex)
    }
  }, [focusId, activeIndex, selectedCat, defaultCat, onChangeQuestionIndex])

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

  const doneCount = questions.filter(
    (q) =>
      Boolean(progress.answeredOptions[q.id]) ||
      Boolean(progress.completedQuestions[q.id]),
  ).length

  const safeIdx = Math.min(activeIndex, Math.max(0, questions.length - 1))
  const visibleList = showAll
    ? questions.map((q, idx) => ({ q, idx }))
    : questions[safeIdx]
      ? [{ q: questions[safeIdx], idx: safeIdx }]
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
          当前分类已完成 {doneCount} / {questions.length} 题
        </span>
      </div>

      <header className="studio__header">
        {moduleInfo && (
          <p className="studio__module-line">{moduleInfo.moduleTitle}</p>
        )}
        <h1 className="studio__title">2026 考纲点名原题与配套题库</h1>
        <p className="studio__summary">{group.lineText}</p>
        {MISSING_PAPER_NOTICE[focusId] && (
          <p className="outline-toolbar__hint">{MISSING_PAPER_NOTICE[focusId]}</p>
        )}
      </header>

      <section className="card-tracker" aria-label="习题分类筛选与答题卡">
        <div className="focus-cat-tabs" role="tablist" aria-label="按题源分类筛选">
          {availableCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={selectedCat === cat}
              className={`filter-tab ${selectedCat === cat ? 'filter-tab--active' : ''}`}
              onClick={() => {
                setSelectedCat(cat)
                setActiveIndex(0)
                setShowAll(false)
              }}
            >
              {cat} {categoryCounts[cat]}
            </button>
          ))}
        </div>

        <div className="card-tracker__top">
          <h2 className="card-tracker__heading">
            {selectedCat}答题卡，共 {questions.length} 题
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
                <span>展开当前列表</span>
              </>
            )}
          </button>
        </div>

        <div className="card-grid">
          {questions.map((q, idx) => {
            const isActive = !showAll && idx === safeIdx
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
                indexLabel={`第 ${idx + 1} 题 · ${q.category || q.type}`}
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
              disabled={safeIdx === 0}
              onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
            >
              <ChevronLeft size={16} aria-hidden="true" />
              <span>上一题</span>
            </button>
            <span className="slide-stepper__pos agate">
              第 {safeIdx + 1} / {questions.length} 题
            </span>
            <button
              type="button"
              className="btn btn--primary"
              disabled={safeIdx >= questions.length - 1}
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
