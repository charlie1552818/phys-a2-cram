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
import { TOPIC_ID_TO_ATLAS_KIND, inferAtlasKindFromText } from './formulaAtlas/formulaQuantityData'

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
          const atlasKind =
            TOPIC_ID_TO_ATLAS_KIND[slide.topicId] ??
            inferAtlasKindFromText(deck.chapterId, `${slide.slideTitle} ${slide.outlineLink}`)

          return (
            <article key={slide.slideId} className="slide-entry">
              <div className="slide-entry__bar">
                <div className="slide-entry__meta">
                  <span className="slide-entry__seq agate">
                    第 {idx + 1} / {deck.pageCount} 页
                  </span>
                  <button
                    type="button"
                    className="masthead__navlink"
                    onClick={() => onOpenTopic(slide.topicId)}
                  >
                    所属考纲考点：{slide.topicLabel}
                  </button>
                </div>
                <div className="slide-entry__actions">
                  <button
                    type="button"
                    className="btn btn--subtle"
                    onClick={() => setLightboxSlide(slide)}
                  >
                    <Maximize2 size={15} aria-hidden="true" />
                    <span>放大原图</span>
                  </button>
                  <button
                    type="button"
                    className={`btn ${isChecked ? 'btn--checked' : 'btn--primary'}`}
                    onClick={() => onToggleSlideChecked(slide.topicId, slide.slideId)}
                  >
                    <Check size={16} aria-hidden="true" />
                    <span>{isChecked ? '已打卡掌握' : '打卡标记已学'}</span>
                  </button>
                </div>
              </div>

              <h3 className="slide-entry__title">{slide.slideTitle}</h3>

              <figure className="slide-frame">
                <img
                  src={resolveSlideSrc(slide.imageUrl)}
                  alt={`${deck.origName} 第 ${slide.slideNum} 页：${slide.slideTitle}`}
                  loading="lazy"
                  className="slide-frame__img"
                  onClick={() => setLightboxSlide(slide)}
                />
              </figure>

              <div className="annotation">
                <div className="annotation__grid">
                  <div className="annotation__main">
                    <h4 className="annotation__label">提纲定位与逐页讲解</h4>
                    <p className="annotation__outline">
                      <RichMath text={slide.outlineLink} />
                    </p>
                    <div className="annotation__prose">
                      <RichMath text={slide.deepExplanation} />
                    </div>
                  </div>
                  <aside className="annotation__side">
                    {slide.keyFormulas.length > 0 && (
                      <div className="annotation__block">
                        <h4 className="annotation__label">核心公式</h4>
                        <div className="formula-list">
                          {slide.keyFormulas.map((tex, fIdx) => (
                            <DisplayFormula key={fIdx} tex={tex} />
                          ))}
                        </div>
                      </div>
                    )}
                    {slide.examPitfalls.length > 0 && (
                      <div className="annotation__block">
                        <h4 className="annotation__label">高频易错提醒</h4>
                        <ul className="pitfall-list">
                          {slide.examPitfalls.map((pit, pIdx) => (
                            <li key={pIdx}>
                              <RichMath text={pit} />
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </aside>
                </div>

                <PhysLabStudio kind={atlasKind} showFormulaHeader compact bypassPredictionGate />
              </div>

              {linkedQs.length > 0 && (
                <section className="slide-practice" aria-label="当前页配套练习">
                  <h4 className="annotation__label">配套课堂与课后练习，共 {linkedQs.length} 题</h4>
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
          <div className="lightbox__content" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="btn btn--primary lightbox__close"
              onClick={() => setLightboxSlide(null)}
            >
              <X size={16} aria-hidden="true" />
              <span>关闭大图</span>
            </button>
            <img
              src={resolveSlideSrc(lightboxSlide.imageUrl)}
              alt={lightboxSlide.slideTitle}
              className="lightbox__img"
            />
          </div>
        </div>
      )}
    </main>
  )
}
