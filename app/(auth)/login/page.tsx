'use client'
import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import AuthCard from '@/components/ui/AuthCard'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'

export default function LoginPage() {
  const router = useRouter()

  const [form, setForm]         = useState({ email: 'ramesh.yadav@canpac.in', password: '1111' })
  const [errors, setErrors]     = useState<Record<string, string>>({})
  const [loading, setLoading]   = useState(false)
  const [apiError, setApiError] = useState('')

  const validate = () => {
    const e: Record<string, string> = {}
    if (!form.email)    e.email    = 'Email is required.'
    if (!form.password) e.password = 'Password is required.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    setLoading(true)
    setApiError('')

    // NextAuth calls Laravel POST /api/auth/login internally
    const result = await signIn('credentials', {
      email:    form.email,
      password: form.password,
      redirect: false,
    })

    setLoading(false)

    if (result?.error) {
      setApiError(result.error)
    } else {
      router.push('/dashboard')
    }
  }

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Sign in to your JokeAI account"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">

        {apiError && (
          <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-600">
            {apiError}
          </div>
        )}

        <Input
          label="Email address"
          type="email"
          placeholder="you@example.com"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          error={errors.email}
        />

        <div className="flex flex-col gap-1.5">
          <Input
            label="Password"
            showToggle
            placeholder="Enter your password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            error={errors.password}
          />
          <div className="flex justify-end">
            <Link
              href="/forgot-password"
              className="text-xs text-emerald-600 hover:text-emerald-700 font-medium"
            >
              Forgot password?
            </Link>
          </div>
        </div>

        <Button type="submit" loading={loading} className="mt-2">
          Sign in
        </Button>

        <p className="text-center text-sm text-gray-500 mt-2">
          Don&apos;t have an account?{' '}
          <Link href="/register" className="text-emerald-600 font-medium hover:text-emerald-700">
            Create one
          </Link>
        </p>
      </form>
    </AuthCard>
  )
}
