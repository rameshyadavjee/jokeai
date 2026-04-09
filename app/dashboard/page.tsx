'use client'
import { useState, useEffect } from 'react'
import { useSession }          from 'next-auth/react'
import Link                    from 'next/link'
import { jokesApi }            from '@/lib/api'

export default function DashboardPage() {
  const { data: session }   = useSession()
  const token               = session?.user?.laravelToken

  const [stats, setStats]         = useState({ total_jokes: 0, total_videos: 0, total_views: 0 })
  const [recentJokes, setRecent]  = useState<any[]>([])
  const [loading, setLoading]     = useState(true)

  useEffect(() => {
    if (!token) return

    Promise.all([
      jokesApi.stats(token),
      jokesApi.list(token, 1),
    ]).then(([statsRes, jokesRes]) => {
      if (statsRes.data?.stats)  setStats(statsRes.data.stats)
      if (jokesRes.data?.jokes)  setRecent(jokesRes.data.jokes.data?.slice(0, 5) || [])
      setLoading(false)
    })
  }, [token])

  const hour     = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="max-w-5xl mx-auto space-y-6">

      {/* Welcome banner */}
      <div className="bg-emerald-600 rounded-2xl p-6 flex items-center justify-between">
        <div>
          <p className="text-emerald-200 text-sm mb-1">{greeting} 👋</p>
          <h1 className="text-xl font-semibold text-white">
            {session?.user?.name || 'Welcome back'}
          </h1>
          <p className="text-emerald-200 text-sm mt-1">Ready to create something funny today?</p>
        </div>
        <Link
          href="/dashboard/generate"
          className="bg-white text-emerald-700 text-sm font-medium px-5 py-2.5 rounded-xl hover:bg-emerald-50 transition-colors flex-shrink-0"
        >
          Generate Joke ✨
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {[
          { label: 'Total Jokes',    value: stats.total_jokes,  icon: '😂', color: 'bg-amber-50  text-amber-700'  },
          { label: 'Videos Created', value: stats.total_videos, icon: '🎬', color: 'bg-blue-50   text-blue-700'   },
          { label: 'Total Views',    value: stats.total_views,  icon: '👁️', color: 'bg-purple-50 text-purple-700' },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-xl border border-gray-100 p-4">
            <div className={`inline-flex items-center justify-center w-9 h-9 rounded-lg text-lg ${s.color} mb-3`}>
              {s.icon}
            </div>
            <p className="text-2xl font-bold text-gray-900">{loading ? '—' : s.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Quick actions */}
      <div>
        <h2 className="text-sm font-medium text-gray-500 mb-3">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { href: '/dashboard/generate',      title: 'Generate Joke',  desc: 'Create a new AI joke on any topic',     icon: '✨', bg: 'bg-emerald-50 hover:bg-emerald-100', text: 'text-emerald-700' },
            { href: '/dashboard/my-videos',     title: 'My Videos',      desc: 'View and download your comedy videos',  icon: '🎬', bg: 'bg-blue-50    hover:bg-blue-100',    text: 'text-blue-700'    },
            { href: '/dashboard/subscription',  title: 'Subscription',   desc: 'Manage your ₹500/month plan',           icon: '💳', bg: 'bg-amber-50   hover:bg-amber-100',   text: 'text-amber-700'   },
          ].map((a) => (
            <Link key={a.href} href={a.href} className={`${a.bg} rounded-xl p-4 transition-colors`}>
              <div className="text-2xl mb-2">{a.icon}</div>
              <p className={`text-sm font-semibold ${a.text}`}>{a.title}</p>
              <p className="text-xs text-gray-500 mt-0.5">{a.desc}</p>
            </Link>
          ))}
        </div>
      </div>

      {/* Recent jokes */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-medium text-gray-500">Recent Jokes</h2>
          <Link href="/dashboard/my-videos" className="text-xs text-emerald-600 hover:underline">View all →</Link>
        </div>

        {!loading && recentJokes.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-100 p-8 text-center">
            <div className="text-4xl mb-3">🎤</div>
            <p className="text-gray-600 text-sm font-medium">No jokes yet</p>
            <p className="text-gray-400 text-xs mt-1 mb-4">Generate your first joke to get started!</p>
            <Link href="/dashboard/generate" className="inline-flex bg-emerald-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-emerald-700">
              Generate now ✨
            </Link>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-100 divide-y divide-gray-50">
            {recentJokes.map((joke) => (
              <div key={joke.id} className="flex items-center gap-4 px-4 py-3.5">
                <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
                  joke.status === 'completed'  ? 'bg-emerald-500' :
                  joke.status === 'generating' ? 'bg-amber-400'   :
                  joke.status === 'failed'     ? 'bg-red-400'     : 'bg-gray-300'
                }`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 capitalize">{joke.topic}</p>
                  <p className="text-xs text-gray-400 mt-0.5 truncate">{joke.joke_text}</p>
                </div>
                <span className={`text-[11px] font-medium px-2.5 py-1 rounded-full flex-shrink-0 ${
                  joke.status === 'completed'  ? 'bg-emerald-100 text-emerald-700' :
                  joke.status === 'generating' ? 'bg-amber-100   text-amber-700'   :
                  joke.status === 'failed'     ? 'bg-red-100     text-red-700'     :
                                                 'bg-gray-100    text-gray-600'
                }`}>
                  {joke.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
