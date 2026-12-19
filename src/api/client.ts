import { translate } from '../i18n';
import type {
  AppUser, Assessment, ClassRoom, CreateAssessmentInput, CreateClassInput, CreateStudentInput,
  AiApiKey, AiKeyTestResult, NotificationList, OcrExamResult, Role, StudentImportInput, StudentImportPreview, StudentImportResult, Student, Submission, UpdateAssessmentInput,
  AssessmentShareInfo, CopyAssessmentInput, SharedAssessmentSummary, SharedAssessmentView, StaffMember, UpdateClassInput,
  AssessmentAnalytics, AssessmentPage, ClassAnalytics, StudentPage, SubmissionPage, UserPage, AiSuggestion, AiSuggestionResult, ReviewAnnotations,
  Approval, AuthConfig, GoogleLoginResult, ProfileInput, RegisterInput, RegisterResult,
  BlogPost, BlogPostInput, BlogPostSummary, ContactMessage, ContactMessageInput, SiteContent, UploadedAsset,
  AdminBlogComment, BlogComment, BlogCommentInput,
} from '../types';

export interface BootstrapData {
  classes: ClassRoom[];
  students: Student[];
  assessments: Assessment[];
  submissions: Submission[];
}

export const TOKEN_KEY = 'eduassess_token';
/** Fired when the API rejects the saved sign-in (expired or revoked), so the app can show the login page. */
export const SESSION_EXPIRED_EVENT = 'eduassess:session-expired';
/** Why the session ended (e.g. the account was locked), shown once on the login page. */
export const SIGN_OUT_NOTICE_KEY = 'eduassess_signout_notice';

/** An API error in the user's language (see src/i18n/vi-server.ts), with the reason when the server gives one. */
function errorText(payload: { message?: unknown; error?: unknown; reason?: unknown } | null, status: number) {
  const raw = payload?.message || payload?.error || `HTTP ${status}`;
  const text = Array.isArray(raw) ? raw.map(m => translate(String(m))).join(', ') : translate(String(raw));
  return typeof payload?.reason === 'string' && payload.reason ? `${text}. ${translate('Lý do: {reason}', { reason: payload.reason })}` : text;
}

/**
 * The sign-in token lives in localStorage so every tab and a reopened browser stay signed in until it
 * expires (AUTH_TOKEN_TTL on the server, 7 days by default). Storage can be blocked (private mode,
 * strict settings); then the token is kept for this page only.
 */
let memoryToken: string | null = null;
export const authToken = {
  get: () => {
    try { return localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY); } catch { return memoryToken; }
  },
  set: (token: string) => {
    memoryToken = token;
    try { localStorage.setItem(TOKEN_KEY, token); sessionStorage.removeItem(TOKEN_KEY); } catch { /* memory only */ }
  },
  clear: () => {
    memoryToken = null;
    try { localStorage.removeItem(TOKEN_KEY); sessionStorage.removeItem(TOKEN_KEY); } catch { /* nothing stored */ }
  },
};

/** Query string from filters; empty values and "all" are left out. */
export function queryString(params: Record<string, string | number | undefined | null>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '' || value === 'all') continue;
    search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}
type PageParams = Record<string, string | number | undefined | null>;

export async function apiRequest<T>(path: string, method = 'GET', body?: unknown, signal?: AbortSignal): Promise<T> {
  const token = authToken.get();
  const response = await fetch(`/api/${path}`, {
    method,
    headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  });
  const payload = await response.json().catch(() => null);
  // A saved sign-in that the server no longer accepts: forget it and go back to the login page.
  const message = response.ok ? '' : errorText(payload, response.status);
  if (response.status === 401 && token && path !== 'auth/login' && path !== 'auth/google') {
    authToken.clear();
    // Locked while signed in: the login page says why.
    if (payload?.reason !== undefined || payload?.message === 'Your account has been locked') {
      try { sessionStorage.setItem(SIGN_OUT_NOTICE_KEY, message); } catch { /* not shown */ }
    }
    window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
  }
  if (!response.ok) throw new Error(message);
  return payload as T;
}

/** Downloads a file from the API (with the session token) and hands it to the browser as a save. */
export async function downloadFile(path: string, fallbackName: string) {
  const token = authToken.get();
  const response = await fetch(`/api/${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!response.ok) throw new Error(`Không tải được tệp (HTTP ${response.status})`);
  const name = /filename="([^"]+)"/.exec(response.headers.get('Content-Disposition') || '')?.[1] || fallbackName;
  const url = URL.createObjectURL(await response.blob());
  const link = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Public website and its editor. */
export const siteApi = {
  content: () => apiRequest<SiteContent>('site'),
  posts: (limit?: number) => apiRequest<BlogPostSummary[]>(`site/posts${limit ? `?limit=${limit}` : ''}`),
  post: (slug: string) => apiRequest<BlogPost>(`site/posts/${encodeURIComponent(slug)}`),
  contact: (data: ContactMessageInput) => apiRequest<{ success: boolean }>('site/contact', 'POST', data),
  recordView: (slug: string) => apiRequest<{ views: number }>(`site/posts/${encodeURIComponent(slug)}/view`, 'POST'),
  comments: (slug: string) => apiRequest<BlogComment[]>(`site/posts/${encodeURIComponent(slug)}/comments`),
  /** Signed in: the comment goes under the account's name. */
  addComment: (slug: string, data: BlogCommentInput) =>
    apiRequest<BlogComment | { success: true }>(`site/posts/${encodeURIComponent(slug)}/comments${authToken.get() ? '/me' : ''}`, 'POST', data),

  saveContent: (content: SiteContent) => apiRequest<SiteContent>('site/admin/content', 'PUT', { sections: content.sections }),
  adminPosts: () => apiRequest<BlogPostSummary[]>('site/admin/posts'),
  adminPost: (id: string) => apiRequest<BlogPost>(`site/admin/posts/${encodeURIComponent(id)}`),
  createPost: () => apiRequest<BlogPost>('site/admin/posts', 'POST'),
  savePost: (id: string, data: BlogPostInput) => apiRequest<BlogPost>(`site/admin/posts/${encodeURIComponent(id)}`, 'PUT', data),
  deletePost: (id: string) => apiRequest<{ success: boolean }>(`site/admin/posts/${encodeURIComponent(id)}`, 'DELETE'),
  uploadImage: (mime: string, data: string) => apiRequest<UploadedAsset>('site/admin/assets', 'POST', { mime, data }),
  messages: () => apiRequest<ContactMessage[]>('site/admin/messages'),
  markMessage: (id: string, read: boolean) => apiRequest<{ success: boolean }>(`site/admin/messages/${encodeURIComponent(id)}`, 'PATCH', { read }),
  deleteMessage: (id: string) => apiRequest<{ success: boolean }>(`site/admin/messages/${encodeURIComponent(id)}`, 'DELETE'),
  adminComments: () => apiRequest<AdminBlogComment[]>('site/admin/comments'),
  hideComment: (id: string, hidden: boolean) => apiRequest<{ success: boolean }>(`site/admin/comments/${encodeURIComponent(id)}`, 'PATCH', { hidden }),
  deleteComment: (id: string) => apiRequest<{ success: boolean }>(`site/admin/comments/${encodeURIComponent(id)}`, 'DELETE'),
};

export const eduApi = {
  login: (email: string, password: string) => apiRequest<{ accessToken: string; user: AppUser }>('auth/login', 'POST', { email, password }),
  me: () => apiRequest<AppUser>('auth/me'),
  authConfig: () => apiRequest<AuthConfig>('auth/config'),
  googleLogin: (credential: string) => apiRequest<GoogleLoginResult>('auth/google', 'POST', { credential }),
  updateProfile: (data: ProfileInput) => apiRequest<AppUser>('auth/profile', 'PATCH', data),
  register: (data: RegisterInput) => apiRequest<RegisterResult>('auth/register', 'POST', data),
  changeOwnPassword: (currentPassword: string, newPassword: string) => apiRequest<AppUser>('auth/password', 'PATCH', { currentPassword, newPassword }),

  users: () => apiRequest<AppUser[]>('admin/users'),
  createUser: (data: { email: string; name: string; role: Role; password: string; studentId?: string | null }) => apiRequest<AppUser>('admin/users', 'POST', data),
  updateUser: (id: string, data: Partial<Pick<AppUser, 'email' | 'name' | 'role' | 'studentId' | 'active'>>) => apiRequest<AppUser>(`admin/users/${id}`, 'PATCH', data),
  setLock: (id: string, locked: boolean, reason?: string) => apiRequest<AppUser>(`admin/users/${id}/lock`, 'PATCH', { locked, ...(reason ? { reason } : {}) }),
  setApproval: (id: string, approval: Exclude<Approval, 'pending'>, role?: Role) => apiRequest<AppUser>(`admin/users/${id}/approval`, 'PATCH', { approval, ...(role ? { role } : {}) }),
  resetPassword: (id: string, password: string) => apiRequest<{ success: boolean }>(`admin/users/${id}/password`, 'PATCH', { password }),

  /** One request for every role; the server scopes the data to the signed-in user. */
  bootstrap: () => apiRequest<BootstrapData>('bootstrap'),
  // Paged lists: filtering, counting and paging happen on the server.
  submission: (id: string) => apiRequest<Submission>(`submissions/${encodeURIComponent(id)}`),
  submissionPage: (params: PageParams, signal?: AbortSignal) => apiRequest<SubmissionPage>(`submissions/page${queryString(params)}`, 'GET', undefined, signal),
  assessmentPage: (params: PageParams, signal?: AbortSignal) => apiRequest<AssessmentPage>(`assessments/page${queryString(params)}`, 'GET', undefined, signal),
  studentPage: (params: PageParams, signal?: AbortSignal) => apiRequest<StudentPage>(`students/page${queryString(params)}`, 'GET', undefined, signal),
  userPage: (params: PageParams, signal?: AbortSignal) => apiRequest<UserPage>(`admin/users/page${queryString(params)}`, 'GET', undefined, signal),
  assessmentAnalytics: (id: string, classId?: string, signal?: AbortSignal) =>
    apiRequest<AssessmentAnalytics>(`analytics/assessments/${encodeURIComponent(id)}${queryString({ classId })}`, 'GET', undefined, signal),
  // Saved AI review suggestions for an assessment (classId narrows to one class).
  suggestions: (assessmentId: string, classId?: string, signal?: AbortSignal) =>
    apiRequest<AiSuggestion[]>(`analytics/assessments/${encodeURIComponent(assessmentId)}/suggestions${queryString({ classId })}`, 'GET', undefined, signal),
  suggest: (assessmentId: string, classId?: string) =>
    apiRequest<AiSuggestionResult>(`analytics/assessments/${encodeURIComponent(assessmentId)}/suggestions${queryString({ classId })}`, 'POST'),
  deleteSuggestion: (id: string) => apiRequest<{ id: string }>(`analytics/suggestions/${encodeURIComponent(id)}`, 'DELETE'),
  classAnalytics: (classId: string, params: PageParams, signal?: AbortSignal) =>
    apiRequest<ClassAnalytics>(`analytics/classes/${encodeURIComponent(classId)}${queryString(params)}`, 'GET', undefined, signal),

  createClass: (data: CreateClassInput) => apiRequest<ClassRoom>('classes', 'POST', data),
  updateClass: (id: string, data: UpdateClassInput) => apiRequest<ClassRoom>(`classes/${encodeURIComponent(id)}`, 'PATCH', data),
  /** `withStudents` also removes the class's students, their submissions and accounts. */
  deleteClass: (id: string, withStudents = false) =>
    apiRequest<{ id: string; deletedStudents: number }>(`classes/${encodeURIComponent(id)}${withStudents ? '?students=delete' : ''}`, 'DELETE'),
  staff: () => apiRequest<StaffMember[]>('staff'),
  createStudent: (data: CreateStudentInput) => apiRequest<Student>('students', 'POST', data),
  updateStudent: (id: string, data: Partial<CreateStudentInput>) => apiRequest<Student>(`students/${encodeURIComponent(id)}`, 'PATCH', data),
  deleteStudents: (ids: string[]) => apiRequest<{ deleted: number }>('students/bulk-delete', 'POST', { ids }),
  moveStudents: (ids: string[], classId: string) => apiRequest<{ moved: number }>('students/bulk-move', 'POST', { ids, classId }),
  downloadStudentTemplate: () => downloadFile('students/import/template', 'mau-danh-sach-hoc-sinh.xlsx'),
  previewStudentImport: (classId: string, fileBase64: string, createAccounts: boolean) =>
    apiRequest<StudentImportPreview>('students/import/preview', 'POST', { classId, fileBase64, createAccounts }),
  importStudents: (classId: string, rows: (StudentImportInput & { row?: number })[], createAccounts: boolean) =>
    apiRequest<StudentImportResult>('students/import', 'POST', { classId, rows, createAccounts }),
  createAssessment: (data: CreateAssessmentInput) => apiRequest<Assessment>('assessments', 'POST', data),
  updateAssessment: (id: string, data: UpdateAssessmentInput) => apiRequest<Assessment>(`assessments/${id}`, 'PATCH', data),
  deleteAssessment: (id: string) => apiRequest<{ id: string }>(`assessments/${id}`, 'DELETE'),
  // Review screen: the user's own highlights and notes
  reviewAnnotations: (id: string) => apiRequest<ReviewAnnotations>(`assessments/${encodeURIComponent(id)}/annotations`),
  saveReviewAnnotations: (id: string, data: ReviewAnnotations) =>
    apiRequest<ReviewAnnotations>(`assessments/${encodeURIComponent(id)}/annotations`, 'PUT', { highlights: data.highlights, notes: data.notes, drawings: data.drawings ?? [] }),
  // Sharing between teachers
  assessmentShares: (id: string) => apiRequest<AssessmentShareInfo>(`assessments/${encodeURIComponent(id)}/shares`),
  shareAssessment: (id: string, userIds: string[]) => apiRequest<AssessmentShareInfo>(`assessments/${encodeURIComponent(id)}/shares`, 'POST', { userIds }),
  unshareAssessment: (id: string, userId: string) => apiRequest<AssessmentShareInfo>(`assessments/${encodeURIComponent(id)}/shares/${encodeURIComponent(userId)}`, 'DELETE'),
  createShareLink: (id: string) => apiRequest<AssessmentShareInfo>(`assessments/${encodeURIComponent(id)}/share-link`, 'POST'),
  revokeShareLink: (id: string) => apiRequest<AssessmentShareInfo>(`assessments/${encodeURIComponent(id)}/share-link`, 'DELETE'),
  sharedWithMe: () => apiRequest<SharedAssessmentSummary[]>('assessments/shared-with-me'),
  openShared: (key: string) => apiRequest<SharedAssessmentView>(`assessments/shared/${encodeURIComponent(key)}`),
  copyShared: (key: string, data: CopyAssessmentInput) => apiRequest<Assessment>(`assessments/shared/${encodeURIComponent(key)}/copy`, 'POST', data),

  /** `retry`: a second go at the questions got wrong; the answers merge into the earlier submission. */
  submit: (assessmentId: string, answers: Record<string, string>, timeSpentSeconds: number, retry = false) =>
    apiRequest<Submission>('submissions', 'POST', { assessmentId, answers, timeSpentSeconds, retry }),
  /** A picture or recording for a question (teachers); served from the returned url without sign-in. */
  uploadMedia: (mime: string, data: string) => apiRequest<UploadedAsset>('media', 'POST', { mime, data }),
  review: (id: string, finalScore: number, teacherFeedback: string, questionScores?: Record<string, number>) =>
    apiRequest<Submission>(`submissions/${id}/review`, 'PATCH', { finalScore, teacherFeedback, questionScores }),

  aiKeys: () => apiRequest<{ keys: AiApiKey[]; models: string[] }>('admin/ai-keys'),
  createAiKey: (label: string, key: string) => apiRequest<AiApiKey>('admin/ai-keys', 'POST', { label, key }),
  updateAiKey: (id: string, data: { label?: string; key?: string; active?: boolean }) => apiRequest<AiApiKey>(`admin/ai-keys/${encodeURIComponent(id)}`, 'PATCH', data),
  deleteAiKey: (id: string) => apiRequest<{ id: string }>(`admin/ai-keys/${encodeURIComponent(id)}`, 'DELETE'),
  reorderAiKeys: (ids: string[]) => apiRequest<AiApiKey[]>('admin/ai-keys/order', 'PUT', { ids }),
  testAiKey: async (id: string): Promise<AiKeyTestResult> => {
    const result = await apiRequest<AiKeyTestResult>(`admin/ai-keys/${encodeURIComponent(id)}/test`, 'POST');
    // The server sends a fixed sentence; show it in the user's language with the variable parts appended.
    const extra = result.model ? ` (model ${result.model})` : result.detail ? ` ${result.detail}` : '';
    return { ...result, message: translate(result.message) + extra };
  },

  notifications: () => apiRequest<NotificationList>('notifications'),
  markNotificationRead: (id: string) => apiRequest<{ id: string }>(`notifications/${encodeURIComponent(id)}/read`, 'PATCH'),
  markAllNotificationsRead: () => apiRequest<{ success: boolean }>('notifications/read-all', 'PATCH'),

  ocr: (body: { rawText?: string; imageBase64?: string; mimeType?: string; examTitle?: string; gradeLevel?: string; level?: 'THCS' | 'THPT' }, signal?: AbortSignal) =>
    apiRequest<OcrExamResult>('ocr-exam', 'POST', body, signal),
  feedback: (body: unknown) => apiRequest<{ success: boolean; feedback: string }>('generate-feedback', 'POST', body),
  analysis: (body: unknown) => apiRequest<{ success: boolean; analysis: string }>('analyze-exam-gap', 'POST', body),
};
