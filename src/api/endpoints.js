import api from "./client";

// Auth & User
export const authApi = {
  checkEmail: (data) => api.post("/auth/check-email", data),
  register: (data) => api.post("/auth/register", data),
  login: (data) => api.post("/auth/login", data),
  refresh: () => api.post("/auth/refresh"),
  logout: () => api.post("/auth/logout"),
  forgotPassword: (data) => api.post("/auth/forgot-password", data),
  resetPassword: (data) => api.post("/auth/reset-password", data),
  verifyResetToken: (token) => api.get(`/auth/reset-password/verify/${token}`),
  getMe: () => api.get("/users/me"),
  updateProfile: (data) => api.put("/users/profile", data),
  updateFeatures: (data) => api.put("/users/features", data),
  updateSocialSettings: (data) => api.put("/users/me/social-settings", data),
  activateStreakFreeze: (data) => api.post("/users/me/streak-freeze", data || {}),
  uploadAvatar: (data) =>
    data instanceof FormData
      ? api.post("/users/avatar", data, {
          headers: { "Content-Type": "multipart/form-data" },
        })
      : api.post("/users/avatar", data),
  removeAvatar: () => api.delete("/users/avatar"),
};

// Groups
export const groupApi = {
  create: (data) => api.post("/groups", data),
  join: (data) => api.post("/groups/join", data),
  getInvitePreview: (code) => api.get(`/groups/invite/${code}`),
  getMyGroups: () => api.get("/groups/mine"),
  getById: (id) => api.get(`/groups/${id}`),
  update: (id, data) => api.put(`/groups/${id}`, data),
  getMembers: (id) => api.get(`/groups/${id}/members`),
  getMemberProfile: (groupId, userId) => api.get(`/groups/${groupId}/members/${userId}/profile`),
  regenerateInvite: (id) => api.post(`/groups/${id}/invite/regenerate`),
  leave: (id) => api.post(`/groups/${id}/leave`),
  removeMember: (groupId, userId) => api.delete(`/groups/${groupId}/members/${userId}`),
  getDashboard: (id) => api.get(`/groups/${id}/dashboard`),
  getLeaderboard: (id, period = "week") => api.get(`/groups/${id}/leaderboard?period=${period}`),
  createChallenge: (id, data) => api.post(`/groups/${id}/challenges`, data),
  getChallenges: (id) => api.get(`/groups/${id}/challenges`),
  getChallengeTemplates: (id) => api.get(`/groups/${id}/challenges/templates`),
  selectWeeklyTemplate: (id, templateKey) =>
    api.post(`/groups/${id}/challenges/weekly`, { templateKey }),
  getFeed: (id, cursor = null, limit = 15) =>
    api.get(`/groups/${id}/feed`, { params: { ...(cursor ? { cursor } : {}), limit } }),
  reactFeedEvent: (eventId, emoji) => api.post(`/feed/${eventId}/react`, { emoji }),
  getTodayStatus: (id) => api.get(`/groups/${id}/today-status`),
  nudgeMember: (id, targetUserId, message = "") =>
    api.post(`/groups/${id}/nudge`, { targetUserId, message }),
};

// Diet & Daily Tracker
export const dietApi = {
  createPlan: (data) => api.post("/diet", data),
  getMyPlans: () => api.get("/diet/my-plans"),
  getPlanById: (id) => api.get(`/diet/${id}`),
  updatePlan: (id, data) => api.put(`/diet/${id}`, data),
  deletePlan: (id) => api.delete(`/diet/${id}`),
  activatePlan: (id) => api.post(`/diet/${id}/activate`),
  duplicateDay: (id, data) => api.post(`/diet/${id}/duplicate-day`, data),
  getTodayPlannedMeals: () => api.get("/diet/today"),
  getOrCreateMealLog: (date) => api.post("/meals/log", { date }),
  updateMealStatus: (logId, data) => api.patch(`/meals/log/${logId}`, data),
  getMealHistory: (params) => api.get("/meals/history", { params }),
  getMyDashboard: () => api.get("/dashboard/me"),
  aiEstimateMeal: (data) => api.post("/meals/ai-estimate", data),
  aiQuickLogMeal: (data) => api.post("/meals/ai-quick-log", data),
};

// Workouts
export const workoutApi = {
  // Plans & Templates
  createPlan: (data) => api.post("/workouts", data),
  getMyPlans: () => api.get("/workouts/my-plans"),
  updatePlan: (id, data) => api.put(`/workouts/${id}`, data),
  deletePlan: (id) => api.delete(`/workouts/${id}`),
  duplicatePlan: (id) => api.post(`/workouts/${id}/duplicate`),
  activatePlan: (id) => api.post(`/workouts/${id}/activate`),
  getTemplates: () => api.get("/workouts/templates"),
  applyTemplate: (data) => api.post("/workouts/templates/apply", data),

  // Exercise Library
  getExercises: (params) => api.get("/workouts/exercises", { params }),
  getExerciseFilters: () => api.get("/workouts/exercises/filters"),
  getExerciseById: (idOrSlug) => api.get(`/workouts/exercises/${idOrSlug}`),
  getExercisePreviousPerformance: (identifier) =>
    api.get(`/workouts/exercises/${encodeURIComponent(identifier)}/previous-performance`),
  getExerciseHistory: (identifier) =>
    api.get(`/workouts/exercises/${encodeURIComponent(identifier)}/history`),
  getProgressionRule: (identifier) =>
    api.get(`/workouts/progression-rule/${encodeURIComponent(identifier)}`),
  upsertProgressionRule: (identifier, data) =>
    api.put(`/workouts/progression-rule/${encodeURIComponent(identifier)}`, data),
  getIntentions: (params) => api.get("/workouts/intentions", { params }),
  resolveIntention: (id, data) => api.post(`/workouts/intentions/${id}/resolve`, data),
  toggleFavoriteExercise: (id) => api.post(`/workouts/exercises/${id}/favorite`),
  createCustomExercise: (data) => api.post("/workouts/exercises/custom", data),

  // Dashboard & Today
  getDashboard: () => api.get("/workouts/dashboard"),
  getToday: () => api.get("/workouts/today"),
  getPreviousDayExercises: (params) => api.get("/workouts/previous-day-exercises", { params }),
  getSquadTodayPlans: (params) => api.get("/workouts/squad-today-plans", { params }),

  // Live Workout Sessions & Tracker
  getActiveSession: () => api.get("/workouts/sessions/active"),
  startSession: (data) => api.post("/workouts/sessions/start", data),
  liveSaveSession: (id, data) => api.put(`/workouts/sessions/${id}/live-save`, data),
  finishSession: (id, data) => api.post(`/workouts/sessions/${id}/finish`, data),
  cancelSession: (id) => api.post(`/workouts/sessions/${id}/cancel`),
  shareSession: (id, data) => api.post(`/workouts/sessions/${id}/share`, data),

  // History, Sessions & Analytics
  getHistory: (params) => api.get("/workouts/sessions/history", { params }),
  getCompletedSessions: () => api.get("/workouts/sessions/completed-list"),
  getSessionById: (id) => api.get(`/workouts/sessions/${id}`),
  updateCompletedSession: (id, data) => api.put(`/workouts/sessions/${id}`, data),
  deleteCompletedSession: (id) => api.delete(`/workouts/sessions/${id}`),
  getAnalytics: () => api.get("/workouts/analytics"),
  getMuscleMap: (params) => api.get("/workouts/analytics/muscle-map", { params }),
  getStrengthProgression: (params) => api.get("/workouts/analytics/strength-progression", { params }),
  getActivityHeatmap: (params) => api.get("/workouts/analytics/activity-heatmap", { params }),
  getRecords: () => api.get("/workouts/records"),

  // Legacy (Preserved)
  saveSession: (data) => api.post("/workouts/sessions", data),
  updateSession: (id, data) => api.patch(`/workouts/sessions/${id}`, data),
  markAttendance: (data) => api.post("/workouts/attendance", data),
};

// Collaborative Squad Workout Logging & Approvals
export const squadWorkoutApi = {
  getEligibleMembers: (params) => api.get("/squad-workouts/eligible-members", { params }),
  submitBatch: (data) => api.post("/squad-workouts/submit", data),
  getPending: (params) => api.get("/squad-workouts/pending", { params }),
  getSent: (params) => api.get("/squad-workouts/sent", { params }),
  getActivity: (params) => api.get("/squad-workouts/activity", { params }),
  getSubmissionById: (id) => api.get(`/squad-workouts/submissions/${id}`),
  accept: (id, data) => api.post(`/squad-workouts/submissions/${id}/accept`, data),
  reject: (id, data) => api.post(`/squad-workouts/submissions/${id}/reject`, data),
  cancel: (id) => api.post(`/squad-workouts/submissions/${id}/cancel`),
};

// Water & Body Progress & Weight
export const progressApi = {
  addWater: (data) => api.post("/water", data),
  getTodayWater: () => api.get("/water/today"),
  getWaterHistory: () => api.get("/water/history"),
  deleteWaterEntry: (id) => api.delete(`/water/entries/${id}`),
  updateWaterTarget: (data) => api.put("/water/target", data),
  saveMetrics: (data) => api.post("/progress/metrics", data),
  uploadPhoto: (data) => api.post("/progress/photo", data),
  getProgressHistory: (period = "month") => api.get(`/progress/history?period=${period}`),
  getAllHistory: (params) => api.get("/progress/all-history", { params }),
  // Weight tracking
  upsertWeight: (data) => api.put("/progress/weight", data),
  getWeightLogs: (params) => api.get("/progress/weight", { params }),
  getWeightSummary: (range = "30d") => api.get(`/progress/weight/summary?range=${range}`),
  deleteWeightLog: (id) => api.delete(`/progress/weight/${id}`),
};

export const weightApi = {
  upsertWeight: (data) => api.put("/progress/weight", data),
  getWeightLogs: (params) => api.get("/progress/weight", { params }),
  getWeightSummary: (range = "30d") => api.get(`/progress/weight/summary?range=${range}`),
  deleteWeightLog: (id) => api.delete(`/progress/weight/${id}`),
};

// Weekly Body Measurements
export const measurementApi = {
  upsertMeasurements: (data) => api.put("/progress/measurements", data),
  getMeasurements: (params) => api.get("/progress/measurements", { params }),
  getSummary: (range = "12w") => api.get(`/progress/measurements/summary?range=${range}`),
  deleteMeasurement: (id) => api.delete(`/progress/measurements/${id}`),
};

// Daily Diet Chart & Tick-off API
export const mealChartApi = {
  getDayChart: (date) => api.get(`/meals/day?date=${date}`),
  saveDayChart: (date, data) => api.put(`/meals/day?date=${date}`, data),
  updateItem: (data) => api.patch("/meals/day/items", data),
  updateMeal: (data) => api.patch("/meals/day/meals", data),
  addUnplannedItem: (data) => api.post("/meals/day/items", data),
  getUserExtras: () => api.get("/meals/extras"),
  copyChart: (data) => api.post("/meals/day/copy", data),
  getSummary: (range = "7d") => api.get(`/meals/summary?range=${range}`),
  getTemplates: () => api.get("/diet/templates"),
  saveTemplate: (data) => api.post("/diet/templates", data),
  deleteTemplate: (id) => api.delete(`/diet/templates/${id}`),
};

// Social, Badges & In-App Notifications
export const socialApi = {
  joinChallenge: (id) => api.post(`/challenges/${id}/join`),
  getChallengeDetails: (id) => api.get(`/challenges/${id}`),
  getMyBadges: () => api.get("/users/me/badges"),
  getNotifications: (params) => api.get("/notifications", { params }),
  markNotificationRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllNotificationsRead: () => api.patch("/notifications/read-all"),
  deleteNotification: (id) => api.delete(`/notifications/${id}`),
  clearReadNotifications: () => api.delete("/notifications"),
  getPreferences: () => api.get("/notifications/preferences"),
  updateReminderPreferences: (data) => api.put("/notifications/preferences", data),
};

// Centralized Notification API
export const notificationApi = {
  getNotifications: (params) => api.get("/notifications", { params }),
  markAsRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllAsRead: () => api.patch("/notifications/read-all"),
  deleteNotification: (id) => api.delete(`/notifications/${id}`),
  clearRead: () => api.delete("/notifications"),
  getPreferences: () => api.get("/notifications/preferences"),
  updatePreferences: (data) => api.put("/notifications/preferences", data),
};

// Native Device Push Registrations (Phase 5: Android & iOS FCM / APNs)
export const deviceApi = {
  registerDevice: (data) => api.post("/devices/register", data),
  unregisterDevice: (data) => api.post("/devices/unregister", data),
  sendTest: () => api.post("/devices/test"),
};

// Weekly Targets & Pace Tracking
export const weeklyTargetApi = {
  getWeekly: (week) => api.get("/targets/weekly", { params: week ? { week } : {} }),
  upsertWeekly: (data) => api.put("/targets/weekly", data),
  updateDefaults: (data) => api.put("/targets/defaults", data),
  getHistory: (weeks = 12) => api.get("/targets/history", { params: { weeks } }),
  suggest: () => api.get("/targets/suggest"),
};

// Smart In-App Reminders
export const reminderApi = {
  getSettings: () => api.get("/reminders/settings"),
  updateSettings: (data) => api.put("/reminders/settings", data),
  snooze: (data) => api.post("/reminders/snooze", data),
  skip: (data) => api.post("/reminders/skip", data),
  getDue: () => api.get("/reminders/due"),
  sendTest: () => api.post("/reminders/test"),
};

// Bi-Weekly Progress Photo Sets (Front, Side, Back relaxed)
export const photoSetApi = {
  listSets: (params) => api.get("/progress/photo-sets", { params }),
  getCurrent: () => api.get("/progress/photo-sets/current"),
  uploadPosePhoto: (formData, onUploadProgress) =>
    api.put("/progress/photo-sets/current/photo", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress,
    }),
  deletePosePhoto: (setId, pose) => api.delete(`/progress/photo-sets/${setId}/photo/${pose}`),
  deleteSet: (setId) => api.delete(`/progress/photo-sets/${setId}`),
  updateVisibility: (setId, visibility) =>
    api.put(`/progress/photo-sets/${setId}/visibility`, { visibility }),
  updateAnchor: (anchorDate) =>
    api.put("/progress/photo-sets/anchor", { anchorDate }),
  getGroupShared: (groupId) => api.get(`/groups/${groupId}/shared-photos`),
};

// Web Push Notifications (Phase 4)
export const pushApi = {
  getVapidKey: () => api.get("/push/vapid-key"),
  subscribe: (payload) => api.post("/push/subscribe", payload),
  unsubscribe: (payload) => api.post("/push/unsubscribe", payload || {}),
  sendTest: () => api.post("/push/test"),
};

// Sunday Weekly Recap Story Card (Phase 6)
export const recapApi = {
  getWeeklyRecap: (weekStart = null) =>
    api.get("/recap/weekly", { params: weekStart ? { weekStart } : {} }),
};

// Squad Moments Social Network Experience
export const momentApi = {
  getMoments: (groupId, params = {}) =>
    api.get(`/groups/${groupId}/moments`, { params }),
  getById: (groupId, momentId) =>
    api.get(`/groups/${groupId}/moments/${momentId}`),
  create: (groupId, formData, onUploadProgress) =>
    api.post(`/groups/${groupId}/moments`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress,
    }),
  update: (groupId, momentId, data) =>
    api.put(`/groups/${groupId}/moments/${momentId}`, data),
  delete: (groupId, momentId) =>
    api.delete(`/groups/${groupId}/moments/${momentId}`),
  react: (groupId, momentId, emoji) =>
    api.post(`/groups/${groupId}/moments/${momentId}/react`, { emoji }),
  getComments: (groupId, momentId, params = {}) =>
    api.get(`/groups/${groupId}/moments/${momentId}/comments`, { params }),
  addComment: (groupId, momentId, text) =>
    api.post(`/groups/${groupId}/moments/${momentId}/comments`, { text }),
  deleteComment: (groupId, momentId, commentId) =>
    api.delete(`/groups/${groupId}/moments/${momentId}/comments/${commentId}`),
};

// Real-Time Squad Chat
export const chatApi = {
  getSquads: () => api.get("/chat/squads"),
  getMessages: (squadId, params = {}) => api.get(`/chat/squads/${squadId}/messages`, { params }),
  sendMessage: (squadId, data) => api.post(`/chat/squads/${squadId}/messages`, data),
  editMessage: (messageId, data) => api.patch(`/chat/messages/${messageId}`, data),
  deleteMessage: (messageId) => api.delete(`/chat/messages/${messageId}`),
  toggleReaction: (messageId, emoji) => api.post(`/chat/messages/${messageId}/reactions`, { emoji }),
  markSquadAsRead: (squadId) => api.post(`/chat/squads/${squadId}/read`),
  getUnreadCounts: () => api.get("/chat/unread-counts"),
  getSquadInfo: (squadId) => api.get(`/chat/squads/${squadId}/info`),
};

// Sleep & Recovery Tracking
export const sleepApi = {
  getDashboard: (params = {}) => api.get("/sleep/dashboard", { params }),
  getHistory: (params = {}) => api.get("/sleep/history", { params }),
  getAnalytics: (params = {}) => api.get("/sleep/analytics", { params }),
  logSleep: (data) => api.post("/sleep", data),
  updateSleep: (id, data) => api.put(`/sleep/${id}`, data),
  deleteSleep: (id) => api.delete(`/sleep/${id}`),
};

// AI Voice Assistant & Hands-Free Controller
export const voiceApi = {
  sendMessage: (data) => api.post("/voice/assistant/message", data),
  confirmAction: (data) => api.post("/voice/assistant/confirm", data),
  getHistory: () => api.get("/voice/assistant/history"),
  clearHistory: () => api.delete("/voice/assistant/history"),
  getSettings: () => api.get("/voice/assistant/settings"),
  updateSettings: (data) => api.patch("/voice/assistant/settings", data),
};

// AI-Powered Daily Skin Care Routine Tracker
export const skinApi = {
  getProfile: () => api.get("/skin/profile"),
  updateProfile: (data) => api.put("/skin/profile", data),
  getRoutines: () => api.get("/skin/routines"),
  createRoutine: (data) => api.post("/skin/routines", data),
  importJson: (data) => api.post("/skin/routines/import-json", data),
  updateRoutine: (id, data) => api.put(`/skin/routines/${id}`, data),
  toggleRoutineActive: (id) => api.patch(`/skin/routines/${id}/toggle-active`),
  reorderSteps: (id, stepIds) => api.put(`/skin/routines/${id}/reorder-steps`, { stepIds }),
  deleteRoutine: (id) => api.delete(`/skin/routines/${id}`),
  getDay: (date) => api.get("/skin/day", { params: date ? { date } : {} }),
  updateStepStatus: (data) => api.post("/skin/day/step-status", data),
  updateRoutineStatus: (data) => api.post("/skin/day/routine-status", data),
  updateNotes: (data) => api.put("/skin/day/notes", data),
  getCalendarMonth: (month) => api.get("/skin/history/calendar", { params: month ? { month } : {} }),
  getAnalytics: () => api.get("/skin/analytics"),
  generateAiRoutine: (data) => api.post("/skin/ai/generate-routine", data),
  applyAiRoutine: (data) => api.post("/skin/ai/apply-generated", data),
  askAssistant: (data) => api.post("/skin/ai/assistant", data),
};

// AI-Powered Daily Hair Care Routine Tracker
export const hairApi = {
  getProfile: () => api.get("/hair/profile"),
  updateProfile: (data) => api.put("/hair/profile", data),
  getRoutines: () => api.get("/hair/routines"),
  createRoutine: (data) => api.post("/hair/routines", data),
  importJson: (data) => api.post("/hair/routines/import-json", data),
  updateRoutine: (id, data) => api.put(`/hair/routines/${id}`, data),
  toggleRoutineActive: (id) => api.patch(`/hair/routines/${id}/toggle-active`),
  reorderSteps: (id, stepIds) => api.put(`/hair/routines/${id}/reorder-steps`, { stepIds }),
  deleteRoutine: (id) => api.delete(`/hair/routines/${id}`),
  getDay: (date) => api.get("/hair/day", { params: date ? { date } : {} }),
  updateStepStatus: (data) => api.post("/hair/day/step-status", data),
  updateRoutineStatus: (data) => api.post("/hair/day/routine-status", data),
  updateNotes: (data) => api.put("/hair/day/notes", data),
  getCalendarMonth: (month) => api.get("/hair/history/calendar", { params: month ? { month } : {} }),
  getAnalytics: () => api.get("/hair/analytics"),
  generateAiRoutine: (data) => api.post("/hair/ai/generate-routine", data),
  applyAiRoutine: (data) => api.post("/hair/ai/apply-generated", data),
  askAssistant: (data) => api.post("/hair/ai/assistant", data),
};

// Wardrobe & Laundry Management Module
export const wardrobeApi = {
  getDashboard: () => api.get("/wardrobe/dashboard"),
  getAnalytics: () => api.get("/wardrobe/analytics"),
  listItems: (params = {}) => api.get("/wardrobe/items", { params }),
  createItem: (formData) =>
    api.post("/wardrobe/items", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  getItem: (id) => api.get(`/wardrobe/items/${id}`),
  updateItem: (id, data) =>
    data instanceof FormData
      ? api.patch(`/wardrobe/items/${id}`, data, {
          headers: { "Content-Type": "multipart/form-data" },
        })
      : api.patch(`/wardrobe/items/${id}`, data),
  deleteItem: (id) => api.delete(`/wardrobe/items/${id}`),
  getWearLogs: (params = {}) => api.get("/wardrobe/wear", { params }),
  logWear: (data) => api.post("/wardrobe/wear", data),
  updateWearLog: (id, data) => api.patch(`/wardrobe/wear/${id}`, data),
  deleteWearLog: (id) => api.delete(`/wardrobe/wear/${id}`),
  getLaundry: () => api.get("/wardrobe/laundry"),
  updateLaundryStatus: (itemId, data) => api.patch(`/wardrobe/laundry/${itemId}/status`, data),
  bulkUpdateLaundry: (data) => api.post("/wardrobe/laundry/bulk", data),
  getLaundryHistory: (params = {}) => api.get("/wardrobe/laundry/history", { params }),
  listOutfits: (params = {}) => api.get("/wardrobe/outfits", { params }),
  createOutfit: (data) => api.post("/wardrobe/outfits", data),
  getOutfit: (id) => api.get(`/wardrobe/outfits/${id}`),
  updateOutfit: (id, data) => api.patch(`/wardrobe/outfits/${id}`, data),
  deleteOutfit: (id) => api.delete(`/wardrobe/outfits/${id}`),
  getAiSuggestions: (data) => api.post("/wardrobe/ai/suggest", data),
};
