export type SupportedLanguage = 'en' | 'te' | 'hi'

export type BackendSyncStatus = 'phase1-preview' | 'connected' | 'offline'

export interface OfficialPortalLink {
  id: string
  name: string
  url: string
  description: string
}

export interface SchemeCategory {
  slug: string
  title: string
  ministryScope: string
  summary: string
  targetCitizens: string[]
  sampleDocuments: string[]
  officialPortalName: string
  officialPortalUrl: string
  phase2Status: string
}

export interface EligibilityProfileDraft {
  ageGroup: string
  stateOrUt: string
  occupation: string
  educationLevel: string
  householdFocus: string
  preferredLanguage: SupportedLanguage
}

export interface DocumentInspectionDraft {
  id: string
  fileName: string
  fileSizeBytes: number
  mimeType: string
  inspectedAt: string
  phase1Note: string
}

export interface JourneyMilestone {
  id: string
  stepOrder: number
  title: string
  description: string
  route: string
  status: 'not_started' | 'in_progress' | 'completed'
}

export interface AssistantPreviewMessage {
  id: string
  role: 'citizen' | 'assistant'
  content: string
  language: SupportedLanguage
  timestamp: string
  isPhase1Preview: boolean
}

export interface ApiEnvelope<T> {
  ok: boolean
  data: T | null
  error?: string
  mode: BackendSyncStatus
}
