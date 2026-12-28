import type { ProgressState } from '../types'

const STORAGE_KEY = 'phys_a2_cram_progress_v1'

export const EMPTY_PROGRESS: ProgressState = {
  checkedSlides: {},
  answeredOptions: {},
  subjectiveDrafts: {},
  completedQuestions: {},
  lastRoute: undefined,
  slideIndexByTopic: {},
  focusIndexByGroup: {},
  streamAllByTopic: {},
  updatedAt: undefined,
}

export function loadProgress(): ProgressState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...EMPTY_PROGRESS }
    const parsed = JSON.parse(raw) as Partial<ProgressState>
    return {
      checkedSlides: parsed.checkedSlides ?? {},
      answeredOptions: parsed.answeredOptions ?? {},
      subjectiveDrafts: parsed.subjectiveDrafts ?? {},
      completedQuestions: parsed.completedQuestions ?? {},
      lastRoute: parsed.lastRoute,
      slideIndexByTopic: parsed.slideIndexByTopic ?? {},
      focusIndexByGroup: parsed.focusIndexByGroup ?? {},
      streamAllByTopic: parsed.streamAllByTopic ?? {},
      updatedAt: parsed.updatedAt,
    }
  } catch {
    return { ...EMPTY_PROGRESS }
  }
}

export function saveProgress(state: ProgressState): void {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...state, updatedAt: Date.now() }),
    )
  } catch {
    // Ignore storage quota errors in private browsing modes
  }
}

export function slideCheckKey(topicId: string, slideId: string): string {
  return `${topicId}::${slideId}`
}
