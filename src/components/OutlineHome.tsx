import { useState } from 'react'
import { ArrowRight, BookOpen } from 'lucide-react'
import type { CramDataset, ProgressState } from '../types'
import { slideCheckKey } from '../utils/storage'

interface OutlineHomeProps {
  dataset: CramDataset
  progress: ProgressState
  onOpenTopic: (topicId: string) => void
  onOpenFocus: (focusId: string) => void
}

type FilterMode = 'all' | 'todo' | 'done'

export function OutlineHome({
  dataset,
  progress,
  onOpenTopic,
  onOpenFocus,
}: OutlineHomeProps) {
  const [filterMode, setFilterMode] = useState<FilterMode>('all')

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

  const resumeSlidePos =
    canResumeTopic && savedRoute?.id
      ? (progress.slideIndexByTopic[savedRoute.id] ?? 0) + 1
      : 1
  const resumeFocusPos =
    canResumeFocus && savedRoute?.id
      ? (progress.focusIndexByGroup[savedRoute.id] ?? 0) + 1
      : 1

  const masteredCount = orderedTopicIds.filter(
    (tid) => getTopicProgress(tid).mastered,
  ).length

  return (
    <main className="container">
      <section className="hero" aria-labelledby="hero-heading">
        <div className="hero__head">
          <div>
            <h1 id="hero-heading" className="hero__title">
              {dataset.header.title}
            </h1>
            <p className="hero__lead">
              完整照录官方复习提纲原文，点击文中任意考点短语，立即进入全部相关课件逐页打地卡、深度公式讲解与核心必刷真题。
            </p>
          </div>
          <div className="hero__actions">
            {canResumeTopic && savedRoute?.id ? (
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => onOpenTopic(savedRoute.id!)}
              >
                <span>
                  继续上次进度：第 {resumeSlidePos} 页
                </span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            ) : canResumeFocus && savedRoute?.id ? (
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => onOpenFocus(savedRoute.id!)}
              >
                <span>
                  继续上次重点题：第 {resumeFocusPos} 题
                </span>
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
              <span>浏览提纲原文</span>
            </a>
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
            以下各节均严格保持官方提纲原字，带下划线的 32 项考点均可直接点击跳转全部关联 PPT 课件。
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
                              演练 {group.questionIds.length} 道重点题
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
    </main>
  )
}
