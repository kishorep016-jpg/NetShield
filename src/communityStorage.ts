export type Metrics = { tp: number; tn: number; fp: number; fn: number; precision: number; recall: number; accuracy: number }
export type AssessmentAttempt = { id: string; phase: 'before' | 'after'; pairId: string; score: number; total: number; topicResults?: Record<string, boolean>; createdAt: string }
export type SurveyResponse = { id: string; answers: Record<string, string>; createdAt: string }
export type CommunityData = { assessments: AssessmentAttempt[]; surveys: SurveyResponse[]; completedLessons: string[]; testRun: { ranAt: string; metrics: Metrics } | null }

const STORAGE_KEY = 'sentinel-community-data'
const SESSION_SURVEY_KEY = 'sentinel-survey-submitted'

export function readCommunityData(): CommunityData {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
    return {
      assessments: Array.isArray(value.assessments) ? value.assessments : [],
      surveys: Array.isArray(value.surveys) ? value.surveys : [],
      completedLessons: Array.isArray(value.completedLessons) ? value.completedLessons : [],
      testRun: value.testRun || null,
    }
  } catch {
    return { assessments: [], surveys: [], completedLessons: [], testRun: null }
  }
}

export function writeCommunityData(data: CommunityData) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

export function clearCommunityData() {
  localStorage.removeItem(STORAGE_KEY)
  sessionStorage.removeItem(SESSION_SURVEY_KEY)
}

export function getCompletedLessons() {
  return readCommunityData().completedLessons
}

export function completeLesson(title: string) {
  const data = readCommunityData()
  if (!data.completedLessons.includes(title)) writeCommunityData({ ...data, completedLessons: [...data.completedLessons, title] })
}

export function getCommunityDataForBackup() {
  return readCommunityData()
}

export function importCommunityData(value: unknown) {
  if (!value || typeof value !== 'object') throw new Error('Unsupported community backup')
  const data = value as Partial<CommunityData>
  if (!Array.isArray(data.assessments) || !Array.isArray(data.surveys) || !Array.isArray(data.completedLessons)) {
    throw new Error('Unsupported community backup')
  }
  const validAssessments = data.assessments.every((item) =>
    item && typeof item.id === 'string' && (item.phase === 'before' || item.phase === 'after') &&
    typeof item.pairId === 'string' && Number.isFinite(item.score) && Number.isFinite(item.total) &&
    typeof item.createdAt === 'string'
  )
  const validSurveys = data.surveys.every((item) =>
    item && typeof item.id === 'string' && typeof item.createdAt === 'string' &&
    item.answers && typeof item.answers === 'object' &&
    Object.values(item.answers).every((answer) => typeof answer === 'string')
  )
  if (!validAssessments || !validSurveys || !data.completedLessons.every((lesson) => typeof lesson === 'string')) {
    throw new Error('Unsupported community backup')
  }
  writeCommunityData({
    assessments: data.assessments,
    surveys: data.surveys,
    completedLessons: data.completedLessons,
    testRun: data.testRun || null,
  })
}
