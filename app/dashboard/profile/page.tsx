'use client'
import { useState, useEffect, useRef } from 'react'
import { useSession, signOut }          from 'next-auth/react'
import { userApi }                      from '@/lib/api'
import { getAvatarUrl }                 from '@/lib/avatar'
import Avatar                           from '@/components/ui/Avatar'
import Link                             from 'next/link'

export default function ProfilePage() {
  const { data: session, update } = useSession()
  const token                     = session?.user?.laravelToken

  const [profile, setProfile]             = useState({ name: '', email: '' })
  const [avatarPath, setAvatarPath]       = useState<string | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [loading, setLoading]             = useState(true)
  const [saving, setSaving]               = useState(false)
  const [avatarUploading, setAvatarUploading] = useState(false)
  const [message, setMessage]             = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [errors, setErrors]               = useState<Record<string, string>>({})
  const fileInputRef                      = useRef<HTMLInputElement>(null)

  // ─── Load profile from Laravel ─────────────────────────────────────────────
  useEffect(() => {
    if (!token) return
    userApi.profile(token).then(({ data }) => {
      if (data?.user) {
        setProfile({ name: data.user.name, email: data.user.email })
        setAvatarPath(data.user.avatar || null)
      }
      setLoading(false)
    })
  }, [token])

  // ─── Validate form ─────────────────────────────────────────────────────────
  const validate = () => {
    const e: Record<string, string> = {}
    if (!profile.name.trim())  e.name  = 'Name is required.'
    if (!profile.email.trim()) e.email = 'Email is required.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)) e.email = 'Enter a valid email.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  // ─── Save profile ──────────────────────────────────────────────────────────
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate() || !token) return

    setSaving(true)
    setMessage(null)

    const { error } = await userApi.updateProfile(token, {
      name:  profile.name,
      email: profile.email,
    })

    setSaving(false)

    if (error) {
      setMessage({ type: 'error', text: error })
    } else {
      setMessage({ type: 'success', text: 'Profile updated successfully!' })
      await update({ name: profile.name })
    }
  }

  // ─── Upload avatar ─────────────────────────────────────────────────────────
  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !token) return

    if (!['image/jpeg', 'image/png', 'image/jpg'].includes(file.type)) {
      setMessage({ type: 'error', text: 'Only JPG and PNG images are allowed.' })
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setMessage({ type: 'error', text: 'Image must be less than 2MB.' })
      return
    }

    // Show instant local preview
    const reader     = new FileReader()
    reader.onload    = (ev) => setAvatarPreview(ev.target?.result as string)
    reader.readAsDataURL(file)

    setAvatarUploading(true)
    setMessage(null)

    const formData = new FormData()
    formData.append('avatar', file)

    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/user/avatar`,
      {
        method:  'POST',
        headers: { Authorization: `Bearer ${token}` },
        body:    formData,
      }
    )

    const data = await res.json()
    setAvatarUploading(false)

    if (!res.ok) {
      setMessage({ type: 'error', text: data.message || 'Avatar upload failed.' })
      setAvatarPreview(null) // revert preview on error
    } else {
      // ✅ Save the path returned by Laravel
      setAvatarPath(data.avatar)
      setAvatarPreview(null) // clear local preview — use server path now
      setMessage({ type: 'success', text: 'Profile photo updated!' })
    }
  }

  // The URL to display — local preview takes priority while uploading
  const displayAvatar = avatarPreview || getAvatarUrl(avatarPath)

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-white rounded-2xl border border-gray-100 p-6 animate-pulse">
            <div className="h-4 bg-gray-100 rounded w-1/4 mb-4"/>
            <div className="h-10 bg-gray-100 rounded"/>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">

      {/* Header */}
      <div>
        <h1 className="text-xl font-semibold text-gray-900">My Profile</h1>
        <p className="text-sm text-gray-500 mt-1">Manage your account information</p>
      </div>

      {/* Message */}
      {message && (
        <div className={`rounded-xl px-4 py-3 text-sm border flex items-center gap-2 ${
          message.type === 'success'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
            : 'bg-red-50 border-red-200 text-red-600'
        }`}>
          {message.type === 'success' ? '✓' : '✕'} {message.text}
        </div>
      )}

      {/* Avatar card */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <h2 className="text-sm font-semibold text-gray-700 mb-5">Profile Photo</h2>

        <div className="flex items-center gap-5">
          {/* ✅ Avatar circle — shows uploaded image or initials */}
          <div className="relative flex-shrink-0">
            <div className="w-20 h-20 rounded-full bg-emerald-600 flex items-center justify-center overflow-hidden">
              {displayAvatar ? (
                <img
                  src={displayAvatar}
                  alt="Profile"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    ;(e.target as HTMLImageElement).style.display = 'none'
                  }}
                />
              ) : (
                <span className="text-white text-2xl font-semibold">
                  {profile.name
                    ? profile.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
                    : 'U'
                  }
                </span>
              )}
            </div>

            {/* Camera button overlay */}
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={avatarUploading}
              className="absolute -bottom-1 -right-1 w-7 h-7 bg-emerald-600 rounded-full
                         flex items-center justify-center hover:bg-emerald-700 transition-colors
                         border-2 border-white disabled:opacity-60"
            >
              {avatarUploading ? (
                <svg className="animate-spin w-3.5 h-3.5 text-white" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                </svg>
              ) : (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
                  <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/>
                  <circle cx="12" cy="13" r="4"/>
                </svg>
              )}
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/jpg"
              className="hidden"
              onChange={handleAvatarChange}
            />
          </div>

          <div>
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={avatarUploading}
              className="text-sm font-medium text-emerald-600 hover:text-emerald-700 disabled:opacity-50"
            >
              {avatarUploading ? 'Uploading...' : 'Change photo'}
            </button>
            <p className="text-xs text-gray-400 mt-1">JPG or PNG · Max 2MB</p>
            {avatarPath && !avatarPreview && (
              <p className="text-xs text-emerald-600 mt-1">✓ Photo uploaded</p>
            )}
          </div>
        </div>
      </div>

      {/* Personal info card */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <h2 className="text-sm font-semibold text-gray-700 mb-5">Personal Information</h2>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Full Name</label>
            <input
              type="text"
              value={profile.name}
              onChange={(e) => { setProfile({ ...profile, name: e.target.value }); setErrors({}) }}
              placeholder="Your full name"
              className={`w-full h-11 px-4 rounded-xl border text-sm text-gray-900
                          placeholder:text-gray-400 outline-none transition-all
                          ${errors.name
                            ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-50'
                            : 'border-gray-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-50'}`}
            />
            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Email Address</label>
            <input
              type="email"
              value={profile.email}
              onChange={(e) => { setProfile({ ...profile, email: e.target.value }); setErrors({}) }}
              placeholder="you@example.com"
              className={`w-full h-11 px-4 rounded-xl border text-sm text-gray-900
                          placeholder:text-gray-400 outline-none transition-all
                          ${errors.email
                            ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-50'
                            : 'border-gray-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-50'}`}
            />
            {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
          </div>

          <div className="bg-gray-50 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-500">Account ID</span>
              <span className="text-xs font-mono text-gray-700">{session?.user?.id}</span>
            </div>
          </div>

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
                Saving...
              </>
            ) : 'Save Changes'}
          </button>
        </form>
      </div>

      {/* Account actions */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">Account Actions</h2>
        <div className="space-y-1">
          {[
            { href: '/dashboard/change-password', label: 'Change Password',     desc: 'Update your account password',  color: 'bg-blue-50',    icon: LockIcon,     stroke: '#3b82f6' },
            { href: '/dashboard/subscription',    label: 'Manage Subscription', desc: 'View or cancel your plan',      color: 'bg-emerald-50', icon: CardIcon,     stroke: '#059669' },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center justify-between px-4 py-3 rounded-xl hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 ${item.color} rounded-lg flex items-center justify-center`}>
                  <item.icon stroke={item.stroke} />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">{item.label}</p>
                  <p className="text-xs text-gray-400">{item.desc}</p>
                </div>
              </div>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#d1d5db" strokeWidth="2">
                <polyline points="9 18 15 12 9 6"/>
              </svg>
            </Link>
          ))}

          <button
            onClick={() => signOut({ callbackUrl: '/login' })}
            className="w-full flex items-center justify-between px-4 py-3 rounded-xl hover:bg-red-50 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-red-50 rounded-lg flex items-center justify-center">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2">
                  <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/>
                  <polyline points="16 17 21 12 16 7"/>
                  <line x1="21" y1="12" x2="9" y2="12"/>
                </svg>
              </div>
              <div className="text-left">
                <p className="text-sm font-medium text-red-600">Sign Out</p>
                <p className="text-xs text-gray-400">Log out of your account</p>
              </div>
            </div>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#d1d5db" strokeWidth="2">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
          </button>
        </div>
      </div>

    </div>
  )
}

function LockIcon({ stroke }: { stroke: string }) {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
      <path d="M7 11V7a5 5 0 0110 0v4"/>
    </svg>
  )
}

function CardIcon({ stroke }: { stroke: string }) {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2">
      <rect x="1" y="4" width="22" height="16" rx="2"/>
      <line x1="1" y1="10" x2="23" y2="10"/>
    </svg>
  )
}
