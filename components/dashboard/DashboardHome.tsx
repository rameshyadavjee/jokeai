'use client'
import Link from 'next/link'

interface Props {
  user: any
  stats: { totalJokes: number; totalVideos: number; totalViews: number }
  recentJokes: any[]
}

export default function DashboardHome({ user, stats, recentJokes }: Props) {
  const hour = new Date().getHours()
  const greeting =
    hour < 12 ? 'Good morning' :
    hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="max-w-5xl mx-auto space-y-6">

      {/* Welcome banner */}
      <div className="bg-emerald-600 rounded-2xl p-6 flex items-center justify-between">
        <div>
          <p className="text-emerald-200 text-sm mb-1">{greeting} 👋</p>
          <h1 className="text-xl font-semibold text-white">
            {user?.name || 'Welcome back'}
          </h1>
          <p className="text-emerald-200 text-sm mt-1">
            Ready to create something funny today?
          </p>
        </div>
        <Link
          href="/dashboard/generate"
          className="bg-white text-emerald-700 text-sm font-medium px-5 py-2.5 rounded-xl hover:bg-emerald-50 transition-colors flex-shrink-0"
        >
          Generate Joke ✨
        </Link>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Jokes',     value: stats.totalJokes,  icon: '😂', color: 'bg-amber-50  text-amber-700'   },
          { label: 'Videos Created',  value: stats.totalVideos, icon: '🎬', color: 'bg-blue-50   text-blue-700'    },
          { label: 'Total Views',     value: stats.totalViews,  icon: '👁️', color: 'bg-purple-50 text-purple-700'  },
          {
            label: 'Subscription',
            value: user?.subscription?.status === 'active' ? 'Active' : 'Inactive',
            icon:  '💳',
            color: user?.subscription?.status === 'active'
              ? 'bg-emerald-50 text-emerald-700'
              : 'bg-red-50 text-red-700',
          },
        ].map((stat) => (
          <div key={stat.label} className="bg-white rounded-xl border border-gray-100 p-4">
            <div className={`inline-flex items-center justify-center w-9 h-9 rounded-lg text-lg ${stat.color} mb-3`}>
              {stat.icon}
            </div>
            <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Quick actions */}
      <div>
        <h2 className="text-sm font-medium text-gray-500 mb-3">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              href:        '/dashboard/generate',
              title:       'Generate Joke',
              description: 'Create a new AI joke on any topic',
              icon:        '✨',
              bg:          'bg-emerald-50 hover:bg-emerald-100',
              text:        'text-emerald-700',
            },
            {
              href:        '/dashboard/my-videos',
              title:       'My Videos',
              description: 'View and download your comedy videos',
              icon:        '🎬',
              bg:          'bg-blue-50 hover:bg-blue-100',
              text:        'text-blue-700',
            },
            {
              href:        '/dashboard/subscription',
              title:       'Subscription',
              description: 'Manage your ₹500/month plan',
              icon:        '💳',
              bg:          'bg-amber-50 hover:bg-amber-100',
              text:        'text-amber-700',
            },
          ].map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className={`${action.bg} rounded-xl p-4 transition-colors group`}
            >
              <div className="text-2xl mb-2">{action.icon}</div>
              <p className={`text-sm font-semibold ${action.text}`}>{action.title}</p>
              <p className="text-xs text-gray-500 mt-0.5">{action.description}</p>
            </Link>
          ))}
        </div>
      </div>

      {/* Recent jokes */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-medium text-gray-500">Recent Jokes</h2>
          <Link href="/dashboard/my-videos" className="text-xs text-emerald-600 hover:underline">
            View all →
          </Link>
        </div>

        {recentJokes.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-100 p-8 text-center">
            <div className="text-4xl mb-3">🎤</div>
            <p className="text-gray-600 text-sm font-medium">No jokes yet</p>
            <p className="text-gray-400 text-xs mt-1 mb-4">Generate your first joke to get started!</p>
            <Link
              href="/dashboard/generate"
              className="inline-flex items-center bg-emerald-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-emerald-700 transition-colors"
            >
              Generate now ✨
            </Link>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-100 divide-y divide-gray-50">
            {recentJokes.map((joke) => (
              <div key={joke.id} className="flex items-center gap-4 px-4 py-3.5">
                {/* Status dot */}
                <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
                  joke.status === 'completed' ? 'bg-emerald-500' :
                  joke.status === 'generating' ? 'bg-amber-400' :
                  joke.status === 'failed' ? 'bg-red-400' : 'bg-gray-300'
                }`} />

                {/* Joke info */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 capitalize">{joke.topic}</p>
                  <p className="text-xs text-gray-400 mt-0.5 truncate">{joke.jokeText}</p>
                </div>

                {/* Status badge */}
                <span className={`text-[11px] font-medium px-2.5 py-1 rounded-full flex-shrink-0 ${
                  joke.status === 'completed'  ? 'bg-emerald-100 text-emerald-700' :
                  joke.status === 'generating' ? 'bg-amber-100  text-amber-700'   :
                  joke.status === 'failed'     ? 'bg-red-100    text-red-700'     :
                                                 'bg-gray-100   text-gray-600'
                }`}>
                  {joke.status}
                </span>

                {/* Date */}
                <span className="text-[11px] text-gray-400 flex-shrink-0 hidden sm:block">
                  {new Date(joke.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Subscription warning if inactive */}
      {user?.subscription?.status !== 'active' && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-amber-800">No active subscription</p>
            <p className="text-xs text-amber-600 mt-0.5">Subscribe for ₹500/month to generate jokes and videos</p>
          </div>
          <Link
            href="/dashboard/subscription"
            className="bg-amber-500 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-amber-600 transition-colors flex-shrink-0"
          >
            Subscribe now
          </Link>
        </div>
      )}

    </div>
  )
}
