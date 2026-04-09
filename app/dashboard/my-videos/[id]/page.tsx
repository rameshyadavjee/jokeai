'use client'
import { useState, useEffect }  from 'react'
import { useSession }           from 'next-auth/react'
import { useParams, useRouter } from 'next/navigation'
import { jokesApi }             from '@/lib/api'
import Link                     from 'next/link'

export default function JokeDetailPage() {
  const { data: session }   = useSession()
  const token               = session?.user?.laravelToken
  const params              = useParams()
  const router              = useRouter()
  const jokeId              = params?.id as string

  const [joke, setJoke]         = useState<any>(null)
  const [loading, setLoading]   = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [generatingVideo, setGeneratingVideo] = useState(false)
  const [message, setMessage]   = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [copied, setCopied]     = useState(false)

  // ─── Load joke ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!token || !jokeId) return

    jokesApi.show(token, Number(jokeId)).then(({ data, error }) => {
      if (error || !data?.joke) {
        setNotFound(true)
      } else {
        setJoke(data.joke)
      }
      setLoading(false)
    })
  }, [token, jokeId])

  // ─── Generate video ─────────────────────────────────────────────────────────
  const handleGenerateVideo = async () => {
    if (!token || !joke) return
    setGeneratingVideo(true)
    setMessage(null)

    const { data, error } = await jokesApi.generateVideo(token, joke.id)

    setGeneratingVideo(false)

    if (error) {
      setMessage({ type: 'error', text: error })
    } else {
      setJoke((prev: any) => ({ ...prev, video_url: data?.video_url, status: 'completed' }))
      setMessage({ type: 'success', text: 'Video generated successfully!' })
    }
  }

  // ─── Delete joke ────────────────────────────────────────────────────────────
  const handleDelete = async () => {
    if (!token || !confirm('Delete this joke and its video permanently?')) return
    setDeleting(true)

    const { error } = await jokesApi.delete(token, joke.id)

    if (error) {
      setMessage({ type: 'error', text: error })
      setDeleting(false)
    } else {
      router.push('/dashboard/my-videos')
    }
  }

  // ─── Copy joke text ─────────────────────────────────────────────────────────
  const handleCopy = () => {
    navigator.clipboard.writeText(joke?.joke_text || '')
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  // ─── Status helpers ─────────────────────────────────────────────────────────
  const statusColor = (status: string) => {
    switch (status) {
      case 'completed':  return 'bg-emerald-100 text-emerald-700'
      case 'generating': return 'bg-amber-100   text-amber-700'
      case 'failed':     return 'bg-red-100     text-red-700'
      default:           return 'bg-gray-100    text-gray-600'
    }
  }

  // ─── Loading state ──────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="bg-white rounded-2xl border border-gray-100 p-6 animate-pulse space-y-4">
          <div className="h-5 bg-gray-100 rounded w-1/3" />
          <div className="h-4 bg-gray-100 rounded w-full" />
          <div className="h-4 bg-gray-100 rounded w-3/4" />
          <div className="h-4 bg-gray-100 rounded w-5/6" />
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 p-6 animate-pulse space-y-3">
          <div className="h-4 bg-gray-100 rounded w-1/4" />
          <div className="h-32 bg-gray-100 rounded" />
        </div>
      </div>
    )
  }

  // ─── Not found ──────────────────────────────────────────────────────────────
  if (notFound) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
          <div className="text-5xl mb-4">🔍</div>
          <p className="text-gray-700 font-medium">Joke not found</p>
          <p className="text-gray-400 text-sm mt-1 mb-5">
            This joke may have been deleted or doesn't exist.
          </p>
          <Link
            href="/dashboard/my-videos"
            className="inline-flex bg-emerald-600 text-white text-sm font-medium px-5 py-2.5 rounded-xl hover:bg-emerald-700 transition-colors"
          >
            ← Back to My Videos
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">

      {/* Header with back button */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/my-videos"
            className="w-9 h-9 flex items-center justify-center rounded-xl border border-gray-200
                       hover:bg-gray-50 transition-colors text-gray-500"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
          </Link>
          <div>
            <h1 className="text-xl font-semibold text-gray-900 capitalize">{joke.topic} Joke</h1>
            <p className="text-xs text-gray-400 mt-0.5">
              {new Date(joke.created_at).toLocaleDateString('en-IN', {
                day: 'numeric', month: 'long', year: 'numeric',
                hour: '2-digit', minute: '2-digit',
              })}
              {joke.views > 0 && ` · ${joke.views} views`}
            </p>
          </div>
        </div>

        {/* Status badge */}
        <span className={`text-xs font-medium px-3 py-1.5 rounded-full ${statusColor(joke.status)}`}>
          {joke.status}
        </span>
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

      {/* ── Full Joke Card ── */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="text-lg">😂</span>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full uppercase tracking-wide">
              The Joke
            </span>
          </div>
          {/* Copy button */}
          <button
            onClick={handleCopy}
            className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg transition-all ${
              copied
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {copied ? (
              <>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
                Copied!
              </>
            ) : (
              <>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                  <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
                </svg>
                Copy
              </>
            )}
          </button>
        </div>

        {/* Full joke text */}
        <div className="bg-amber-50 border-l-4 border-amber-400 rounded-r-xl px-5 py-4">
          <p className="text-gray-800 text-[15px] leading-relaxed font-medium whitespace-pre-wrap">
            {joke.joke_text}
          </p>
        </div>

        {/* Topic tag */}
        <div className="flex items-center gap-2 mt-4">
          <span className="text-xs text-gray-400">Topic:</span>
          <span className="text-xs font-medium bg-gray-100 text-gray-700 px-2.5 py-1 rounded-full capitalize">
            {joke.topic}
          </span>
        </div>
      </div>

      {/* ── Video Prompt Card ── */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <div className="flex items-center gap-2 mb-4">
          <span className="text-lg">🎬</span>
          <span className="text-xs font-semibold text-blue-700 bg-blue-100 px-2.5 py-1 rounded-full uppercase tracking-wide">
            Video Prompt
          </span>
          <span className="text-xs text-gray-400">Used to generate the comedian video</span>
        </div>

        <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
          <p className="text-blue-800 text-sm leading-relaxed whitespace-pre-wrap">
            {joke.video_prompt}
          </p>
        </div>
      </div>

      {/* ── Video Section ── */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <div className="flex items-center gap-2 mb-4">
          <span className="text-lg">🎥</span>
          <span className="text-xs font-semibold text-purple-700 bg-purple-100 px-2.5 py-1 rounded-full uppercase tracking-wide">
            Comedy Video
          </span>
        </div>

        {/* Video ready */}
        {joke.status === 'completed' && joke.video_url ? (
          <div className="space-y-4">
            <video
              src={joke.video_url}
              controls
              poster=""
              className="w-full rounded-xl bg-black aspect-video"
            />
            <div className="flex gap-3">
              <a
                href={joke.video_url}
                download
                className="flex-1 h-10 bg-emerald-600 text-white rounded-xl text-sm font-medium
                           hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
                  <polyline points="7 10 12 15 17 10"/>
                  <line x1="12" y1="15" x2="12" y2="3"/>
                </svg>
                Download Video
              </a>
              <button
                onClick={() => { navigator.clipboard.writeText(joke.video_url); setMessage({ type: 'success', text: 'Video link copied!' }) }}
                className="flex-1 h-10 border border-gray-200 text-gray-700 rounded-xl text-sm font-medium
                           hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/>
                  <path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/>
                </svg>
                Copy Link
              </button>
            </div>
          </div>

        ) : joke.status === 'generating' ? (
          // Generating in progress
          <div className="bg-amber-50 rounded-xl p-6 text-center">
            <div className="flex justify-center gap-1.5 mb-3">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-bounce"
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </div>
            <p className="text-sm font-medium text-amber-700">Video is being generated...</p>
            <p className="text-xs text-amber-500 mt-1">This usually takes 1–2 minutes</p>
          </div>

        ) : joke.status === 'failed' ? (
          // Generation failed
          <div className="space-y-4">
            <div className="bg-red-50 rounded-xl p-5 text-center">
              <p className="text-sm font-medium text-red-700">Video generation failed</p>
              <p className="text-xs text-red-500 mt-1">You can try generating the video again</p>
            </div>
            <button
              onClick={handleGenerateVideo}
              disabled={generatingVideo}
              className="w-full h-11 bg-blue-600 text-white rounded-xl text-sm font-medium
                         hover:bg-blue-700 transition-colors disabled:opacity-60
                         flex items-center justify-center gap-2"
            >
              {generatingVideo ? (
                <>
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                  </svg>
                  Generating...
                </>
              ) : (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polygon points="23 7 16 12 23 17 23 7"/>
                    <rect x="1" y="5" width="15" height="14" rx="2"/>
                  </svg>
                  Retry Video Generation
                </>
              )}
            </button>
          </div>

        ) : (
          // Pending — no video yet
          <div className="space-y-4">
            <div className="bg-gray-50 rounded-xl p-6 text-center">
              <div className="w-14 h-14 bg-gray-200 rounded-xl flex items-center justify-center mx-auto mb-3">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.5">
                  <polygon points="23 7 16 12 23 17 23 7"/>
                  <rect x="1" y="5" width="15" height="14" rx="2"/>
                </svg>
              </div>
              <p className="text-sm font-medium text-gray-600">No video generated yet</p>
              <p className="text-xs text-gray-400 mt-1">Click below to generate the comedian video</p>
            </div>
            <button
              onClick={handleGenerateVideo}
              disabled={generatingVideo}
              className="w-full h-11 bg-blue-600 text-white rounded-xl text-sm font-medium
                         hover:bg-blue-700 transition-colors disabled:opacity-60
                         flex items-center justify-center gap-2"
            >
              {generatingVideo ? (
                <>
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                  </svg>
                  Generating video...
                </>
              ) : (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polygon points="23 7 16 12 23 17 23 7"/>
                    <rect x="1" y="5" width="15" height="14" rx="2"/>
                  </svg>
                  Generate Lady Comedian Video
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* ── Danger Zone ── */}
      <div className="bg-white rounded-2xl border border-red-100 p-6">
        <h2 className="text-sm font-semibold text-red-600 mb-3">Danger Zone</h2>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-700 font-medium">Delete this joke</p>
            <p className="text-xs text-gray-400 mt-0.5">This will permanently delete the joke and its video.</p>
          </div>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="h-9 px-4 bg-red-50 text-red-600 border border-red-200 rounded-xl text-sm font-medium
                       hover:bg-red-100 transition-colors disabled:opacity-60 flex-shrink-0"
          >
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>

    </div>
  )
}
