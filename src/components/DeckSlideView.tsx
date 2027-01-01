import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Layers,
  LayoutGrid,
  Maximize2,
  X,
} from 'lucide-react'
import type { CramDataset, CramDeckSlide, ProgressState } from '../types'
import { slideCheckKey } from '../utils/storage'
import { DisplayFormula, RichMath } from './RichMath'
import { PracticeQuestionCard } from './PracticeQuestionCard'
import { PhysLabStudio } from './physLab/PhysLabStudio'
import { resolveSlideAtlasKind } from './formulaAtlas/formulaQuantityData'

interface DeckSlideViewProps {
  dataset: CramDataset
  deckId: string
  progress: ProgressState
  onBackHome: () => void
  onOpenTopic: (topicId: string) => void
  onChangeSlideIndex: (key: string, index: number) => void
  onToggleSlideChecked: (topicId: string, slideId: string) => void
  onSelectOption: (questionId: string, optionKey: string) => void
  onChangeDraft: (questionId: string, text: string) => void
  onToggleQuestionComplete: (questionId: string) => void
}

export function DeckSlideView({
  dataset,
  deckId,
  progress,
  onBackHome,
  onOpenTopic,
  onChangeSlideIndex,
  onToggleSlideChecked,
  onSelectOption,
  onChangeDraft,
  onToggleQuestionComplete,
}: DeckSlideViewProps) {
  const deck = (dataset.decks ?? []).find((d) => d.deckId === deckId)
  const storageKey = `deck:${deckId}`
  const maxIdx = Math.max(0, (deck?.slides.length ?? 1) - 1)
  const [activeIndex, setActiveIndex] = useState(() =>
    Math.min(Math.max(0, progress.slideIndexByTopic[storageKey] ?? 0), maxIdx),
  )
  const [streamAll, setStreamAll] = useState(false)
  const [lightboxSlide, setLightboxSlide] = useState<CramDeckSlide | null>(null)

  useEffect(() => {
    const nextIdx = Math.min(
      Math.max(0, progress.slideIndexByTopic[storageKey] ?? 0),
      Math.max(0, ((dataset.decks ?? []).find((d) => d.deckId === deckId)?.slides.length ?? 1) - 1),
    )
    setActiveIndex(nextIdx)
    setStreamAll(false)
    setLightboxSlide(null)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [deckId])

  useEffect(() => {
    onChangeSlideIndex(storageKey, activeIndex)
  }, [storageKey, activeIndex, onChangeSlideIndex])

  useEffect(() => {
    if (!deck) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (lightboxSlide && e.key === 'Escape') {
        setLightboxSlide(null)
        return
      }
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'TEXTAREA' || tag === 'INPUT') return
      if (streamAll) return
      if (e.key === 'ArrowLeft') setActiveIndex((i) => Math.max(0, i - 1))
      else if (e.key === 'ArrowRight') setActiveIndex((i) => Math.min(deck.slides.length - 1, i + 1))
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [deck, streamAll, lightboxSlide])

  if (!deck) {
    return (
      <main className="container state-panel">
        <h2>未找到对应的课件 PPT</h2>
        <button type="button" className="btn btn--primary" onClick={onBackHome}>
          返回提纲原文
        </button>
      </main>
    )
  }

  const baseUrl = import.meta.env.BASE_URL || '/'
  const resolveSlideSrc = (imgUrl: string) => `${baseUrl}${imgUrl.replace(/^\.?\//, '')}`
  const checkedCount = deck.slides.filter(
    (s) => progress.checkedSlides[slideCheckKey(s.topicId, s.slideId)],
  ).length

  const safeIdx = Math.min(activeIndex, Math.max(0, deck.slides.length - 1))
  const visibleSlides = streamAll
    ? deck.slides.map((slide, idx) => ({ slide, idx }))
    : deck.slides[safeIdx]
      ? [{ slide: deck.slides[safeIdx], idx: safeIdx }]
      : []

  return (
    <main className="container studio">
      <div className="studio__crumb">
        <button type="button" className="btn btn--secondary" onClick={onBackHome}>
          <ArrowLeft size={16} aria-hidden="true" />
          <span>返回提纲与课件目录</span>
        </button>
        <span className="agate">
          整份课件已打卡 {checkedCount} / {deck.pageCount} 页
        </span>
      </div>

      <header className="studio__header">
        <p className="studio__module-line">
          {deck.isRainClassroom ? '雨课堂补充课件' : '课程教学主课件'}，共 {deck.pageCount} 页完整呈现
        </p>
        <h1 className="studio__title">{deck.origName}</h1>
      </header>

      <section className="card-tracker" aria-label="课件整份打地卡">
        <div className="card-tracker__top">
          <h2 className="card-tracker__heading">
            逐页打地卡，共 {deck.pageCount} 页
          </h2>
          <button
            type="button"
            className="btn btn--subtle"
            onClick={() => setStreamAll((v) => !v)}
          >
            {streamAll ? (
              <>
                <LayoutGrid size={16} aria-hidden="true" />
                <span>切回单页精读</span>
              </>
            ) : (
              <>
                <Layers size={16} aria-hidden="true" />
                <span>展开整份课件</span>
              </>
            )}
          </button>
        </div>

        <div className="card-grid">
          {deck.slides.map((s, idx) => {
            const isActive = !streamAll && idx === safeIdx
            const isChecked = Boolean(progress.checkedSlides[slideCheckKey(s.topicId, s.slideId)])
            return (
              <button
                key={s.slideId}
                type="button"
                className={[
                  'card-tile',
                  isActive ? 'card-tile--active' : '',
                  isChecked ? 'card-tile--checked' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => {
                  setActiveIndex(idx)
                  setStreamAll(false)
                }}
              >
                <span className="card-tile__num">{s.slideNum}</span>
                <span className="card-tile__tag">P{s.slideNum}</span>
              </button>
            )
          })}
        </div>
      </section>

      <div className="slide-stage">
        {visibleSlides.map(({ slide, idx }) => {
          const isChecked = Boolean(
            progress.checkedSlides[slideCheckKey(slide.topicId, slide.slideId)],
          )
          const linkedQs = slide.questionIds
            .map((qid) => dataset.questions[qid])
            .filter(Boolean)
          const atlasKind = resolveSlideAtlasKind(
            slide.topicId,
            `${slide.slideTitle} ${slide.outlineLink} ${slide.keyFormulas.join(' ')}`,
            deck.chapterId,
          )

          return (
            <article key={slide.slideId} className="slide-entry">
              <div className="slide-entry__bar">
                <div className="slide-entry__id">
                  <h2 className="slide-entry__title">
                    第 {idx + 1} / {deck.pageCount} 页：{slide.slideTitle}
                  </h2>
                  <p className="slide-entry__source">
                    <button
                      type="button"
                      className="masthead__navlink"
                      onClick={() => onOpenTopic(slide.topicId)}
                    >
                      所属考纲考点：{slide.topicLabel}
                    </button>
                  </p>
                </div>
                <div className="slide-entry__actions">
                  <button
                    type="button"
                    className={`btn ${isChecked ? 'btn--checked' : 'btn--primary'}`}
                    onClick={() => onToggleSlideChecked(slide.topicId, slide.slideId)}
                  >
                    <Check size={16} aria-hidden="true" />
                    <span>{isChecked ? '已掌握打卡' : '标记该页已掌握'}</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn--subtle"
                    onClick={() => setLightboxSlide(slide)}
                  >
                    <Maximize2 size={15} aria-hidden="true" />
                    <span>放大原图</span>
                  </button>
                </div>
              </div>

              <figure className="slide-figure">
                <button
                  type="button"
                  className="slide-figure__btn"
                  onClick={() => setLightboxSlide(slide)}
                  aria-label={`放大查看课件图：${slide.slideTitle}`}
                >
                  <img
                    src={resolveSlideSrc(slide.imageUrl)}
                    alt={`${deck.origName} 第 ${slide.slideNum} 页：${slide.slideTitle}`}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    className="slide-figure__img"
                  />
                </button>
                <figcaption className="slide-figure__caption">
                  <span>
                    {deck.origName}，第 {slide.slideNum} 页
                  </span>
                  <span>点击课件图可全屏清晰查看公式与图示</span>
                </figcaption>
              </figure>

              <section className="annotation" aria-label="该页深度批注与讲解">
                <div className="annotation__head">
                  <h3 className="annotation__title">深度批注与考纲讲解</h3>
                </div>
                <div className="annotation__grid">
                  <div className="annotation__main">
                    <div>
                      <h4 className="annotation__subhead">紧扣提纲要求</h4>
                      <div className="annotation__outline-tie">
                        <RichMath text={slide.outlineLink} />
                      </div>
                    </div>
                    <div>
                      <h4 className="annotation__subhead">课件逐页精讲</h4>
                      <div className="annotation__prose">
                        <RichMath text={slide.deepExplanation} />
                      </div>
                    </div>
                  </div>
                  <aside className="annotation__side">
                    {slide.keyFormulas.length > 0 && (
                      <div>
                        <h4 className="annotation__subhead">核心公式</h4>
                        <div className="formula-list">
                          {slide.keyFormulas.map((tex, fIdx) => (
                            <DisplayFormula key={fIdx} tex={tex} />
                          ))}
                        </div>
                      </div>
                    )}
                    {slide.examPitfalls.length > 0 && (
                      <div>
                        <h4 className="annotation__subhead">考场易错点</h4>
                        <ul className="pitfall-list">
                          {slide.examPitfalls.map((pit, pIdx) => (
                            <li key={pIdx}>
                              <RichMath text={pit} inline />
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </aside>
                </div>

                <PhysLabStudio
                  kind={atlasKind}
                  showFormulaHeader
                  compact
                  bypassPredictionGate
                  collapsible={streamAll}
                  defaultExpanded={!streamAll}
                />
              </section>

              {linkedQs.length > 0 && (
                <section className="practice-section" aria-label="当前页配套练习">
                  <div className="practice-section__head">
                    <h3 className="annotation__title">
                      对应核心必刷题，共 {linkedQs.length} 道
                    </h3>
                    <span className="slide-stepper__pos">
                      独立写出选项或草稿后再展开完整推导解析
                    </span>
                  </div>
                  <div className="practice-list">
                    {linkedQs.map((q, qIdx) => (
                      <PracticeQuestionCard
                        key={q.id}
                        question={q}
                        indexLabel={`配套题 ${qIdx + 1} · ${q.category || q.type}`}
                        selectedOption={progress.answeredOptions[q.id]}
                        draftText={progress.subjectiveDrafts[q.id]}
                        isCompleted={Boolean(progress.completedQuestions[q.id])}
                        onSelectOption={onSelectOption}
                        onChangeDraft={onChangeDraft}
                        onToggleComplete={onToggleQuestionComplete}
                      />
                    ))}
                  </div>
                </section>
              )}
            </article>
          )
        })}

        {!streamAll && deck.slides.length > 1 && (
          <div className="slide-stepper">
            <button
              type="button"
              className="btn btn--secondary"
              disabled={safeIdx === 0}
              onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
            >
              <ChevronLeft size={16} aria-hidden="true" />
              <span>上一页</span>
            </button>
            <span className="slide-stepper__pos agate">
              第 {safeIdx + 1} / {deck.slides.length} 页
            </span>
            <button
              type="button"
              className="btn btn--primary"
              disabled={safeIdx >= deck.slides.length - 1}
              onClick={() => setActiveIndex((i) => Math.min(deck.slides.length - 1, i + 1))}
            >
              <span>下一页</span>
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {lightboxSlide && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="放大查看课件原图"
          onClick={() => setLightboxSlide(null)}
        >
          <div className="lightbox__bar" onClick={(e) => e.stopPropagation()}>
            <span>
              {deck.origName}，第 {lightboxSlide.slideNum} 页：{lightboxSlide.slideTitle}
            </span>
            <button
              type="button"
              className="lightbox__close"
              onClick={() => setLightboxSlide(null)}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
          <img
            src={resolveSlideSrc(lightboxSlide.imageUrl)}
            alt={lightboxSlide.slideTitle}
            className="lightbox__img"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </main>
  )
}
