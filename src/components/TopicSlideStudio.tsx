import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Layers,
  LayoutGrid,
  Maximize2,
  X,
} from 'lucide-react'
import type { CramDataset, CramSlide, ProgressState } from '../types'
import { slideCheckKey } from '../utils/storage'
import { DisplayFormula, RichMath } from './RichMath'
import { PracticeQuestionCard } from './PracticeQuestionCard'
import { FormulaQuantityAtlas } from './formulaAtlas/FormulaQuantityAtlas'
import {
  TOPIC_ID_TO_ATLAS_KIND,
  inferAtlasKindFromText,
  type FormulaAtlasKind,
} from './formulaAtlas/formulaQuantityData'

interface TopicSlideStudioProps {
  dataset: CramDataset
  topicId: string
  progress: ProgressState
  onBackHome: () => void
  onOpenTopic: (topicId: string) => void
  onChangeSlideIndex: (topicId: string, index: number) => void
  onChangeStreamAll: (topicId: string, streamAll: boolean) => void
  onToggleSlideChecked: (topicId: string, slideId: string) => void
  onSelectOption: (questionId: string, optionKey: string) => void
  onChangeDraft: (questionId: string, text: string) => void
  onToggleQuestionComplete: (questionId: string) => void
}

function resolveSlideAtlasKind(topicId: string, slide: CramSlide): FormulaAtlasKind {
  const combined = `${slide.slideTitle} ${slide.outlineLink} ${slide.keyFormulas.join(' ')}`
  if (topicId === 't15-induced-e-emf' && /位移电流|麦克斯韦|电磁波|坡印廷/.test(combined)) {
    return 'ch14_maxwell_wave'
  }
  if (topicId === 't10-lorentz-ampere-force' && /安培力|弯曲.*导线|磁力矩/.test(combined)) {
    return 'ch13_ampere_force_media'
  }
  if (topicId === 't01-coulomb' && /电通量|高斯/.test(combined)) {
    return 'ch11_gauss_radial'
  }
  if (topicId === 't03-gauss-law' && /偏心|挖去|割补|空腔|顶角/.test(combined)) {
    return 'ch11_cavity_flux'
  }
  if (TOPIC_ID_TO_ATLAS_KIND[topicId]) {
    return TOPIC_ID_TO_ATLAS_KIND[topicId]
  }
  return inferAtlasKindFromText('ch11', combined)
}

export function TopicSlideStudio({
  dataset,
  topicId,
  progress,
  onBackHome,
  onOpenTopic,
  onChangeSlideIndex,
  onChangeStreamAll,
  onToggleSlideChecked,
  onSelectOption,
  onChangeDraft,
  onToggleQuestionComplete,
}: TopicSlideStudioProps) {
  const topic = dataset.topics[topicId]
  const orderedTopicIds = dataset.modules.flatMap((m) => m.topicIds)
  const topicIndex = orderedTopicIds.indexOf(topicId)
  const prevTopicId = topicIndex > 0 ? orderedTopicIds[topicIndex - 1] : null
  const nextTopicId =
    topicIndex >= 0 && topicIndex < orderedTopicIds.length - 1
      ? orderedTopicIds[topicIndex + 1]
      : null

  const maxIdx = Math.max(0, (topic?.slides.length ?? 1) - 1)
  const savedIdx = Math.min(
    Math.max(0, progress.slideIndexByTopic[topicId] ?? 0),
    maxIdx,
  )
  const [activeIndex, setActiveIndex] = useState(savedIdx)
  const [streamAll, setStreamAll] = useState(
    Boolean(progress.streamAllByTopic[topicId]),
  )
  const [lightboxSlide, setLightboxSlide] = useState<CramSlide | null>(null)

  useEffect(() => {
    const nextIdx = Math.min(
      Math.max(0, progress.slideIndexByTopic[topicId] ?? 0),
      Math.max(0, (dataset.topics[topicId]?.slides.length ?? 1) - 1),
    )
    setActiveIndex(nextIdx)
    setStreamAll(Boolean(progress.streamAllByTopic[topicId]))
    setLightboxSlide(null)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [topicId])

  useEffect(() => {
    onChangeSlideIndex(topicId, activeIndex)
  }, [topicId, activeIndex, onChangeSlideIndex])

  useEffect(() => {
    onChangeStreamAll(topicId, streamAll)
  }, [topicId, streamAll, onChangeStreamAll])

  useEffect(() => {
    if (!topic) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (lightboxSlide && e.key === 'Escape') {
        setLightboxSlide(null)
        return
      }
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'TEXTAREA' || tag === 'INPUT') return
      if (streamAll) return
      if (e.key === 'ArrowLeft') {
        setActiveIndex((i) => Math.max(0, i - 1))
      } else if (e.key === 'ArrowRight') {
        setActiveIndex((i) => Math.min(topic.slides.length - 1, i + 1))
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [topic, streamAll, lightboxSlide])

  if (!topic) {
    return (
      <main className="container state-panel">
        <h2>未找到对应考点</h2>
        <p className="state-panel__text">
          请返回官方提纲原文页面重新选择需要复习的考点。
        </p>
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

  const moduleInfo = dataset.modules.find((m) => m.moduleNum === topic.moduleNum)
  const checkedCount = topic.slides.filter(
    (s) => progress.checkedSlides[slideCheckKey(topicId, s.slideId)],
  ).length

  const baseUrl = import.meta.env.BASE_URL || '/'
  const resolveSlideSrc = (imgUrl: string) =>
    `${baseUrl}${imgUrl.replace(/^\.?\//, '')}`

  const visibleSlides = streamAll
    ? topic.slides.map((slide, idx) => ({ slide, idx }))
    : [{ slide: topic.slides[activeIndex] ?? topic.slides[0], idx: activeIndex }]

  const handleJumpSlide = (idx: number) => {
    setActiveIndex(idx)
    if (streamAll) {
      const target = document.getElementById(`slide-entry-${idx}`)
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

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

        <div className="studio__topic-nav">
          <span className="agate">
            考点 {topicIndex + 1} / {orderedTopicIds.length}
          </span>
          <button
            type="button"
            className="btn btn--subtle"
            disabled={!prevTopicId}
            onClick={() => prevTopicId && onOpenTopic(prevTopicId)}
          >
            <ChevronLeft size={16} aria-hidden="true" />
            <span>上一考点</span>
          </button>
          <button
            type="button"
            className="btn btn--subtle"
            disabled={!nextTopicId}
            onClick={() => nextTopicId && onOpenTopic(nextTopicId)}
          >
            <span>下一考点</span>
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      <header className="studio__header">
        {moduleInfo && (
          <p className="studio__module-line">
            {moduleInfo.moduleTitle}，{moduleInfo.scoreWeight}
          </p>
        )}
        <h1 className="studio__title">{topic.verbatimLabel}</h1>
        <p className="studio__summary">{topic.outlineSummary}</p>
      </header>

      <section className="card-tracker" aria-label="课件逐页打地卡">
        <div className="card-tracker__top">
          <div>
            <h2 className="card-tracker__heading">
              关联课件打地卡，共 {topic.slides.length} 页，已打卡 {checkedCount} 页
            </h2>
          </div>
          <div className="card-tracker__controls">
            <div className="card-tracker__legend">
              <span>黑底表示当前查看页</span>
              <span>绿底表示已掌握打卡</span>
              <span>键盘左右方向键切页</span>
            </div>
            <button
              type="button"
              className="btn btn--subtle"
              onClick={() => setStreamAll((v) => !v)}
            >
              {streamAll ? (
                <>
                  <LayoutGrid size={16} aria-hidden="true" />
                  <span>切回逐页打地卡</span>
                </>
              ) : (
                <>
                  <Layers size={16} aria-hidden="true" />
                  <span>连续展开全部 {topic.slides.length} 页</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="card-grid" role="tablist" aria-label="课件页码网格">
          {topic.slides.map((s, idx) => {
            const isActive = !streamAll && idx === activeIndex
            const isChecked = Boolean(
              progress.checkedSlides[slideCheckKey(topicId, s.slideId)],
            )
            return (
              <button
                key={`${s.slideId}-${idx}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                title={`第 ${idx + 1} 张：${s.slideTitle}`}
                className={[
                  'card-tile',
                  isActive ? 'card-tile--active' : '',
                  isChecked ? 'card-tile--checked' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => handleJumpSlide(idx)}
              >
                <span className="card-tile__num">{idx + 1}</span>
                <span className="card-tile__tag">
                  {s.isRainClassroom ? '雨课' : '课件'}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      <div
        className={`slide-stage ${streamAll ? 'slide-stage--stream' : ''}`.trim()}
      >
        {visibleSlides.map(({ slide, idx }) => {
          if (!slide) return null
          const isChecked = Boolean(
            progress.checkedSlides[slideCheckKey(topicId, slide.slideId)],
          )
          const attachedQuestions = slide.questionIds
            .map((qid) => dataset.questions[qid])
            .filter(Boolean)

          return (
            <article
              key={`${slide.slideId}-${idx}`}
              id={`slide-entry-${idx}`}
              className="slide-entry"
            >
              <div className="slide-entry__bar">
                <div className="slide-entry__id">
                  <h2 className="slide-entry__title">
                    第 {idx + 1} 页：{slide.slideTitle}
                  </h2>
                  <p className="slide-entry__source">
                    来源课件：{slide.origName}，原稿第 {slide.slideNum} 页
                  </p>
                </div>

                <div className="slide-entry__actions">
                  <button
                    type="button"
                    className={`btn ${isChecked ? 'btn--checked' : 'btn--primary'}`}
                    onClick={() => onToggleSlideChecked(topicId, slide.slideId)}
                  >
                    <Check size={16} aria-hidden="true" />
                    <span>{isChecked ? '已掌握打卡' : '标记该页已掌握'}</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn--subtle"
                    onClick={() => setLightboxSlide(slide)}
                  >
                    <Maximize2 size={16} aria-hidden="true" />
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
                    className="slide-figure__img"
                    src={resolveSlideSrc(slide.imageUrl)}
                    alt={`${slide.origName} 第 ${slide.slideNum} 页 ${slide.slideTitle}`}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                  />
                </button>
                <figcaption className="slide-figure__caption">
                  <span>
                    {slide.origName}，第 {slide.slideNum} 页
                  </span>
                  <span>点击课件图可全屏清晰查看公式与图示</span>
                </figcaption>
              </figure>

              {!streamAll && (
                <div className="slide-stepper">
                  <button
                    type="button"
                    className="btn btn--secondary"
                    disabled={idx === 0}
                    onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                  >
                    <ChevronLeft size={16} aria-hidden="true" />
                    <span>上一页课件</span>
                  </button>

                  <span className="slide-stepper__pos agate">
                    当前第 {idx + 1} 页，共 {topic.slides.length} 页
                  </span>

                  {idx < topic.slides.length - 1 ? (
                    <button
                      type="button"
                      className="btn btn--primary"
                      onClick={() =>
                        setActiveIndex((i) =>
                          Math.min(topic.slides.length - 1, i + 1),
                        )
                      }
                    >
                      <span>下一页课件</span>
                      <ChevronRight size={16} aria-hidden="true" />
                    </button>
                  ) : nextTopicId ? (
                    <button
                      type="button"
                      className="btn btn--primary"
                      onClick={() => onOpenTopic(nextTopicId)}
                    >
                      <span>进入下一考点</span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn--primary"
                      onClick={onBackHome}
                    >
                      <span>返回提纲原文</span>
                    </button>
                  )}
                </div>
              )}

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
                          {slide.examPitfalls.map((tip, tIdx) => (
                            <li key={tIdx}>
                              <RichMath text={tip} inline />
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </aside>
                </div>

                <FormulaQuantityAtlas
                  kind={resolveSlideAtlasKind(topicId, slide)}
                />
              </section>

              <section
                className="practice-section"
                aria-label="该页对应核心必刷题"
              >
                <div className="practice-section__head">
                  <h3 className="annotation__title">
                    对应核心必刷题，共 {attachedQuestions.length} 道
                  </h3>
                  <span className="slide-stepper__pos">
                    独立写出选项或草稿后再展开完整推导解析
                  </span>
                </div>

                <div className="practice-list">
                  {attachedQuestions.map((q, qIdx) => (
                    <PracticeQuestionCard
                      key={`${slide.slideId}-${q.id}`}
                      question={q}
                      indexLabel={`核心题 ${qIdx + 1}`}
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
            </article>
          )
        })}
      </div>

      {lightboxSlide && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="全屏课件视图"
          onClick={() => setLightboxSlide(null)}
        >
          <div
            className="lightbox__bar"
            onClick={(e) => e.stopPropagation()}
          >
            <span>
              {lightboxSlide.origName}，第 {lightboxSlide.slideNum} 页：
              {lightboxSlide.slideTitle}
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
            className="lightbox__img"
            src={resolveSlideSrc(lightboxSlide.imageUrl)}
            alt={lightboxSlide.slideTitle}
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </main>
  )
}
