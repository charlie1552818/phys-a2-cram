import { useState } from 'react'
import { ArrowRight, BookOpen, Presentation } from 'lucide-react'
import type { CramDataset, ProgressState } from '../types'
import { slideCheckKey } from '../utils/storage'

interface OutlineHomeProps {
  dataset: CramDataset
  progress: ProgressState
  onOpenTopic: (topicId: string) => void
  onOpenFocus: (focusId: string) => void
  onOpenDeck: (deckId: string) => void
}

type FilterMode = 'all' | 'todo' | 'done'
type DeckFilter = 'all' | 'main' | 'rc'

export function OutlineHome({
  dataset,
  progress,
  onOpenTopic,
  onOpenFocus,
  onOpenDeck,
}: OutlineHomeProps) {
  const [filterMode, setFilterMode] = useState<FilterMode>('all')
  const [deckFilter, setDeckFilter] = useState<DeckFilter>('all')

  const getTopicProgress = (topicId: string) => {
    const topic = dataset.topics[topicId]
    if (!topic) return { done: 0, total: 0, mastered: false }
    const total = topic.slides.length
    let done = 0
    for (const s of topic.slides) {
      if (progress.checkedSlides[slideCheckKey(topicId, s.slideId)]) {
        done += 1
      }
    }
    return { done, total, mastered: total > 0 && done === total }
  }

  const orderedTopicIds = dataset.modules.flatMap((m) => m.topicIds)
  const firstUnfinishedTopicId =
    orderedTopicIds.find((tid) => !getTopicProgress(tid).mastered) ??
    orderedTopicIds[0]

  const savedRoute = progress.lastRoute
  const canResumeTopic =
    savedRoute?.view === 'topic' &&
    Boolean(savedRoute.id && dataset.topics[savedRoute.id])
  const canResumeFocus =
    savedRoute?.view === 'focus' &&
    Boolean(savedRoute.id && dataset.focusExercises[savedRoute.id])
  const canResumeDeck =
    savedRoute?.view === 'deck' &&
    Boolean(savedRoute.id && (dataset.decks ?? []).some((d) => d.deckId === savedRoute.id))

  const resumeSlidePos =
    canResumeTopic && savedRoute?.id
      ? (progress.slideIndexByTopic[savedRoute.id] ?? 0) + 1
      : 1
  const resumeFocusPos =
    canResumeFocus && savedRoute?.id
      ? (progress.focusIndexByGroup[savedRoute.id] ?? 0) + 1
      : 1
  const resumeDeckPos =
    canResumeDeck && savedRoute?.id
      ? (progress.slideIndexByTopic[`deck:${savedRoute.id}`] ?? 0) + 1
      : 1

  const masteredCount = orderedTopicIds.filter(
    (tid) => getTopicProgress(tid).mastered,
  ).length

  const decks = dataset.decks ?? []
  const filteredDecks = decks.filter((d) => {
    if (deckFilter === 'main') return !d.isRainClassroom
    if (deckFilter === 'rc') return d.isRainClassroom
    return true
  })

  return (
    <main className="container">
      <section className="hero" aria-labelledby="hero-heading">
        <div className="hero__head">
          <div>
            <h1 id="hero-heading" className="hero__title">
              {dataset.header.title}
            </h1>
            <p className="hero__lead">
              完整照录官方复习提纲原文，整合全部 {dataset.stats.deckCount} 份课件共 {dataset.stats.uniqueRenderedSlides} 页，并汇集全部课堂练习题、课后练习题、课件例题与教材点名习题共 {dataset.stats.embeddedQuestions} 题。
            </p>
          </div>
          <div className="hero__actions">
            {canResumeTopic && savedRoute?.id ? (
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => onOpenTopic(savedRoute.id!)}
              >
                <span>继续上次进度：第 {resumeSlidePos} 页</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            ) : canResumeFocus && savedRoute?.id ? (
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => onOpenFocus(savedRoute.id!)}
              >
                <span>继续上次习题：第 {resumeFocusPos} 题</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            ) : canResumeDeck && savedRoute?.id ? (
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => onOpenDeck(savedRoute.id!)}
              >
                <span>继续上次课件：第 {resumeDeckPos} 页</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            ) : (
              firstUnfinishedTopicId && (
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => onOpenTopic(firstUnfinishedTopicId)}
                >
                  <span>开始首个未打卡考点</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              )
            )}
            <a className="btn btn--secondary" href="#verbatim-outline">
              <span>提纲原文</span>
            </a>
            {decks.length > 0 && (
              <a className="btn btn--subtle" href="#all-ppt-decks">
                <span>全部 {decks.length} 份课件</span>
              </a>
            )}
          </div>
        </div>

        <hr className="rule--double" />
        <div className="boxscore" aria-label="各部分考试分值分布">
          <div className="boxscore__cell">
            <span className="boxscore__val">25 分</span>
            <span className="boxscore__label">静电场 3×5+10</span>
          </div>
          <div className="boxscore__cell">
            <span className="boxscore__val">19 分</span>
            <span className="boxscore__label">稳恒电流的磁场 3×3+10</span>
          </div>
          <div className="boxscore__cell">
            <span className="boxscore__val">19 分</span>
            <span className="boxscore__label">电磁感应 3×3+10</span>
          </div>
          <div className="boxscore__cell">
            <span className="boxscore__val">37 分</span>
            <span className="boxscore__label">近现代物理 3×9+5+5</span>
          </div>
        </div>
        <hr className="rule--double" />
      </section>

      <section
        id="verbatim-outline"
        className="outline-doc"
        aria-labelledby="outline-doc-heading"
      >
        <h2 id="outline-doc-heading" className="visually-hidden">
          官方复习提纲完整原文与考点超链接
        </h2>

        <div className="outline-meta">
          <p className="outline-meta__line">{dataset.header.questionTypesLine}</p>
          <p className="outline-meta__line">{dataset.header.scoreWeightsLine}</p>
          <p className="outline-meta__line">{dataset.header.qaScheduleLine}</p>
        </div>

        <div className="outline-toolbar">
          <p className="outline-toolbar__hint">
            以下各节严格保持官方提纲原字，带下划线的 32 项考点直连全部 36 份课件相关页面，每节下方按钮汇总对应点名例题、思考题、教材习题、课件例题、课堂练习题与课后练习题。
          </p>
          <div className="outline-filter" role="group" aria-label="考点掌握状态筛选">
            <button
              type="button"
              className={`filter-tab ${filterMode === 'all' ? 'filter-tab--active' : ''}`}
              onClick={() => setFilterMode('all')}
            >
              全部 {orderedTopicIds.length} 项
            </button>
            <button
              type="button"
              className={`filter-tab ${filterMode === 'todo' ? 'filter-tab--active' : ''}`}
              onClick={() => setFilterMode('todo')}
            >
              待复习 {orderedTopicIds.length - masteredCount} 项
            </button>
            <button
              type="button"
              className={`filter-tab ${filterMode === 'done' ? 'filter-tab--active' : ''}`}
              onClick={() => setFilterMode('done')}
            >
              已掌握 {masteredCount} 项
            </button>
          </div>
        </div>

        <div className="outline-modules">
          {dataset.modules.map((mod) => {
            const modDone = mod.topicIds.filter(
              (tid) => getTopicProgress(tid).mastered,
            ).length

            return (
              <article key={mod.moduleNum} className="outline-module">
                <div className="outline-module__head">
                  <h3 className="outline-module__title">{mod.moduleTitle}</h3>
                  <span className="outline-module__progress agate">
                    已掌握 {modDone} / {mod.topicIds.length} 项
                  </span>
                </div>

                <p className="outline-verbatim">
                  {mod.topicIds.map((topicId, idx) => {
                    const topic = dataset.topics[topicId]
                    if (!topic) return null
                    const stat = getTopicProgress(topicId)
                    const isLast = idx === mod.topicIds.length - 1
                    const dimmed =
                      (filterMode === 'todo' && stat.mastered) ||
                      (filterMode === 'done' && !stat.mastered)

                    return (
                      <span key={topicId}>
                        <button
                          type="button"
                          className={[
                            'outline-link',
                            stat.mastered ? 'outline-link--mastered' : '',
                            dimmed ? 'outline-link--dimmed' : '',
                          ]
                            .filter(Boolean)
                            .join(' ')}
                          onClick={() => onOpenTopic(topicId)}
                        >
                          {topic.verbatimLabel}
                          <span className="outline-link__count">
                            {stat.done}/{stat.total}页
                          </span>
                        </button>
                        <span className="outline-punct">
                          {isLast ? '。' : '；'}
                        </span>
                      </span>
                    )
                  })}
                </p>

                {mod.focusExerciseIds.length > 0 && (
                  <div className="outline-exercises">
                    {mod.focusExerciseIds.map((fid) => {
                      const group = dataset.focusExercises[fid]
                      if (!group) return null
                      const namedCount = group.questionIds.filter(
                        (qid) => dataset.questions[qid]?.isSyllabusNamed,
                      ).length
                      return (
                        <div key={fid} className="outline-exercise-row">
                          <span className="outline-exercise-row__text">
                            {group.lineText}
                          </span>
                          <button
                            type="button"
                            className="outline-exercise-row__btn"
                            onClick={() => onOpenFocus(fid)}
                          >
                            <BookOpen size={15} aria-hidden="true" />
                            <span>
                              {namedCount > 0
                                ? `考纲原题 ${namedCount} 题 · 共 ${group.questionIds.length} 题`
                                : `配套课件与作业 ${group.questionIds.length} 题`}
                            </span>
                          </button>
                        </div>
                      )
                    })}
                  </div>
                )}
              </article>
            )
          })}
        </div>
      </section>

      {decks.length > 0 && (
        <section
          id="all-ppt-decks"
          className="deck-directory"
          aria-labelledby="all-ppt-decks-heading"
        >
          <hr className="rule--double" />
          <div className="deck-directory__head">
            <div>
              <h2 id="all-ppt-decks-heading" className="deck-directory__title">
                全部 {decks.length} 份教学与雨课堂课件逐页直达
              </h2>
              <p className="outline-toolbar__hint">
                完整收录全部 {dataset.stats.uniqueRenderedSlides} 页幻灯片，点击任意课件即可从第 1 页至末页逐页打卡并查看配套练习题。
              </p>
            </div>
            <div className="outline-filter" role="group" aria-label="课件类型筛选">
              <button
                type="button"
                className={`filter-tab ${deckFilter === 'all' ? 'filter-tab--active' : ''}`}
                onClick={() => setDeckFilter('all')}
              >
                全部 {decks.length} 份
              </button>
              <button
                type="button"
                className={`filter-tab ${deckFilter === 'main' ? 'filter-tab--active' : ''}`}
                onClick={() => setDeckFilter('main')}
              >
                教学主课件 {decks.filter((d) => !d.isRainClassroom).length} 份
              </button>
              <button
                type="button"
                className={`filter-tab ${deckFilter === 'rc' ? 'filter-tab--active' : ''}`}
                onClick={() => setDeckFilter('rc')}
              >
                雨课堂补录 {decks.filter((d) => d.isRainClassroom).length} 份
              </button>
            </div>
          </div>

          <div className="deck-grid">
            {filteredDecks.map((deck) => {
              const donePages = deck.slides.filter(
                (s) => progress.checkedSlides[slideCheckKey(s.topicId, s.slideId)],
              ).length
              return (
                <button
                  key={deck.deckId}
                  type="button"
                  className="deck-row"
                  onClick={() => onOpenDeck(deck.deckId)}
                >
                  <span className="deck-row__main">
                    <Presentation size={15} aria-hidden="true" />
                    <span className="deck-row__name">{deck.origName}</span>
                  </span>
                  <span className="deck-row__meta agate">
                    {donePages} / {deck.pageCount} 页
                  </span>
                </button>
              )
            })}
          </div>
        </section>
      )}
    </main>
  )
}
