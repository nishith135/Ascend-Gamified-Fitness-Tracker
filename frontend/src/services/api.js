/**
 * API service layer — handles all communication with the Django REST backend.
 * Manages JWT token storage, auto-refresh, and request/response handling.
 */

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';
const SESSION_KEY = 'ascend.session';
const REFRESH_LOCK = 'ascend.refresh';

function uniqueId() {
  // Local coordination labels only. Authentication still uses the server's JWTs.
  return window.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
}

async function withRefreshLock(work) {
  if (navigator.locks?.request) return navigator.locks.request(REFRESH_LOCK, () => work(() => true));

  // Older browsers: a short lease lets another tab recover if the owner closes.
  const owner = uniqueId();
  while (true) {
    const current = localStorage.getItem(REFRESH_LOCK);
    if (!current || !(Number(current.split(':')[0]) > Date.now())) {
      let lease = `${Date.now() + 15000}:${owner}`;
      localStorage.setItem(REFRESH_LOCK, lease);
      if (localStorage.getItem(REFRESH_LOCK) === lease) {
        let active = true;
        const heartbeat = setInterval(() => {
          if (!active) return;
          if (localStorage.getItem(REFRESH_LOCK) === lease) {
            lease = `${Date.now() + 15000}:${owner}`;
            localStorage.setItem(REFRESH_LOCK, lease);
          }
        }, 5000);
        let timeoutId;
        const timeout = new Promise((resolve) => {
          timeoutId = setTimeout(() => {
            active = false;
            resolve(false);
          }, 30000);
        });
        try {
          return await Promise.race([work(() => active), timeout]);
        } finally {
          active = false;
          clearTimeout(timeoutId);
          clearInterval(heartbeat);
          if (localStorage.getItem(REFRESH_LOCK) === lease) localStorage.removeItem(REFRESH_LOCK);
        }
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}

function newSession(id) {
  return { id, refreshPromise: null, refreshGeneration: 0, refreshKinds: new Map() };
}

class ApiService {
  constructor() {
    this.accessToken = localStorage.getItem('access_token');
    this.refreshToken = localStorage.getItem('refresh_token');
    this.session = newSession(localStorage.getItem(SESSION_KEY));
  }

  setTokens(access, refresh) {
    // Login changes identity. Rotating a token must keep that identity stable.
    this.session = newSession(uniqueId());
    localStorage.setItem(SESSION_KEY, this.session.id);
    this.storeTokens(access, refresh);
  }

  isCurrentSession(session) {
    return session === this.session && session.id === localStorage.getItem(SESSION_KEY) &&
      Boolean(this.accessToken && localStorage.getItem('access_token'));
  }

  ownsStoredTokens(session) {
    return this.isCurrentSession(session) &&
      this.accessToken === localStorage.getItem('access_token') &&
      this.refreshToken === localStorage.getItem('refresh_token');
  }

  storeTokens(access, refresh) {
    this.accessToken = access;
    this.refreshToken = refresh;
    localStorage.setItem('access_token', access);
    localStorage.setItem('refresh_token', refresh);
  }

  clearTokens({ explicitLogout = false } = {}) {
    // A user can end their whole login. A failed request only owns its exact pair.
    if (explicitLogout ? this.isCurrentSession(this.session) : this.ownsStoredTokens(this.session)) {
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
    }
    this.session = newSession(null);
    this.accessToken = null;
    this.refreshToken = null;
  }

  async request(endpoint, options = {}) {
    const url = `${API_BASE}${endpoint}`;
    const { session, accessToken } = this;
    const { refreshGeneration } = session;
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (accessToken && this.isCurrentSession(session)) {
      headers['Authorization'] = `Bearer ${accessToken}`;
    }

    let response = await fetch(url, {
      ...options,
      headers,
    });

    let recoverySteps = 0;
    let generationUsed = refreshGeneration;
    let canRefreshCurrentGeneration = false;
    while (response.status === 401 && recoverySteps < 4 &&
      this.isCurrentSession(session) && this.refreshToken) {
      recoverySteps += 1;

      // A late 401 can first reuse credentials already refreshed by a peer.
      if (session.refreshGeneration !== generationUsed) {
        generationUsed = session.refreshGeneration;
        canRefreshCurrentGeneration = session.refreshKinds.get(generationUsed) === true;
      } else {
        // Once a refreshed/adopted token has also failed, avoid an unbounded loop.
        if (recoverySteps > 1 && !canRefreshCurrentGeneration) break;
        if (!session.refreshPromise) {
          session.refreshPromise = withRefreshLock((isLeaseActive) =>
            this.tryRefreshToken(session, isLeaseActive)).finally(() => {
            session.refreshPromise = null;
          });
        }
        const refreshResult = await session.refreshPromise;
        if (!refreshResult.ok || !this.isCurrentSession(session)) break;
        generationUsed = session.refreshGeneration;
        canRefreshCurrentGeneration = refreshResult.adopted;
      }

      response = await fetch(url, {
        ...options,
        headers: { ...headers, Authorization: `Bearer ${this.accessToken}` },
      });
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const error = new Error(errorData.detail || 'Request failed');
      error.status = response.status;
      error.data = errorData;
      throw error;
    }

    // Handle 204 No Content
    if (response.status === 204) return null;

    return response.json();
  }

  async tryRefreshToken(session, isLeaseActive = () => true) {
    if (!this.isCurrentSession(session) || !isLeaseActive()) return { ok: false, adopted: false };
    // Recheck inside the lock. A peer may have already rotated this pair.
    const access = localStorage.getItem('access_token');
    const refresh = localStorage.getItem('refresh_token');
    if (!access || !refresh) return { ok: false, adopted: false };
    if (access !== this.accessToken || refresh !== this.refreshToken) {
      this.accessToken = access;
      this.refreshToken = refresh;
      session.refreshGeneration += 1;
      session.refreshKinds.set(session.refreshGeneration, true);
      return { ok: true, adopted: true };
    }
    try {
      const response = await fetch(`${API_BASE}/auth/token/refresh/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh }),
      });

      if (response.ok) {
        const data = await response.json();
        const rotated = data.refresh || refresh;
        if (isLeaseActive() && this.ownsStoredTokens(session) && typeof data.access === 'string' && data.access &&
            typeof rotated === 'string') {
          this.storeTokens(data.access, rotated);
          session.refreshGeneration += 1;
          session.refreshKinds.set(session.refreshGeneration, false);
          return { ok: true, adopted: false };
        }
      }
    } catch {
      // Network and parsing failures follow the same path as a rejected refresh.
    }
    if (!isLeaseActive()) return { ok: false, adopted: false };
    if (this.ownsStoredTokens(session)) {
      this.clearTokens();
    }
    return { ok: false, adopted: false };
  }

  // ─── Auth ──────────────────────────────────────────────────────────────

  async register(data) {
    const result = await this.request('/auth/register/', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    this.setTokens(result.tokens.access, result.tokens.refresh);
    return result;
  }

  async login(username, password) {
    const result = await this.request('/auth/login/', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    this.setTokens(result.access, result.refresh);
    return result;
  }

  revokeRefreshToken(refresh, access) {
    if (!refresh) return;
    return Promise.resolve(fetch(`${API_BASE}/auth/logout/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(access ? { Authorization: `Bearer ${access}` } : {}),
      },
      body: JSON.stringify({ refresh }),
    })).catch(() => undefined);
  }

  logout() {
    const refresh = this.refreshToken;
    const access = this.accessToken;
    this.clearTokens({ explicitLogout: true });
    // Local sign-out is immediate; server revocation is best effort.
    void this.revokeRefreshToken(refresh, access);
  }

  async getProfile() {
    return this.request('/auth/me/');
  }

  async updateProfile(data) {
    return this.request('/auth/me/', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  // ─── Exercises ─────────────────────────────────────────────────────────

  async getExercises(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/exercises/${query ? '?' + query : ''}`);
  }

  async getExercise(id) {
    return this.request(`/exercises/${id}/`);
  }

  // ─── Templates ─────────────────────────────────────────────────────────

  async getTemplates() {
    return this.request('/workouts/templates/');
  }

  async getTemplate(id) {
    return this.request(`/workouts/templates/${id}/`);
  }

  async createTemplate(data) {
    return this.request('/workouts/templates/', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateTemplate(id, data) {
    return this.request(`/workouts/templates/${id}/`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteTemplate(id) {
    return this.request(`/workouts/templates/${id}/`, {
      method: 'DELETE',
    });
  }

  // ─── Sessions ──────────────────────────────────────────────────────────

  async getSessions(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/workouts/sessions/${query ? '?' + query : ''}`);
  }

  async getSession(id) {
    return this.request(`/workouts/sessions/${id}/`);
  }

  async startSession(data) {
    return this.request('/workouts/sessions/', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async finishSession(id, data = {}) {
    return this.request(`/workouts/sessions/${id}/finish/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  // ─── Set Logs ──────────────────────────────────────────────────────────

  async addSet(sessionId, data) {
    return this.request(`/workouts/sessions/${sessionId}/sets/`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async removeSet(sessionId, setId) {
    return this.request(`/workouts/sessions/${sessionId}/sets/${setId}/`, {
      method: 'DELETE',
    });
  }

  // ─── Dashboard ─────────────────────────────────────────────────────────

  async getDashboardStats() {
    return this.request('/workouts/dashboard/');
  }

  // ─── Gamification ──────────────────────────────────────────────────────

  async getTodayQuests() {
    return this.request('/gamification/quests/today/');
  }

  async completeQuest(id) {
    return this.request(`/gamification/quests/${id}/complete/`, {
      method: 'POST',
    });
  }

  async getAchievements() {
    return this.request('/gamification/achievements/');
  }

  // ─── AI Features ───────────────────────────────────────────────────────────

  /**
   * Parse a natural-language workout description into structured set data.
   * @param {string} text  e.g. "3 sets bench press 80kg 10 reps"
   * @returns {{ exercises: Array<{ exercise_name: string, sets: Array<{ reps, weight_kg, duration_seconds }> }> }}
   */
  async parseWorkout(text) {
    return this.request('/ai/parse-workout/', {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
  }

  /**
   * Generate AI-written Solo Leveling-style quest copy tailored to the user's stats.
   * @returns {{ quests: Array<{ title, description, flavor, xp_reward }> }}
   */
  async generateQuests() {
    return this.request('/ai/quest-generate/', {
      method: 'POST',
    });
  }

  /**
   * Send a message to the AI Coach and get a reply.
   * The caller maintains message history in state and passes the full array each time.
   * @param {Array<{ role: 'user'|'assistant', content: string }>} messages
   * @returns {{ reply: string, tools_used: string[] }}
   */
  async chatCoach(messages) {
    return this.request('/ai/coach/', {
      method: 'POST',
      body: JSON.stringify({ messages }),
    });
  }

  // ─── Nutrition (Mana & Fuel) ───────────────────────────────────────────────

  async getTodayNutrition() {
    return this.request('/nutrition/today/');
  }

  async getDayNutrition(dateStr) {
    const param = dateStr ? `?date=${encodeURIComponent(dateStr)}` : '';
    return this.request(`/nutrition/day/${param}`);
  }

  async updateTodayNutrition(data) {
    return this.request('/nutrition/today/', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async searchFoods(query, limit = 20) {
    return this.request(`/nutrition/foods/search/?q=${encodeURIComponent(query)}&limit=${limit}`);
  }

  async createFoodEntry(entryData) {
    return this.logFoodEntry(entryData);
  }

  async logFoodEntry(entryData) {
    return this.request('/nutrition/entries/', {
      method: 'POST',
      body: JSON.stringify(entryData),
    });
  }

  async updateFoodEntry(id, updateData) {
    return this.request(`/nutrition/entries/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(updateData),
    });
  }

  async deleteFoodEntry(id) {
    return this.request(`/nutrition/entries/${id}/`, {
      method: 'DELETE',
    });
  }

  async addCustomFood(foodData) {
    return this.request('/nutrition/foods/custom/', {
      method: 'POST',
      body: JSON.stringify(foodData),
    });
  }

  async logWater(waterMlDelta, dateStr) {
    return this.request('/nutrition/water/', {
      method: 'POST',
      body: JSON.stringify({ water_ml_delta: waterMlDelta, date: dateStr }),
    });
  }

  async quickLogNutrition(deltas) {
    return this.request('/nutrition/quick-add/', {
      method: 'POST',
      body: JSON.stringify(deltas),
    });
  }

  async getNutritionHistory(days = 7) {
    return this.request(`/nutrition/history/?days=${days}`);
  }

  // ─── Social & Guild ────────────────────────────────────────────────────────

  async getLeaderboard(scope = 'global', timeframe = 'weekly') {
    return this.request(`/social/leaderboard/?scope=${scope}&timeframe=${timeframe}`);
  }

  async getFriends() {
    return this.request('/social/friends/');
  }

  async sendFriendRequest(username) {
    return this.request('/social/friends/request/', {
      method: 'POST',
      body: JSON.stringify({ username }),
    });
  }

  async respondFriendRequest(friendshipId, action) {
    return this.request('/social/friends/respond/', {
      method: 'POST',
      body: JSON.stringify({ friendship_id: friendshipId, action }),
    });
  }

  async removeFriend(userId) {
    return this.request(`/social/friends/${userId}/`, {
      method: 'DELETE',
    });
  }

  async searchUsers(query) {
    return this.request(`/social/users/search/?q=${encodeURIComponent(query)}`);
  }
}

const api = new ApiService();
export default api;
