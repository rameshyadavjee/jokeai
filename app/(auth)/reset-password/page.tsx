'use client'
import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { authApi } from '@/lib/api'
import AuthCard from '@/components/ui/AuthCard'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'

export default function ResetPasswordPage() {
  const router       = useRouter()
  const searchParams = useSearchParams()

  const token = searchParams.get('token') || ''
  const email = searchParams.get('email') || ''

  const [form, setForm]         = useState({ password: '', confirm: '' })
  const [errors, setErrors]     = useState<Record<string, string>>({})
  const [loading, setLoading]   = useState(false)
  const [apiError, setApiError] = useState('')
  const [success, setSuccess]   = useState(false)

  useEffect(() => {
    if (!token || !email) {
      setApiError('Invalid reset link. Please request a new one.')
    }
  }, [token, email])

  const validate = () => {
    const e: Record<string, string> = {}
    if (!form.password)                  e.password = 'Password is required.'
    if (form.password.length < 8)        e.password = 'Password must be at least 8 characters.'
    if (form.password !== form.confirm)  e.confirm  = 'Passwords do not match.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    setLoading(true)
    setApiError('')

    // Calls Laravel POST /api/auth/reset-password
    const { error } = await authApi.resetPassword({
      email,
      token,
      password:              form.password,
      password_confirmation: form.confirm,
    })

    setLoading(false)

    if (error) {
      setApiError(error)
    } else {
      setSuccess(true)
      setTimeout(() => router.push('/login'), 2500)
    }
  }

  if (success) {
    return (
      <AuthCard title="Password reset!" subtitle="You can now login with your new password">
        <div className="text-center py-6">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2">
              <path d="M20 6L9 17l-5-5"/>
            </svg>
          </div>
          <p className="text-gray-600 text-sm">Redirecting you to login...</p>
        </div>
      </AuthCard>
    )
  }

  return (
    <AuthCard
      title="Set new password"
      subtitle="Choose a strong password for your account"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">

        {apiError && (
          <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-600">
            {apiError}
            {(!token || !email) && (
              <Link href="/forgot-password" className="block mt-1 font-medium underline">
                Request new reset link →
              </Link>
            )}
          </div>
        )}

        <Input
          label="New password"
          showToggle
          placeholder="Minimum 8 characters"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          error={errors.password}
          disabled={!token || !email}
        />

        <Input
          label="Confirm new password"
          showToggle
          placeholder="Re-enter new password"
          value={form.confirm}
          onChange={(e) => setForm({ ...form, confirm: e.target.value })}
          error={errors.confirm}
          disabled={!token || !email}
        />

        <Button
          type="submit"
          loading={loading}
          disabled={!token || !email}
          className="mt-2"
        >
          Reset password
        </Button>

        <p className="text-center text-sm text-gray-500 mt-2">
          <Link href="/login" className="text-emerald-600 font-medium hover:text-emerald-700">
            ← Back to login
          </Link>
        </p>
      </form>
    </AuthCard>
  )
}
