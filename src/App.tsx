import { useEffect, useMemo, useState } from 'react'
import { ExternalLink, RotateCcw } from 'lucide-react'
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

type RouteState =
  | { view: 'home' }
  | { view: 'topic'; id: string }
  | { view: 'focus'; id: string }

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
  return { view: 'home' }
}

export function App() {
  const [dataset, setDataset] = useState<CramDataset | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [route, setRoute] = useState<RouteState>(() => parseHash())
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress())
  const [confirmReset, setConfirmReset] = useState(false)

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

  useEffect(() => {
    saveProgress(progress)
  }, [progress])

  const navigateHome = () => {
    window.location.hash = '/'
    setRoute({ view: 'home' })
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  const navigateTopic = (topicId: string) => {
    window.location.hash = `/topic/${encodeURIComponent(topicId)}`
    setRoute({ view: 'topic', id: topicId })
  }

  const navigateFocus = (focusId: string) => {
    window.location.hash = `/focus/${encodeURIComponent(focusId)}`
    setRoute({ view: 'focus', id: focusId })
  }

  const handleToggleSlideChecked = (topicId: string, slideId: string) => {
    const key = slideCheckKey(topicId, slideId)
    setProgress((prev) => ({
      ...prev,
      checkedSlides: {
        ...prev.checkedSlides,
        [key]: !prev.checkedSlides[key],
      },
    }))
  }

  const handleSelectOption = (questionId: string, optionKey: string) => {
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
  }

  const handleChangeDraft = (questionId: string, text: string) => {
    setProgress((prev) => ({
      ...prev,
      subjectiveDrafts: {
        ...prev.subjectiveDrafts,
        [questionId]: text,
      },
    }))
  }

  const handleToggleQuestionComplete = (questionId: string) => {
    setProgress((prev) => ({
      ...prev,
      completedQuestions: {
        ...prev.completedQuestions,
        [questionId]: !prev.completedQuestions[questionId],
      },
    }))
  }

  const handleResetProgress = () => {
    if (!confirmReset) {
      setConfirmReset(true)
      return
    }
    setProgress({ ...EMPTY_PROGRESS })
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
          </nav>
        </div>
      </header>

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
        />
      )}

      {dataset && route.view === 'topic' && (
        <TopicSlideStudio
          dataset={dataset}
          topicId={route.id}
          progress={progress}
          onBackHome={navigateHome}
          onOpenTopic={navigateTopic}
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
          onSelectOption={handleSelectOption}
          onChangeDraft={handleChangeDraft}
          onToggleQuestionComplete={handleToggleQuestionComplete}
        />
      )}

      <footer className="container site-footer">
        <hr className="rule--double" />
        <div className="site-footer__body">
          <p className="site-footer__colophon">
            依据 2026 秋大学物理 A(2) 官方复习要点原文编排，汇总全部 36 份课堂主课件与雨课堂讲义，并直接关联历年真题、官方模拟卷与教材重点习题。所有打卡与作答记录保存在当前浏览器中。
          </p>
          <div className="site-footer__actions">
            <a
              className="btn btn--secondary"
              href="https://charlie1552818.github.io/phys-exam-studio/"
              target="_blank"
              rel="noreferrer"
            >
              <span>打开完整 38 套题库工作台</span>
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
