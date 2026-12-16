import { appEnv } from '../config/env'
import type {
  ApiEnvelope,
  ApiHealthResponse,
  ApplicationProgressRecord,
  ApplicationProgressStatus,
  AssistantChatPayload,
  AssistantChatResponse,
  AssistantStatusResponse,
  CitizenProfile,
  CitizenProfileUpdatePayload,
  ComparisonReportRequest,
  DocumentAnalyzeResponse,
  DocumentReadinessPayload,
  DocumentsStatusResponse,
  EligibilityEvaluatePayload,
  EligibilityEvaluateResponse,
  EmailOtpChallengeIssueResponse,
  EmailOtpStatusResponse,
  EmailOtpVerifyResponse,
  OfficialSourceRecord,
  PersonalizedMatchRequest,
  PersonalizedMatchResponse,
  PreparationPlanRequest,
  PreparationPlanResponse,
  ReportPreviewResponse,
  SavedSchemeRecord,
  ScholarshipCompareRequest,
  ScholarshipCompareResponse,
  ScholarshipReportRequest,
  SchemeListApiResponse,
  SchemeReadinessResult,
  SupportedLanguage,
  TranslateBatchPayload,
  TranslateBatchResponse,
  VerifiedSchemeDetail,
} from '../types'

export interface FastApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
  accessToken?: string
}

function resolveApiBaseUrl(): string {
  const configured = appEnv.apiBaseUrl.trim()
  if (configured) {
    return configured.replace(/\/$/, '')
  }
  return import.meta.env.DEV ? 'http://127.0.0.1:8012/api/v1' : '/api/v1'
}

/**
 * HTTP client for the Python FastAPI backend.
 */
export async function requestFastApi<T>(
  path: string,
  options: FastApiRequestOptions = {},
): Promise<ApiEnvelope<T>> {
  const normalizedBase = resolveApiBaseUrl()
  const normalizedPath = path.startsWith('/') ? path : `/${path}`

  try {
    const response = await fetch(`${normalizedBase}${normalizedPath}`, {
      method: options.method ?? 'GET',
      signal: options.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.accessToken ? { Authorization: `Bearer ${options.accessToken}` } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    })

    if (!response.ok) {
      let detail = `Backend responded with status ${response.status}`
      try {
        const errBody = (await response.json()) as { detail?: string }
        if (errBody?.detail) detail = errBody.detail
      } catch {
        // Use HTTP status message fallback
      }
      return {
        ok: false,
        data: null,
        error: detail,
        status: response.status,
        mode: 'connected',
      }
    }

    if (response.status === 204) {
      return {
        ok: true,
        data: null,
        status: 204,
        mode: 'connected',
      }
    }

    const payload = (await response.json()) as T
    return {
      ok: true,
      data: payload,
      status: response.status,
      mode: 'connected',
    }
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: err instanceof Error ? err.message : 'Unable to reach FastAPI server',
      mode: 'offline',
    }
  }
}

export function fetchApiHealth(signal?: AbortSignal) {
  return requestFastApi<ApiHealthResponse>('/health', { signal })
}

export function fetchOfficialSources(signal?: AbortSignal) {
  return requestFastApi<OfficialSourceRecord[]>('/official-sources', { signal })
}

export function fetchVerifiedSchemes(
  params: {
    q?: string
    category?: string
    level?: string
    state?: string
    education_stage?: string
    scholarship_type?: string
    student_category?: string
    application_status?: 'open' | 'closed' | 'unconfirmed'
    limit?: number
  } = {},
  signal?: AbortSignal,
) {
  const query = new URLSearchParams()
  if (params.q?.trim()) query.set('q', params.q.trim())
  if (params.category?.trim() && params.category !== 'All') query.set('category', params.category)
  if (params.level?.trim()) query.set('level', params.level)
  if (params.state?.trim() && params.state !== 'All') query.set('state', params.state.trim())
  if (params.education_stage?.trim() && params.education_stage !== 'all') {
    query.set('education_stage', params.education_stage.trim())
  }
  if (params.scholarship_type?.trim() && params.scholarship_type !== 'All') {
    query.set('scholarship_type', params.scholarship_type.trim())
  }
  if (params.student_category?.trim() && params.student_category !== 'all') {
    query.set('student_category', params.student_category.trim())
  }
  if (params.application_status?.trim()) {
    query.set('application_status', params.application_status.trim())
  }
  if (params.limit != null) {
    query.set('limit', String(params.limit))
  }
  const suffix = query.toString() ? `?${query.toString()}` : ''
  return requestFastApi<SchemeListApiResponse>(`/schemes${suffix}`, { signal })
}

export function fetchVerifiedSchemeDetail(slug: string, signal?: AbortSignal) {
  return requestFastApi<VerifiedSchemeDetail>(`/schemes/${encodeURIComponent(slug)}`, { signal })
}

export function evaluateEligibility(
  payload: EligibilityEvaluatePayload,
  signal?: AbortSignal,
) {
  return requestFastApi<EligibilityEvaluateResponse>('/eligibility/evaluate', {
    method: 'POST',
    body: payload,
    signal,
  })
}

export function fetchCitizenProfile(accessToken: string, signal?: AbortSignal) {
  return requestFastApi<CitizenProfile>('/profile', { accessToken, signal })
}

export function updateCitizenProfile(
  accessToken: string,
  payload: CitizenProfileUpdatePayload,
) {
  return requestFastApi<CitizenProfile>('/profile', {
    method: 'PUT',
    accessToken,
    body: payload,
  })
}

export function fetchSavedSchemes(accessToken: string, signal?: AbortSignal) {
  return requestFastApi<SavedSchemeRecord[]>('/saved-schemes', { accessToken, signal })
}

export function saveSchemeBookmark(
  accessToken: string,
  payload: { scheme_slug: string; scheme_id?: string | null; notes?: string },
) {
  return requestFastApi<SavedSchemeRecord>('/saved-schemes', {
    method: 'POST',
    accessToken,
    body: payload,
  })
}

export function removeSchemeBookmark(accessToken: string, schemeSlug: string) {
  return requestFastApi<null>(`/saved-schemes/${encodeURIComponent(schemeSlug)}`, {
    method: 'DELETE',
    accessToken,
  })
}

export function fetchApplicationProgress(accessToken: string, signal?: AbortSignal) {
  return requestFastApi<ApplicationProgressRecord[]>('/progress', { accessToken, signal })
}

export function upsertApplicationProgress(
  accessToken: string,
  schemeSlug: string,
  payload: {
    scheme_id?: string | null
    status: ApplicationProgressStatus
    checklist_state?: Record<string, boolean>
    notes?: string
  },
) {
  return requestFastApi<ApplicationProgressRecord>(
    `/progress/${encodeURIComponent(schemeSlug)}`,
    {
      method: 'PUT',
      accessToken,
      body: payload,
    },
  )
}

export function fetchAssistantStatus(signal?: AbortSignal) {
  return requestFastApi<AssistantStatusResponse>('/assistant/status', { signal })
}

export function sendAssistantMessage(
  payload: AssistantChatPayload,
  accessToken?: string,
  signal?: AbortSignal,
) {
  return requestFastApi<AssistantChatResponse>('/assistant/chat', {
    method: 'POST',
    body: payload,
    accessToken: accessToken || undefined,
    signal,
  })
}

export function translateBatch(
  payload: TranslateBatchPayload,
  signal?: AbortSignal,
) {
  return requestFastApi<TranslateBatchResponse>('/assistant/translate', {
    method: 'POST',
    body: payload,
    signal,
  })
}

export function fetchDocumentsStatus(signal?: AbortSignal) {
  return requestFastApi<DocumentsStatusResponse>('/documents/status', { signal })
}

export async function analyzeDocumentsUpload(
  formData: FormData,
  accessToken?: string,
  signal?: AbortSignal,
): Promise<ApiEnvelope<DocumentAnalyzeResponse>> {
  const normalizedBase = resolveApiBaseUrl()
  try {
    const response = await fetch(`${normalizedBase}/documents/analyze`, {
      method: 'POST',
      signal,
      headers: {
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: formData,
    })

    if (!response.ok) {
      let detail = `Document analysis failed with status ${response.status}`
      try {
        const errBody = (await response.json()) as { detail?: string }
        if (errBody?.detail) detail = errBody.detail
      } catch {
        // Keep HTTP status fallback
      }
      return {
        ok: false,
        data: null,
        error: detail,
        status: response.status,
        mode: 'connected',
      }
    }

    const data = (await response.json()) as DocumentAnalyzeResponse
    return {
      ok: true,
      data,
      status: response.status,
      mode: 'connected',
    }
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: err instanceof Error ? err.message : 'Unable to reach FastAPI document analyzer',
      mode: 'offline',
    }
  }
}

export function recalculateDocumentReadiness(
  payload: DocumentReadinessPayload,
  accessToken?: string,
  signal?: AbortSignal,
) {
  return requestFastApi<SchemeReadinessResult>('/documents/readiness', {
    method: 'POST',
    body: payload,
    accessToken: accessToken || undefined,
    signal,
  })
}

export function fetchEmailOtpStatus(accessToken: string, signal?: AbortSignal) {
  return requestFastApi<EmailOtpStatusResponse>('/auth/otp/status', {
    accessToken,
    signal,
  })
}

export function requestEmailOtpChallenge(
  accessToken: string,
  payload: { language: SupportedLanguage; force_resend?: boolean },
) {
  return requestFastApi<EmailOtpChallengeIssueResponse>('/auth/otp/challenge', {
    method: 'POST',
    accessToken,
    body: {
      language: payload.language,
      force_resend: Boolean(payload.force_resend),
    },
  })
}

export function verifyEmailOtpCode(
  accessToken: string,
  payload: { challenge_id: string; code: string },
) {
  return requestFastApi<EmailOtpVerifyResponse>('/auth/otp/verify', {
    method: 'POST',
    accessToken,
    body: payload,
  })
}

export function revokeVerifiedOtpSession(accessToken: string) {
  return requestFastApi<null>('/auth/otp/logout-session', {
    method: 'POST',
    accessToken,
  })
}

export function startOptInEnrollment(
  accessToken: string,
  payload: { language: SupportedLanguage; force_resend?: boolean },
) {
  return requestFastApi<EmailOtpChallengeIssueResponse>('/auth/otp/enroll/challenge', {
    method: 'POST',
    accessToken,
    body: {
      language: payload.language,
      force_resend: Boolean(payload.force_resend),
    },
  })
}

export function completeOptInEnrollment(
  accessToken: string,
  payload: { challenge_id: string; code: string },
) {
  return requestFastApi<EmailOtpVerifyResponse>('/auth/otp/enroll/verify', {
    method: 'POST',
    accessToken,
    body: payload,
  })
}

export function updateOtpPreference(accessToken: string, enabled: boolean) {
  return requestFastApi<EmailOtpStatusResponse>('/auth/otp/preference', {
    method: 'PUT',
    accessToken,
    body: { enabled },
  })
}

export function fetchPersonalizedMatches(
  payload: PersonalizedMatchRequest,
  accessToken?: string | null,
  signal?: AbortSignal,
) {
  return requestFastApi<PersonalizedMatchResponse>('/intelligence/match', {
    method: 'POST',
    body: payload,
    accessToken: accessToken || undefined,
    signal,
  })
}

export function compareScholarshipsApi(
  payload: ScholarshipCompareRequest,
  accessToken?: string | null,
  signal?: AbortSignal,
) {
  return requestFastApi<ScholarshipCompareResponse>('/intelligence/compare', {
    method: 'POST',
    body: payload,
    accessToken: accessToken || undefined,
    signal,
  })
}

export function fetchPreparationPlanApi(
  payload: PreparationPlanRequest,
  accessToken?: string | null,
  signal?: AbortSignal,
) {
  return requestFastApi<PreparationPlanResponse>('/intelligence/preparation-plan', {
    method: 'POST',
    body: payload,
    accessToken: accessToken || undefined,
    signal,
  })
}

async function requestFastApiPdfBlob(
  path: string,
  payload: unknown,
  defaultFilename: string,
  accessToken?: string | null,
  signal?: AbortSignal,
): Promise<{ ok: boolean; blob: Blob | null; filename: string; error?: string }> {
  const normalizedBase = resolveApiBaseUrl()
  const normalizedPath = path.startsWith('/') ? path : `/${path}`

  try {
    const response = await fetch(`${normalizedBase}${normalizedPath}`, {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify(payload),
    })

    if (!response.ok) {
      let detail = `Backend responded with status ${response.status}`
      try {
        const errBody = (await response.json()) as { detail?: string }
        if (errBody?.detail) detail = errBody.detail
      } catch {
        // Fallback to HTTP status message
      }
      return { ok: false, blob: null, filename: defaultFilename, error: detail }
    }

    const headerName = response.headers.get('X-Report-Filename')?.trim()
    const disp = response.headers.get('Content-Disposition') || ''
    const cdMatch = disp.match(/filename="?([^"]+)"?/i)
    const filename = headerName || cdMatch?.[1] || defaultFilename
    const blob = await response.blob()
    return { ok: true, blob, filename }
  } catch (err) {
    return {
      ok: false,
      blob: null,
      filename: defaultFilename,
      error: err instanceof Error ? err.message : 'Unable to reach PDF generation service.',
    }
  }
}

export function previewScholarshipReportApi(
  payload: ScholarshipReportRequest,
  accessToken?: string | null,
  signal?: AbortSignal,
) {
  return requestFastApi<ReportPreviewResponse>('/reports/scholarship/preview', {
    method: 'POST',
    body: payload,
    accessToken: accessToken || undefined,
    signal,
  })
}

export function downloadScholarshipReportPdfApi(
  payload: ScholarshipReportRequest,
  accessToken?: string | null,
  signal?: AbortSignal,
) {
  return requestFastApiPdfBlob(
    '/reports/scholarship/pdf',
    payload,
    `janasathi-readiness-${payload.scheme_slug}.pdf`,
    accessToken,
    signal,
  )
}

export function previewComparisonReportApi(
  payload: ComparisonReportRequest,
  accessToken?: string | null,
  signal?: AbortSignal,
) {
  return requestFastApi<ReportPreviewResponse>('/reports/comparison/preview', {
    method: 'POST',
    body: payload,
    accessToken: accessToken || undefined,
    signal,
  })
}

export function downloadComparisonReportPdfApi(
  payload: ComparisonReportRequest,
  accessToken?: string | null,
  signal?: AbortSignal,
) {
  return requestFastApiPdfBlob(
    '/reports/comparison/pdf',
    payload,
    'janasathi-comparison-report.pdf',
    accessToken,
    signal,
  )
}
