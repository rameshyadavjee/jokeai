'use client'
import { useState } from 'react'
import Link from 'next/link'
import { authApi } from '@/lib/api'
import AuthCard from '@/components/ui/AuthCard'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'

export default function ForgotPasswordPage() {
  const [email, setEmail]         = useState('')
  const [error, setError]         = useState('')
  const [loading, setLoading]     = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) { setError('Email is required.'); return }

    setLoading(true)
    setError('')

    // Calls Laravel POST /api/auth/forgot-password
    const { error: apiError } = await authApi.forgotPassword({ email })

    setLoading(false)

    if (apiError) {
      setError(apiError)
    } else {
      setSubmitted(true)
    }
  }

  if (submitted) {
    return (
      <AuthCard title="Check your email" subtitle="We've sent a password reset link">
        <div className="text-center py-4">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
              <polyline points="22,6 12,13 2,6"/>
            </svg>
          </div>
          <p className="text-gray-600 text-sm mb-1">We sent a reset link to</p>
          <p className="font-medium text-gray-900 text-sm mb-6">{email}</p>
          <p className="text-gray-400 text-xs mb-6">Didn't receive it? Check your spam folder.</p>
          <Button variant="outline" onClick={() => setSubmitted(false)}>
            Try a different email
          </Button>
        </div>
        <p className="text-center text-sm text-gray-500 mt-4">
          <Link href="/login" className="text-emerald-600 font-medium hover:text-emerald-700">
            ← Back to login
          </Link>
        </p>
      </AuthCard>
    )
  }

  return (
    <AuthCard
      title="Forgot password?"
      subtitle="Enter your email and we'll send you a reset link"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          label="Email address"
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => { setEmail(e.target.value); setError('') }}
          error={error}
        />

        <Button type="submit" loading={loading} className="mt-2">
          Send reset link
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
