'use client'
import { useState, useEffect } from 'react'
import { useSession }           from 'next-auth/react'
import { jokesApi, subscriptionApi } from '@/lib/api'
import JokeLimitModal           from '@/components/subscription/JokeLimitModal'

type Step = 'idle' | 'generating-joke' | 'joke-ready' | 'generating-video' | 'video-ready' | 'error'

export default function GeneratePage() {
  const { data: session }   = useSession()
  const token               = session?.user?.laravelToken

  const [topic, setTopic]   = useState('')
  const [step, setStep]     = useState<Step>('idle')
  const [joke, setJoke]     = useState<any>(null)
  const [error, setError]   = useState('')

  // Joke limit state
  const [jokesRemaining, setJokesRemaining] = useState<number | null>(null)
  const [jokesLimit, setJokesLimit]         = useState<number>(0)
  const [jokesUsed, setJokesUsed]           = useState<number>(0)
  const [currentPlan, setCurrentPlan]       = useState<string>('')
  const [showLimitModal, setShowLimitModal] = useState(false)

  // ─── Load subscription status on mount ─────────────────────────────────
  useEffect(() => {
    if (!token) return
    subscriptionApi.status(token).then(({ data }) => {
      const sub = data?.subscription
      if (sub) {
        setJokesRemaining(sub.jokes_remaining)
        setJokesLimit(sub.total_available)
        setJokesUsed(sub.jokes_used)
        setCurrentPlan(sub.plan?.name || '')
      }
    })
  }, [token])

  // ─── Generate joke ──────────────────────────────────────────────────────
  const handleGenerate = async () => {
    if (!topic.trim() || !token) return

    // Check limit before calling API
    if (jokesRemaining !== null && jokesRemaining <= 0) {
      setShowLimitModal(true)
      return
    }

    setStep('generating-joke')
    setError('')
    setJoke(null)

    const { data, error: apiError } = await jokesApi.generate(token, topic.trim())

    if (apiError) {
      // Handle joke limit error from API
      if (apiError.includes('JOKE_LIMIT_REACHED') || apiError.toLowerCase().includes('limit')) {
        setShowLimitModal(true)
        setStep('idle')
        return
      }
      setError(apiError)
      setStep('error')
      return
    }

    // Update remaining count
    if (data?.jokes_remaining !== undefined) {
      setJokesRemaining(data.jokes_remaining)
      setJokesUsed((prev) => prev + 1)
    }

    // Poll for joke completion (Ollama runs async)
    if (data?.joke_id) {
      pollForJoke(data.joke_id)
    }
  }

  // ─── Poll until Ollama finishes generating the joke ─────────────────────
  const pollForJoke = async (jokeId: number) => {
    let attempts = 0

    const interval = setInterval(async () => {
      attempts++
      const { data } = await jokesApi.show(token!, jokeId)

      if (data?.joke?.status === 'completed') {
        clearInterval(interval)
        setJoke(data.joke)
        setStep('joke-ready')
      }

      if (data?.joke?.status === 'failed' || attempts > 30) {
        clearInterval(interval)
        setError('Joke generation failed. Please try again.')
        setStep('error')
      }
    }, 3000) // check every 3 seconds
  }

  // ─── Generate video ─────────────────────────────────────────────────────
  const handleGenerateVideo = async () => {
    if (!joke?.id || !token) return
    setStep('generating-video')

    const { data, error: apiError } = await jokesApi.generateVideo(token, joke.id)

    if (apiError) {
      setError(apiError)
      setStep('joke-ready')
      return
    }

    // Poll for video completion
    pollForVideo(joke.id)
  }

  const pollForVideo = async (jokeId: number) => {
    let attempts = 0

    const interval = setInterval(async () => {
      attempts++
      const { data } = await jokesApi.show(token!, jokeId)

      if (data?.joke?.status === 'completed' && data?.joke?.video_url) {
        clearInterval(interval)
        setJoke(data.joke)
        setStep('video-ready')
      }

      if (data?.joke?.status === 'failed' || attempts > 60) {
        clearInterval(interval)
        setError('Video generation failed. Please try again.')
        setStep('joke-ready')
      }
    }, 5000) // check every 5 seconds
  }

  const handleReset = () => {
    setTopic(''); setJoke(null); setStep('idle'); setError('')
  }

  const isLimitReached = jokesRemaining !== null && jokesRemaining <= 0

  return (
    <div className="max-w-2xl mx-auto space-y-6">

      {/* Limit modal */}
      <JokeLimitModal
        isOpen={showLimitModal}
        onClose={() => setShowLimitModal(false)}
        jokesUsed={jokesUsed}
        jokesLimit={jokesLimit}
        currentPlan={currentPlan}
      />

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Generate Joke Video</h1>
          <p className="text-sm text-gray-500 mt-1">
            Type a topic → AI writes a joke → generates a lady comedian video
          </p>
        </div>

        {/* Jokes remaining badge */}
        {jokesRemaining !== null && (
          <div className={`flex-shrink-0 text-right px-3 py-2 rounded-xl border ${
            isLimitReached     ? 'bg-red-50   border-red-200'    :
            jokesRemaining <= 3 ? 'bg-amber-50 border-amber-200' :
            'bg-emerald-50 border-emerald-200'
          }`}>
            <p className={`text-lg font-bold ${
              isLimitReached      ? 'text-red-600'    :
              jokesRemaining <= 3 ? 'text-amber-600'  :
              'text-emerald-700'
            }`}>
              {jokesRemaining}
            </p>
            <p className="text-[11px] text-gray-500">jokes left</p>
          </div>
        )}
      </div>

      {/* Limit warning banner */}
      {isLimitReached && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-red-700">You've reached your joke limit</p>
            <p className="text-xs text-red-500 mt-0.5">Upgrade or renew your plan to continue</p>
          </div>
          <a
            href="/dashboard/subscription"
            className="flex-shrink-0 bg-red-600 text-white text-xs font-medium px-3 py-1.5 rounded-lg hover:bg-red-700 transition-colors"
          >
            Upgrade →
          </a>
        </div>
      )}

      {/* Low jokes warning */}
      {!isLimitReached && jokesRemaining !== null && jokesRemaining <= 3 && jokesRemaining > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center justify-between">
          <p className="text-sm text-amber-700">
            Only <strong>{jokesRemaining}</strong> jokes remaining on your {currentPlan} plan
          </p>
          <a
            href="/dashboard/subscription"
            className="flex-shrink-0 text-xs text-amber-700 font-medium hover:underline"
          >
            Upgrade →
          </a>
        </div>
      )}

      {/* Topic input */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          What's the joke topic?
        </label>
        <div className="flex gap-3">
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && step === 'idle' && !isLimitReached && handleGenerate()}
            placeholder="e.g. cricket, traffic, office meetings..."
            disabled={step !== 'idle' && step !== 'error'}
            className="flex-1 h-11 px-4 rounded-xl border border-gray-200 text-sm text-gray-900
                       placeholder:text-gray-400 outline-none focus:border-emerald-500
                       focus:ring-2 focus:ring-emerald-50 disabled:bg-gray-50"
          />
          <button
            onClick={step === 'idle' || step === 'error' ? handleGenerate : handleReset}
            disabled={step === 'generating-joke' || step === 'generating-video' || isLimitReached}
            className="h-11 px-6 rounded-xl text-sm font-medium transition-all disabled:opacity-50
                       bg-emerald-600 text-white hover:bg-emerald-700 active:scale-[0.98] flex-shrink-0"
          >
            {step === 'generating-joke'  ? 'Generating...' :
             step === 'generating-video' ? 'Processing...' :
             step === 'joke-ready' || step === 'video-ready' ? 'New Joke' :
             isLimitReached ? 'Limit Reached' : 'Generate ✨'}
          </button>
        </div>

        {/* Topic suggestions */}
        {step === 'idle' && !isLimitReached && (
          <div className="flex flex-wrap gap-2 mt-3">
            {['cricket', 'traffic', 'office', 'marriage', 'chai', 'exams', 'monsoon', 'auto-rickshaw'].map((s) => (
              <button
                key={s}
                onClick={() => setTopic(s)}
                className="text-xs px-3 py-1.5 rounded-full bg-gray-100 text-gray-600
                           hover:bg-emerald-50 hover:text-emerald-700 transition-colors capitalize"
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Loading — generating joke */}
      {step === 'generating-joke' && (
        <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center">
          <div className="flex justify-center gap-1.5 mb-4">
            {[0,1,2].map((i) => (
              <div key={i} className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-bounce"
                   style={{ animationDelay: `${i*0.15}s` }}/>
            ))}
          </div>
          <p className="text-sm font-medium text-gray-700">Writing your joke...</p>
          <p className="text-xs text-gray-400 mt-1">Ollama AI is crafting something funny about <strong>{topic}</strong></p>
        </div>
      )}

      {/* Joke result */}
      {(step === 'joke-ready' || step === 'generating-video' || step === 'video-ready') && joke && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-gray-100 p-6">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full uppercase tracking-wide">
                Generated Joke
              </span>
            </div>
            <p className="text-gray-800 text-[15px] leading-relaxed font-medium">{joke.joke_text}</p>
          </div>

          <div className="bg-blue-50 rounded-2xl border border-blue-100 p-5">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-semibold text-blue-700 bg-blue-100 px-2.5 py-1 rounded-full uppercase tracking-wide">
                Video Prompt
              </span>
            </div>
            <p className="text-blue-800 text-xs leading-relaxed">{joke.video_prompt}</p>
          </div>

          {step === 'joke-ready' && (
            <button
              onClick={handleGenerateVideo}
              className="w-full h-12 bg-blue-600 text-white rounded-xl text-sm font-medium
                         hover:bg-blue-700 transition-all flex items-center justify-center gap-2"
            >
              🎬 Generate Lady Comedian Video
            </button>
          )}

          {step === 'generating-video' && (
            <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center">
              <div className="flex justify-center gap-1.5 mb-4">
                {[0,1,2].map((i) => (
                  <div key={i} className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-bounce"
                       style={{ animationDelay: `${i*0.15}s` }}/>
                ))}
              </div>
              <p className="text-sm font-medium text-gray-700">Generating video...</p>
              <p className="text-xs text-gray-400 mt-1">fal.ai is rendering the comedian scene. 1-2 minutes.</p>
            </div>
          )}

          {step === 'video-ready' && joke.video_url && (
            <div className="bg-white rounded-2xl border border-gray-100 p-6">
              <video src={joke.video_url} controls className="w-full rounded-xl bg-black mb-4"/>
              <div className="flex gap-3">
                <a href={joke.video_url} download
                   className="flex-1 h-10 bg-emerald-600 text-white rounded-xl text-sm font-medium hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2">
                  ⬇ Download
                </a>
                <button
                  onClick={() => navigator.clipboard.writeText(joke.video_url)}
                  className="flex-1 h-10 border border-gray-200 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50 transition-colors">
                  🔗 Copy Link
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
