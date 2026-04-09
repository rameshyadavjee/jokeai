'use client'
import { useRouter } from 'next/navigation'

interface JokeLimitModalProps {
  isOpen:       boolean
  onClose:      () => void
  jokesUsed:    number
  jokesLimit:   number
  currentPlan?: string
}

export default function JokeLimitModal({
  isOpen,
  onClose,
  jokesUsed,
  jokesLimit,
  currentPlan,
}: JokeLimitModalProps) {
  const router = useRouter()

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 animate-in">

        {/* Icon */}
        <div className="w-14 h-14 bg-amber-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <span className="text-2xl">😅</span>
        </div>

        {/* Title */}
        <h2 className="text-lg font-bold text-gray-900 text-center">
          Joke limit reached!
        </h2>
        <p className="text-sm text-gray-500 text-center mt-1 mb-5">
          You've used all <strong>{jokesLimit}</strong> jokes on your{' '}
          <strong>{currentPlan || 'current'}</strong> plan.
        </p>

        {/* Usage display */}
        <div className="bg-gray-50 rounded-xl p-4 mb-5">
          <div className="flex justify-between text-xs text-gray-500 mb-2">
            <span>Jokes used</span>
            <span>{jokesUsed} / {jokesLimit}</span>
          </div>
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <div className="h-full bg-red-500 rounded-full w-full" />
          </div>
        </div>

        {/* Options */}
        <div className="space-y-3">
          {/* Upgrade */}
          <button
            onClick={() => { onClose(); router.push('/dashboard/subscription') }}
            className="w-full h-11 bg-emerald-600 text-white rounded-xl text-sm font-medium
                       hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2"
          >
            ⬆ Upgrade Plan — Get More Jokes
          </button>

          {/* Renew same plan */}
          <button
            onClick={() => { onClose(); router.push('/dashboard/subscription') }}
            className="w-full h-11 border border-gray-200 text-gray-700 rounded-xl text-sm font-medium
                       hover:bg-gray-50 transition-colors"
          >
            ↺ Renew Same Plan
          </button>

          {/* Dismiss */}
          <button
            onClick={onClose}
            className="w-full text-xs text-gray-400 hover:text-gray-600 py-1"
          >
            Maybe later
          </button>
        </div>
      </div>
    </div>
  )
}
