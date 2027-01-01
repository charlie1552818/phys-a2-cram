import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ExternalLink, RefreshCw, RotateCcw } from 'lucide-react'
import type { CramDataset, ProgressState } from './types'
import {
  EMPTY_PROGRESS,
  loadProgress,
  saveProgress,
  slideCheckKey,
} from './utils/storage'
import { OutlineHome } from './components/OutlineHome'
import { TopicSlideStudio } from './components/TopicSlideStudio'
import { FocusExerciseView } from './components/FocusExerciseView'
import { DeckSlideView } from './components/DeckSlideView'
import { PwaInstallAction } from './components/PwaInstallAction'

type RouteState =
  | { view: 'home' }
  | { view: 'topic'; id: string }
  | { view: 'focus'; id: string }
  | { view: 'deck'; id: string }

function parseHash(): RouteState {
  const hash = window.location.hash.replace(/^#/, '')
  const topicMatch = hash.match(/^\/topic\/([^/?#]+)/)
  if (topicMatch) {
    return { view: 'topic', id: decodeURIComponent(topicMatch[1]) }
  }
  const focusMatch = hash.match(/^\/focus\/([^/?#]+)/)
  if (focusMatch) {
    return { view: 'focus', id: decodeURIComponent(focusMatch[1]) }
  }
  const deckMatch = hash.match(/^\/deck\/([^/?#]+)/)
  if (deckMatch) {
    return { view: 'deck', id: decodeURIComponent(deckMatch[1]) }
  }
  return { view: 'home' }
}

export function App() {
  const [dataset, setDataset] = useState<CramDataset | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress())
  const [route, setRoute] = useState<RouteState>(() => parseHash())
  const [autoResumeBanner, setAutoResumeBanner] = useState<string | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const [swWaitingWorker, setSwWaitingWorker] = useState<ServiceWorker | null>(null)
  const autoResumedRef = useRef(false)

  useEffect(() => {
    const onSwUpdate = (e: Event) => {
      const detail = (e as CustomEvent<{ worker?: ServiceWorker }>).detail
      if (detail?.worker) setSwWaitingWorker(detail.worker)
    }
    window.addEventListener('phys-cram-sw-update', onSwUpdate)
    return () => window.removeEventListener('phys-cram-sw-update', onSwUpdate)
  }, [])

  useEffect(() => {
    const onHashChange = () => setRoute(parseHash())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    const base = import.meta.env.BASE_URL || '/'
    fetch(`${base}cram-data.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json() as Promise<CramDataset>
      })
      .then((data) => setDataset(data))
      .catch((err: Error) => setLoadError(err.message))
  }, [])

  // Auto-resume exact last studied topic/slide or focus question when reopening root URL with saved local progress
  useEffect(() => {
    if (autoResumedRef.current || !dataset) return
    autoResumedRef.current = true
    const rawHash = window.location.hash.trim()
    if (rawHash && rawHash !== '#' && rawHash !== '#/') return
    const saved = progress.lastRoute
    if (!saved || saved.view === 'home' || !saved.id) return

    if (saved.view === 'topic' && dataset.topics[saved.id]) {
      const topic = dataset.topics[saved.id]
      const slideIdx = (progress.slideIndexByTopic[saved.id] ?? 0) + 1
      window.location.hash = `/topic/${encodeURIComponent(saved.id)}`
      setRoute({ view: 'topic', id: saved.id })
      setAutoResumeBanner(
        `已从当前设备缓存续接上次复习位置：${topic.verbatimLabel}，第 ${slideIdx} 页课件`,
      )
    } else if (saved.view === 'focus' && dataset.focusExercises[saved.id]) {
      const qIdx = (progress.focusIndexByGroup[saved.id] ?? 0) + 1
      window.location.hash = `/focus/${encodeURIComponent(saved.id)}`
      setRoute({ view: 'focus', id: saved.id })
      setAutoResumeBanner(
        `已从当前设备缓存续接上次重点习题位置：第 ${qIdx} 题`,
      )
    } else if (
      saved.view === 'deck' &&
      (dataset.decks ?? []).some((d) => d.deckId === saved.id)
    ) {
      const deck = (dataset.decks ?? []).find((d) => d.deckId === saved.id)!
      const pIdx = (progress.slideIndexByTopic[`deck:${saved.id}`] ?? 0) + 1
      window.location.hash = `/deck/${encodeURIComponent(saved.id)}`
      setRoute({ view: 'deck', id: saved.id })
      setAutoResumeBanner(
        `已从当前设备缓存续接上次课件位置：${deck.origName}，第 ${pIdx} 页`,
      )
    }
  }, [dataset, progress.lastRoute, progress.slideIndexByTopic, progress.focusIndexByGroup])

  useEffect(() => {
    saveProgress(progress)
  }, [progress])

  const navigateHome = useCallback(() => {
    window.location.hash = '/'
    setRoute({ view: 'home' })
    setAutoResumeBanner(null)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [])

  const navigateTopic = useCallback(
    (topicId: string) => {
      const label = dataset?.topics[topicId]?.verbatimLabel
      window.location.hash = `/topic/${encodeURIComponent(topicId)}`
      setRoute({ view: 'topic', id: topicId })
      setAutoResumeBanner(null)
      setProgress((prev) => ({
        ...prev,
        lastRoute: { view: 'topic', id: topicId, label },
      }))
    },
    [dataset],
  )

  const navigateFocus = useCallback(
    (focusId: string) => {
      const label = dataset?.focusExercises[focusId]?.lineText
      window.location.hash = `/focus/${encodeURIComponent(focusId)}`
      setRoute({ view: 'focus', id: focusId })
      setAutoResumeBanner(null)
      setProgress((prev) => ({
        ...prev,
        lastRoute: { view: 'focus', id: focusId, label },
      }))
    },
    [dataset],
  )

  const navigateDeck = useCallback(
    (deckId: string) => {
      const label = (dataset?.decks ?? []).find((d) => d.deckId === deckId)?.origName
      window.location.hash = `/deck/${encodeURIComponent(deckId)}`
      setRoute({ view: 'deck', id: deckId })
      setAutoResumeBanner(null)
      setProgress((prev) => ({
        ...prev,
        lastRoute: { view: 'deck', id: deckId, label },
      }))
    },
    [dataset],
  )

  const handleChangeSlideIndex = useCallback((topicId: string, index: number) => {
    const isDeck = topicId.startsWith('deck:')
    const routeView = isDeck ? 'deck' : 'topic'
    const routeId = isDeck ? topicId.slice(5) : topicId
    setProgress((prev) => {
      if (
        prev.slideIndexByTopic[topicId] === index &&
        prev.lastRoute?.view === routeView &&
        prev.lastRoute?.id === routeId
      ) {
        return prev
      }
      return {
        ...prev,
        lastRoute: {
          view: routeView,
          id: routeId,
          label:
            prev.lastRoute?.view === routeView && prev.lastRoute?.id === routeId
              ? prev.lastRoute.label
              : undefined,
        },
        slideIndexByTopic: {
          ...prev.slideIndexByTopic,
          [topicId]: index,
        },
      }
    })
  }, [])

  const handleChangeStreamAll = useCallback((topicId: string, streamAll: boolean) => {
    setProgress((prev) => {
      if (Boolean(prev.streamAllByTopic[topicId]) === streamAll) return prev
      return {
        ...prev,
        streamAllByTopic: {
          ...prev.streamAllByTopic,
          [topicId]: streamAll,
        },
      }
    })
  }, [])

  const handleChangeFocusIndex = useCallback((focusId: string, index: number) => {
    setProgress((prev) => {
      if (prev.focusIndexByGroup[focusId] === index && prev.lastRoute?.id === focusId) {
        return prev
      }
      return {
        ...prev,
        lastRoute: {
          view: 'focus',
          id: focusId,
          label: prev.lastRoute?.id === focusId ? prev.lastRoute.label : undefined,
        },
        focusIndexByGroup: {
          ...prev.focusIndexByGroup,
          [focusId]: index,
        },
      }
    })
  }, [])

  const handleToggleSlideChecked = useCallback((topicId: string, slideId: string) => {
    const key = slideCheckKey(topicId, slideId)
    setProgress((prev) => ({
      ...prev,
      checkedSlides: {
        ...prev.checkedSlides,
        [key]: !prev.checkedSlides[key],
      },
    }))
  }, [])

  const handleSelectOption = useCallback((questionId: string, optionKey: string) => {
    setProgress((prev) => ({
      ...prev,
      answeredOptions: {
        ...prev.answeredOptions,
        [questionId]: optionKey,
      },
      completedQuestions: {
        ...prev.completedQuestions,
        [questionId]: true,
      },
    }))
  }, [])

  const handleChangeDraft = useCallback((questionId: string, text: string) => {
    setProgress((prev) => ({
      ...prev,
      subjectiveDrafts: {
        ...prev.subjectiveDrafts,
        [questionId]: text,
      },
    }))
  }, [])

  const handleToggleQuestionComplete = useCallback((questionId: string) => {
    setProgress((prev) => ({
      ...prev,
      completedQuestions: {
        ...prev.completedQuestions,
        [questionId]: !prev.completedQuestions[questionId],
      },
    }))
  }, [])

  const handleResetProgress = () => {
    if (!confirmReset) {
      setConfirmReset(true)
      return
    }
    setProgress({ ...EMPTY_PROGRESS })
    setAutoResumeBanner(null)
    setConfirmReset(false)
  }

  const overallStats = useMemo(() => {
    if (!dataset) return { checked: 0, totalCards: 0, masteredTopics: 0, totalTopics: 0 }
    let checked = 0
    let totalCards = 0
    let masteredTopics = 0
    const topicIds = dataset.modules.flatMap((m) => m.topicIds)
    for (const tid of topicIds) {
      const t = dataset.topics[tid]
      if (!t) continue
      totalCards += t.slides.length
      let topicDone = 0
      for (const s of t.slides) {
        if (progress.checkedSlides[slideCheckKey(tid, s.slideId)]) {
          checked += 1
          topicDone += 1
        }
      }
      if (t.slides.length > 0 && topicDone === t.slides.length) {
        masteredTopics += 1
      }
    }
    return {
      checked,
      totalCards,
      masteredTopics,
      totalTopics: topicIds.length,
    }
  }, [dataset, progress.checkedSlides])

  return (
    <>
      <header className="masthead">
        <div className="container masthead__inner">
          <button
            type="button"
            className="masthead__brand"
            onClick={navigateHome}
          >
            <span>大学物理 A(2) 考前冲刺</span>
          </button>

          <nav className="masthead__status" aria-label="复习进度与导航">
            {dataset && (
              <>
                <span className="masthead__stat">
                  <span>已打卡</span>
                  <strong className="agate">
                    {overallStats.checked} / {overallStats.totalCards} 页
                  </strong>
                </span>
                <span className="masthead__stat masthead__stat--secondary">
                  <span>已掌握考点</span>
                  <strong className="agate">
                    {overallStats.masteredTopics} / {overallStats.totalTopics}
                  </strong>
                </span>
              </>
            )}
            {route.view !== 'home' && (
              <button
                type="button"
                className="masthead__navlink"
                onClick={navigateHome}
              >
                返回提纲原文
              </button>
            )}
            <PwaInstallAction
              appName="大学物理 A(2) 考前冲刺"
              shortName="大物考前冲刺"
              canonicalUrl="https://charlie1552818.github.io/phys-a2-cram/"
              variant="masthead"
            />
          </nav>
        </div>
      </header>

      {swWaitingWorker && (
        <div className="resume-banner" role="status">
          <div className="container resume-banner__inner">
            <span className="resume-banner__text">发现新版本复习内容，点击更新后即可生效。</span>
            <div className="resume-banner__actions">
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => swWaitingWorker.postMessage({ type: 'SKIP_WAITING' })}
              >
                <RefreshCw size={14} aria-hidden="true" />
                <span>立即更新</span>
              </button>
              <button
                type="button"
                className="btn btn--subtle"
                onClick={() => setSwWaitingWorker(null)}
              >
                稍后
              </button>
            </div>
          </div>
        </div>
      )}

      {autoResumeBanner && (
        <div className="resume-banner" role="status">
          <div className="container resume-banner__inner">
            <span className="resume-banner__text">{autoResumeBanner}</span>
            <div className="resume-banner__actions">
              <button
                type="button"
                className="masthead__navlink"
                onClick={navigateHome}
              >
                查看提纲原文
              </button>
              <button
                type="button"
                className="btn btn--subtle"
                onClick={() => setAutoResumeBanner(null)}
              >
                知道了
              </button>
            </div>
          </div>
        </div>
      )}

      {loadError && (
        <main className="container state-panel">
          <h2>复习数据加载失败</h2>
          <p className="state-panel__text">
            未能读取课程提纲与课件数据包：{loadError}
          </p>
        </main>
      )}

      {!loadError && !dataset && (
        <main className="container state-panel">
          <h2>正在读取 2026 秋官方提纲与全部课程课件</h2>
          <p className="state-panel__text">
            稍候片刻即可查看完整提纲原文、逐页课件与深度讲解。
          </p>
        </main>
      )}

      {dataset && route.view === 'home' && (
        <OutlineHome
          dataset={dataset}
          progress={progress}
          onOpenTopic={navigateTopic}
          onOpenFocus={navigateFocus}
          onOpenDeck={navigateDeck}
        />
      )}

      {dataset && route.view === 'deck' && (
        <DeckSlideView
          dataset={dataset}
          deckId={route.id}
          progress={progress}
          onBackHome={navigateHome}
          onOpenTopic={navigateTopic}
          onChangeSlideIndex={handleChangeSlideIndex}
          onToggleSlideChecked={handleToggleSlideChecked}
          onSelectOption={handleSelectOption}
          onChangeDraft={handleChangeDraft}
          onToggleQuestionComplete={handleToggleQuestionComplete}
        />
      )}

      {dataset && route.view === 'topic' && (
        <TopicSlideStudio
          dataset={dataset}
          topicId={route.id}
          progress={progress}
          onBackHome={navigateHome}
          onOpenTopic={navigateTopic}
          onChangeSlideIndex={handleChangeSlideIndex}
          onChangeStreamAll={handleChangeStreamAll}
          onToggleSlideChecked={handleToggleSlideChecked}
          onSelectOption={handleSelectOption}
          onChangeDraft={handleChangeDraft}
          onToggleQuestionComplete={handleToggleQuestionComplete}
        />
      )}

      {dataset && route.view === 'focus' && (
        <FocusExerciseView
          dataset={dataset}
          focusId={route.id}
          progress={progress}
          onBackHome={navigateHome}
          onChangeQuestionIndex={handleChangeFocusIndex}
          onSelectOption={handleSelectOption}
          onChangeDraft={handleChangeDraft}
          onToggleQuestionComplete={handleToggleQuestionComplete}
        />
      )}

      <footer className="container site-footer">
        <hr className="rule--double" />
        <div className="site-footer__body">
          <p className="site-footer__colophon">
            依据 2026 秋大学物理 A(2) 官方复习要点原文编排，汇总全部 36 份课堂主课件与雨课堂讲义，并直接关联历年真题、官方模拟卷与教材重点习题。每次打卡、作答与浏览位置均自动保存在当前设备浏览器缓存中，下次打开自动续接进度。
          </p>
          <div className="site-footer__actions">
            <PwaInstallAction
              appName="大学物理 A(2) 考前冲刺"
              shortName="大物考前冲刺"
              canonicalUrl="https://charlie1552818.github.io/phys-a2-cram/"
              variant="footer"
            />
            <a
              className="btn btn--secondary"
              href="https://charlie1552818.github.io/phys-exam-studio/"
              target="_blank"
              rel="noreferrer"
            >
              <span>打开完整 39 套题库工作台</span>
              <ExternalLink size={15} aria-hidden="true" />
            </a>
            <button
              type="button"
              className={`btn ${confirmReset ? 'btn--danger' : 'btn--subtle'}`}
              onClick={handleResetProgress}
              onBlur={() => setConfirmReset(false)}
            >
              <RotateCcw size={15} aria-hidden="true" />
              <span>{confirmReset ? '再次点击确认清空进度' : '重置打卡记录'}</span>
            </button>
          </div>
        </div>
      </footer>
    </>
  )
}
