export interface QuestionOption {
  key: string
  text: string
}

export interface CramQuestion {
  id: string
  paperId: number
  paperTitle: string
  num: number
  type: string
  score: number | string
  chapterId: string
  stemMarkdown: string
  options: QuestionOption[]
  answerMarkdown: string
  answerKeys: string[]
  sourceLabel: string
  hasDiagram: boolean
  isRealExam: boolean
  isSyllabusNamed?: boolean
  category?: string
}

export interface CramSlide {
  slideId: string
  docFile: string
  origName: string
  isRainClassroom: boolean
  slideNum: number
  imageUrl: string
  slideTitle: string
  outlineLink: string
  deepExplanation: string
  keyFormulas: string[]
  examPitfalls: string[]
  questionIds: string[]
}

export interface CramDeckSlide extends CramSlide {
  topicId: string
  topicLabel: string
}

export interface CramDeck {
  deckId: string
  docFile: string
  origName: string
  moduleNum: number
  chapterId: string
  isRainClassroom: boolean
  pageCount: number
  slides: CramDeckSlide[]
}

export interface CramTopic {
  id: string
  moduleNum: number
  verbatimLabel: string
  outlineSummary: string
  slides: CramSlide[]
}

export interface FocusExerciseGroup {
  id: string
  moduleNum: number
  lineText: string
  questionIds: string[]
}

export interface OutlineModuleData {
  moduleNum: number
  moduleTitle: string
  scoreWeight: string
  topicIds: string[]
  focusExerciseIds: string[]
}

export interface VerbatimHeader {
  title: string
  questionTypesLine: string
  scoreWeightsLine: string
  qaScheduleLine: string
}

export interface CramDataset {
  generatedAt: string
  header: VerbatimHeader
  stats: {
    topicCount: number
    deckCount: number
    topicSlideCards: number
    uniqueRenderedSlides: number
    embeddedQuestions: number
  }
  modules: OutlineModuleData[]
  topics: Record<string, CramTopic>
  focusExercises: Record<string, FocusExerciseGroup>
  questions: Record<string, CramQuestion>
  decks?: CramDeck[]
}

export interface SavedRoute {
  view: 'home' | 'topic' | 'focus' | 'deck'
  id?: string
  label?: string
}

export interface ProgressState {
  checkedSlides: Record<string, boolean>
  answeredOptions: Record<string, string>
  subjectiveDrafts: Record<string, string>
  completedQuestions: Record<string, boolean>
  lastRoute?: SavedRoute
  slideIndexByTopic: Record<string, number>
  focusIndexByGroup: Record<string, number>
  streamAllByTopic: Record<string, boolean>
  updatedAt?: number
}
