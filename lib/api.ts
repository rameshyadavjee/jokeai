// lib/api.ts
// Central HTTP client that talks to your Laravel backend

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api'

// ─── Core fetch wrapper ───────────────────────────────────────────────────────

async function request<T = any>(
  endpoint: string,
  options: RequestInit = {},
  token?: string
): Promise<{ data: T | null; error: string | null }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    ...(options.headers as Record<string, string>),
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  try {
    const res = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    })

    const json = await res.json()

    if (!res.ok) {
      // Laravel validation errors come in json.errors (object)
      // General errors come in json.message (string)
      const errorMsg =
        json.message ||
        (json.errors ? Object.values(json.errors).flat().join(' ') : 'Something went wrong.')

      return { data: null, error: errorMsg }
    }

    return { data: json, error: null }

  } catch (err) {
    console.error(`API Error [${endpoint}]:`, err)
    return { data: null, error: 'Cannot connect to server. Please try again.' }
  }
}

// ─── Auth API ─────────────────────────────────────────────────────────────────

export const authApi = {

  // POST /api/auth/register
  register: (payload: { name: string; email: string; password: string; password_confirmation: string }) =>
    request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // POST /api/auth/login  → returns { token, user }
  login: (payload: { email: string; password: string }) =>
    request<{ token: string; user: LaravelUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // POST /api/auth/forgot-password
  forgotPassword: (payload: { email: string }) =>
    request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // POST /api/auth/reset-password
  resetPassword: (payload: { email: string; token: string; password: string; password_confirmation: string }) =>
    request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // POST /api/auth/logout
  logout: (token: string) =>
    request('/auth/logout', { method: 'POST' }, token),

  // GET /api/auth/me
  me: (token: string) =>
    request<{ user: LaravelUser }>('/auth/me', { method: 'GET' }, token),
}

// ─── Jokes API ────────────────────────────────────────────────────────────────

export const jokesApi = {

  // GET /api/jokes
  list: (token: string, page = 1) =>
    request(`/jokes?page=${page}`, { method: 'GET' }, token),

  // POST /api/jokes/generate
  generate: (token: string, topic: string) =>
    request('/jokes/generate', {
      method: 'POST',
      body: JSON.stringify({ topic }),
    }, token),

  // GET /api/jokes/stats
  stats: (token: string) =>
    request('/jokes/stats', { method: 'GET' }, token),

  // ✅ GET /api/jokes/:id  ← ADD THIS
  show: (token: string, jokeId: number) =>
    request(`/jokes/${jokeId}`, { method: 'GET' }, token),

  // POST /api/jokes/:id/generate-video
  generateVideo: (token: string, jokeId: number) =>
    request(`/jokes/${jokeId}/generate-video`, { method: 'POST' }, token),

  // DELETE /api/jokes/:id
  delete: (token: string, jokeId: number) =>
    request(`/jokes/${jokeId}`, { method: 'DELETE' }, token),
}


// ─── Plans API ────────────────────────────────────────────────────────────────

export const plansApi = {
  // GET /api/plans  (public — no token needed)
  list: () =>
    request<{ plans: Plan[] }>('/plans', { method: 'GET' }),
}

// ─── Updated Subscription API ─────────────────────────────────────────────────

export const subscriptionApi = {

  status: (token: string) =>
    request('/subscription/status', { method: 'GET' }, token),

  // ✅ Now requires plan_id
  createOrder: (token: string, planId: number) =>
    request('/subscription/order', {
      method: 'POST',
      body: JSON.stringify({ plan_id: planId }),
    }, token),

  verifyPayment: (token: string, payload: {
    razorpay_order_id: string
    razorpay_payment_id: string
    razorpay_signature: string
  }) =>
    request('/subscription/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    }, token),

  cancel: (token: string) =>
    request('/subscription/cancel', { method: 'POST' }, token),
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Plan {
  id: number
  name: string
  slug: string
  joke_limit: number
  price: number
  price_paise: number
  description: string
}

export interface SubscriptionStatus {
  id: number
  status: string
  plan: Plan
  amount: number
  jokes_limit: number
  jokes_used: number
  jokes_carried_over: number
  jokes_remaining: number
  total_available: number
  usage_percentage: number
  is_limit_reached: boolean
  starts_at: string
  ends_at: string
  is_active: boolean
}

// ─── User API ─────────────────────────────────────────────────────────────────

export const userApi = {

  // GET /api/user/profile
  profile: (token: string) =>
    request('/user/profile', { method: 'GET' }, token),

  // PUT /api/user/profile
  updateProfile: (token: string, payload: { name?: string; email?: string }) =>
    request('/user/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }, token),

  // PUT /api/user/change-password
  changePassword: (token: string, payload: {
    current_password: string
    password: string
    password_confirmation: string
  }) =>
    request('/user/change-password', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }, token),
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface LaravelUser {
  id: number
  name: string
  email: string
  avatar: string | null
  is_verified: boolean
  has_subscription: boolean
  created_at: string
}
