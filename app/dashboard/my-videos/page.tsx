'use client'
import { useState, useEffect } from 'react'
import { useSession }          from 'next-auth/react'
import { jokesApi }            from '@/lib/api'
import Link                    from 'next/link'

export default function MyVideosPage() {
  const { data: session }       = useSession()
  const token                   = session?.user?.laravelToken

  const [jokes, setJokes]       = useState<any[]>([])
  const [loading, setLoading]   = useState(true)
  const [page, setPage]         = useState(1)
  const [meta, setMeta]         = useState<any>(null)
  const [deleting, setDeleting] = useState<number | null>(null)

  const fetchJokes = async (p = 1) => {
    if (!token) return
    setLoading(true)
    const { data } = await jokesApi.list(token, p)
    if (data?.jokes) {
      setJokes(data.jokes.data || [])
      setMeta(data.jokes)
    }
    setLoading(false)
  }

  useEffect(() => { fetchJokes(page) }, [token, page])

  const handleDelete = async (e: React.MouseEvent, id: number) => {
    e.preventDefault()   // prevent Link navigation
    e.stopPropagation()
    if (!token || !confirm('Delete this joke and its video?')) return
    setDeleting(id)
    await jokesApi.delete(token, id)
    setJokes((prev) => prev.filter((j) => j.id !== id))
    setDeleting(null)
  }

  const statusColor = (status: string) => {
    switch (status) {
      case 'completed':  return 'bg-emerald-100 text-emerald-700'
      case 'generating': return 'bg-amber-100   text-amber-700'
      case 'failed':     return 'bg-red-100     text-red-700'
      default:           return 'bg-gray-100    text-gray-600'
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">My Videos</h1>
          <p className="text-sm text-gray-500 mt-1">
            {meta?.total ? `${meta.total} jokes generated` : 'All your generated jokes and videos'}
          </p>
        </div>
        <Link
          href="/dashboard/generate"
          className="bg-emerald-600 text-white text-sm font-medium px-4 py-2.5 rounded-xl hover:bg-emerald-700 transition-colors"
        >
          + Generate New
        </Link>
      </div>

      {/* Loading */}
      {loading && (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-2xl border border-gray-100 p-5 animate-pulse">
              <div className="flex gap-4">
                <div className="w-24 h-16 bg-gray-100 rounded-xl flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-100 rounded w-1/4" />
                  <div className="h-3 bg-gray-100 rounded w-3/4" />
                  <div className="h-3 bg-gray-100 rounded w-1/2" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && jokes.length === 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
          <div className="text-5xl mb-4">🎤</div>
          <p className="text-gray-700 font-medium">No jokes yet</p>
          <p className="text-gray-400 text-sm mt-1 mb-5">Generate your first joke to get started</p>
          <Link
            href="/dashboard/generate"
            className="inline-flex bg-emerald-600 text-white text-sm font-medium px-5 py-2.5 rounded-xl hover:bg-emerald-700 transition-colors"
          >
            Generate now ✨
          </Link>
        </div>
      )}

      {/* ✅ Jokes list — each row is a link to detail page */}
      {!loading && jokes.length > 0 && (
        <div className="space-y-3">
          {jokes.map((joke) => (
            <Link
              key={joke.id}
              href={`/dashboard/my-videos/${joke.id}`}
              className="bg-white rounded-2xl border border-gray-100 p-5 flex gap-4
                         hover:border-emerald-200 hover:shadow-sm transition-all group block"
            >
              {/* Video thumbnail */}
              <div className="w-24 h-16 bg-gray-900 rounded-xl flex-shrink-0 flex items-center justify-center overflow-hidden">
                {joke.video_url ? (
                  <video src={joke.video_url} className="w-full h-full object-cover" />
                ) : (
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#4b5563" strokeWidth="1.5">
                    <polygon points="23 7 16 12 23 17 23 7"/>
                    <rect x="1" y="5" width="15" height="14" rx="2"/>
                  </svg>
                )}
              </div>

              {/* Joke details */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-semibold text-gray-900 capitalize group-hover:text-emerald-700 transition-colors">
                    {joke.topic}
                  </span>
                  <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${statusColor(joke.status)}`}>
                    {joke.status}
                  </span>
                </div>

                {/* ✅ Show truncated joke text with "Read more" hint */}
                <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">
                  {joke.joke_text}
                </p>

                <div className="flex items-center gap-3 mt-2">
                  <p className="text-[11px] text-gray-400">
                    {new Date(joke.created_at).toLocaleDateString('en-IN', {
                      day: 'numeric', month: 'short', year: 'numeric',
                    })}
                  </p>
                  {joke.views > 0 && (
                    <p className="text-[11px] text-gray-400">{joke.views} views</p>
                  )}
                  {/* Read more hint */}
                  <span className="text-[11px] text-emerald-600 font-medium group-hover:underline ml-auto">
                    View full joke →
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col gap-2 flex-shrink-0" onClick={(e) => e.preventDefault()}>
                {joke.video_url && (
                  <a
                    href={joke.video_url}
                    download
                    onClick={(e) => e.stopPropagation()}
                    className="text-xs bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-lg
                               hover:bg-emerald-100 transition-colors text-center"
                  >
                    ⬇ Download
                  </a>
                )}
                <button
                  onClick={(e) => handleDelete(e, joke.id)}
                  disabled={deleting === joke.id}
                  className="text-xs text-red-500 hover:text-red-700 px-3 py-1.5 rounded-lg
                             hover:bg-red-50 transition-colors disabled:opacity-50"
                >
                  {deleting === joke.id ? 'Deleting...' : '🗑 Delete'}
                </button>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Pagination */}
      {meta && meta.last_page > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-4 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50
                       disabled:opacity-40 disabled:cursor-not-allowed"
          >
            ← Previous
          </button>
          <span className="text-sm text-gray-500 px-2">
            Page {meta.current_page} of {meta.last_page}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(meta.last_page, p + 1))}
            disabled={page === meta.last_page}
            className="px-4 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50
                       disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Next →
          </button>
        </div>
      )}

    </div>
  )
}
