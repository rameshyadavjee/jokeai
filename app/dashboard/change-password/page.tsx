'use client'
import { useState }   from 'react'
import { useSession }  from 'next-auth/react'
import { useRouter }   from 'next/navigation'
import { userApi }     from '@/lib/api'
import Link            from 'next/link'

export default function ChangePasswordPage() {
  const { data: session } = useSession()
  const token             = session?.user?.laravelToken
  const router            = useRouter()

  const [form, setForm]       = useState({
    current_password: '',
    password:         '',
    confirm:          '',
  })
  const [errors, setErrors]   = useState<Record<string, string>>({})
  const [saving, setSaving]   = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [show, setShow]       = useState({ current: false, password: false, confirm: false })

  // ─── Validate ───────────────────────────────────────────────────────────────
  const validate = () => {
    const e: Record<string, string> = {}
    if (!form.current_password)         e.current_password = 'Current password is required.'
    if (!form.password)                 e.password         = 'New password is required.'
    if (form.password.length < 8)       e.password         = 'Password must be at least 8 characters.'
    if (form.password === form.current_password)
                                        e.password         = 'New password must be different from current.'
    if (form.password !== form.confirm) e.confirm          = 'Passwords do not match.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  // ─── Submit ─────────────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate() || !token) return

    setSaving(true)
    setMessage(null)

    const { error } = await userApi.changePassword(token, {
      current_password:      form.current_password,
      password:              form.password,
      password_confirmation: form.confirm,
    })

    setSaving(false)

    if (error) {
      setMessage({ type: 'error', text: error })
    } else {
      setMessage({ type: 'success', text: 'Password changed successfully! Please login again.' })
      // Clear form
      setForm({ current_password: '', password: '', confirm: '' })
      // Redirect to login after 2 seconds (Laravel revokes all tokens)
      setTimeout(() => router.push('/login'), 2000)
    }
  }

  // ─── Password strength ──────────────────────────────────────────────────────
  const strength = form.password.length >= 12 ? 'Strong'
    : form.password.length >= 8  ? 'Good'
    : form.password.length >= 4  ? 'Weak'
    : ''

  const strengthColor = strength === 'Strong' ? 'bg-emerald-500'
    : strength === 'Good'   ? 'bg-yellow-400'
    : strength === 'Weak'   ? 'bg-red-400'
    : 'bg-gray-200'

  const strengthWidth = strength === 'Strong' ? 'w-full'
    : strength === 'Good'   ? 'w-2/3'
    : strength === 'Weak'   ? 'w-1/3'
    : 'w-0'

  return (
    <div className="max-w-lg mx-auto space-y-6">

      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard/profile"
          className="w-9 h-9 flex items-center justify-center rounded-xl border border-gray-200
                     hover:bg-gray-50 transition-colors text-gray-500"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
        </Link>
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Change Password</h1>
          <p className="text-sm text-gray-500">Update your account password</p>
        </div>
      </div>

      {/* Message */}
      {message && (
        <div className={`rounded-xl px-4 py-3 text-sm border flex items-start gap-2 ${
          message.type === 'success'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
            : 'bg-red-50 border-red-200 text-red-600'
        }`}>
          <span className="mt-0.5">{message.type === 'success' ? '✓' : '✕'}</span>
          <span>{message.text}</span>
        </div>
      )}

      {/* Form card */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Current password */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Current Password
            </label>
            <div className="relative">
              <input
                type={show.current ? 'text' : 'password'}
                value={form.current_password}
                onChange={(e) => { setForm({ ...form, current_password: e.target.value }); setErrors({}) }}
                placeholder="Enter current password"
                className={`w-full h-11 px-4 pr-11 rounded-xl border text-sm text-gray-900
                            placeholder:text-gray-400 outline-none transition-all
                            ${errors.current_password
                              ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-50'
                              : 'border-gray-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-50'
                            }`}
              />
              <button
                type="button"
                onClick={() => setShow({ ...show, current: !show.current })}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <EyeIcon open={show.current} />
              </button>
            </div>
            {errors.current_password && (
              <p className="text-xs text-red-500 mt-1">{errors.current_password}</p>
            )}
          </div>

          <div className="border-t border-gray-100" />

          {/* New password */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              New Password
            </label>
            <div className="relative">
              <input
                type={show.password ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => { setForm({ ...form, password: e.target.value }); setErrors({}) }}
                placeholder="Minimum 8 characters"
                className={`w-full h-11 px-4 pr-11 rounded-xl border text-sm text-gray-900
                            placeholder:text-gray-400 outline-none transition-all
                            ${errors.password
                              ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-50'
                              : 'border-gray-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-50'
                            }`}
              />
              <button
                type="button"
                onClick={() => setShow({ ...show, password: !show.password })}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <EyeIcon open={show.password} />
              </button>
            </div>
            {errors.password && (
              <p className="text-xs text-red-500 mt-1">{errors.password}</p>
            )}

            {/* Strength bar */}
            {form.password && (
              <div className="mt-2">
                <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full transition-all duration-300 ${strengthColor} ${strengthWidth}`} />
                </div>
                <p className={`text-xs mt-1 ${
                  strength === 'Strong' ? 'text-emerald-600' :
                  strength === 'Good'   ? 'text-yellow-600'  :
                  'text-red-500'
                }`}>
                  {strength} password
                </p>
              </div>
            )}
          </div>

          {/* Confirm password */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Confirm New Password
            </label>
            <div className="relative">
              <input
                type={show.confirm ? 'text' : 'password'}
                value={form.confirm}
                onChange={(e) => { setForm({ ...form, confirm: e.target.value }); setErrors({}) }}
                placeholder="Re-enter new password"
                className={`w-full h-11 px-4 pr-11 rounded-xl border text-sm text-gray-900
                            placeholder:text-gray-400 outline-none transition-all
                            ${errors.confirm
                              ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-50'
                              : form.confirm && form.confirm === form.password
                                ? 'border-emerald-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-50'
                                : 'border-gray-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-50'
                            }`}
              />
              <button
                type="button"
                onClick={() => setShow({ ...show, confirm: !show.confirm })}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {form.confirm && form.confirm === form.password ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                ) : (
                  <EyeIcon open={show.confirm} />
                )}
              </button>
            </div>
            {errors.confirm && (
              <p className="text-xs text-red-500 mt-1">{errors.confirm}</p>
            )}
          </div>

          {/* Password rules */}
          <div className="bg-gray-50 rounded-xl p-4 space-y-2">
            <p className="text-xs font-medium text-gray-500 mb-2">Password requirements:</p>
            {[
              { rule: 'At least 8 characters',       met: form.password.length >= 8             },
              { rule: 'Different from current',       met: form.password !== form.current_password && form.password.length > 0 },
              { rule: 'Passwords match',              met: form.password === form.confirm && form.confirm.length > 0           },
            ].map((r) => (
              <div key={r.rule} className="flex items-center gap-2">
                <div className={`w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 ${
                  r.met ? 'bg-emerald-500' : 'bg-gray-200'
                }`}>
                  {r.met && (
                    <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3">
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                  )}
                </div>
                <span className={`text-xs ${r.met ? 'text-emerald-700' : 'text-gray-400'}`}>{r.rule}</span>
              </div>
            ))}
          </div>

          {/* Submit button */}
          <button
            type="submit"
            disabled={saving}
            className="w-full h-11 bg-emerald-600 text-white rounded-xl text-sm font-medium
                       hover:bg-emerald-700 transition-colors disabled:opacity-60
                       flex items-center justify-center gap-2"
          >
            {saving ? (
              <>
                <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                </svg>
                Updating...
              </>
            ) : 'Update Password'}
          </button>

        </form>
      </div>

      {/* Info note */}
      <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 flex gap-3">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="2" className="flex-shrink-0 mt-0.5">
          <circle cx="12" cy="12" r="10"/>
          <line x1="12" y1="8"  x2="12" y2="12"/>
          <line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
        <p className="text-xs text-amber-700 leading-relaxed">
          After changing your password you will be logged out of all devices and redirected to the login page.
        </p>
      </div>

    </div>
  )
}

// ─── Eye Icon ─────────────────────────────────────────────────────────────────

function EyeIcon({ open }: { open: boolean }) {
  return open ? (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94"/>
      <path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19"/>
      <line x1="1" y1="1" x2="23" y2="23"/>
    </svg>
  ) : (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
      <circle cx="12" cy="12" r="3"/>
    </svg>
  )
}
