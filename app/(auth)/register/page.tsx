'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { authApi } from '@/lib/api'
import AuthCard from '@/components/ui/AuthCard'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'

export default function RegisterPage() {
  const router = useRouter()

  const [form, setForm]         = useState({ name: '', email: '', password: '', confirm: '' })
  const [errors, setErrors]     = useState<Record<string, string>>({})
  const [loading, setLoading]   = useState(false)
  const [apiError, setApiError] = useState('')
  const [success, setSuccess]   = useState(false)

  const validate = () => {
    const e: Record<string, string> = {}
    if (!form.name)                        e.name     = 'Full name is required.'
    if (!form.email)                       e.email    = 'Email is required.'
    if (!form.password)                    e.password = 'Password is required.'
    if (form.password.length < 4)          e.password = 'Password must be at least 4 characters.'
    if (form.password !== form.confirm)    e.confirm  = 'Passwords do not match.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    setLoading(true)
    setApiError('')

    // Directly calls Laravel POST /api/auth/register
    const { data, error } = await authApi.register({
      name:                  form.name,
      email:                 form.email,
      password:              form.password,
      password_confirmation: form.confirm,
    })

    setLoading(false)

    if (error) {
      setApiError(error)
    } else {
      setSuccess(true)
      setTimeout(() => router.push('/login'), 2000)
    }
  }

  if (success) {
    return (
      <AuthCard title="Account created!" subtitle="Redirecting you to login...">
        <div className="text-center py-6">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2">
              <path d="M20 6L9 17l-5-5"/>
            </svg>
          </div>
          <p className="text-gray-600 text-sm">Your account has been created. Taking you to login...</p>
        </div>
      </AuthCard>
    )
  }

  return (
    <AuthCard
      title="Create your account"
      subtitle="Join JokeAI and start generating comedy videos"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">

        {apiError && (
          <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-600">
            {apiError}
          </div>
        )}

        <Input
          label="Full name"
          type="text"
          placeholder="Rahul Sharma"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          error={errors.name}
        />

        <Input
          label="Email address"
          type="email"
          placeholder="you@example.com"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          error={errors.email}
        />

        <Input
          label="Password"
          showToggle
          placeholder="Minimum 4 characters"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          error={errors.password}
        />

        <Input
          label="Confirm password"
          showToggle
          placeholder="Re-enter your password"
          value={form.confirm}
          onChange={(e) => setForm({ ...form, confirm: e.target.value })}
          error={errors.confirm}
        />

        {/* Password strength bar */}
        {form.password && (
          <div className="flex gap-1 -mt-2">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className={`h-1 flex-1 rounded-full transition-all ${
                  form.password.length >= i * 3
                    ? form.password.length >= 12 ? 'bg-emerald-500'
                      : form.password.length >= 4 ? 'bg-yellow-400'
                      : 'bg-red-400'
                    : 'bg-gray-200'
                }`}
              />
            ))}
          </div>
        )}

        <Button type="submit" loading={loading} className="mt-2">
          Create account
        </Button>

        <p className="text-center text-sm text-gray-500 mt-2">
          Already have an account?{' '}
          <Link href="/login" className="text-emerald-600 font-medium hover:text-emerald-700">
            Sign in
          </Link>
        </p>
      </form>
    </AuthCard>
  )
}
