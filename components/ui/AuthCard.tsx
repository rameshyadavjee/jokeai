'use client'
import Link from 'next/link'

interface AuthCardProps {
  title: string
  subtitle: string
  children: React.ReactNode
}

export default function AuthCard({ title, subtitle, children }: AuthCardProps) {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      {/* Left decorative panel - hidden on mobile */}
      <div className="hidden lg:flex lg:w-[480px] lg:h-[600px] bg-emerald-600 rounded-2xl mr-8 flex-col items-center justify-center p-10 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500 rounded-full -translate-y-1/2 translate-x-1/2 opacity-50" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-700 rounded-full translate-y-1/2 -translate-x-1/2 opacity-40" />
        <div className="relative z-10 text-center">
          <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mx-auto mb-6 text-2xl font-bold text-emerald-600">
            J
          </div>
          <h1 className="text-3xl font-bold text-white mb-3">JokeAI</h1>
          <p className="text-emerald-100 text-base leading-relaxed">
            Generate hilarious jokes and turn them into AI-powered comedy videos with a lady comedian on stage.
          </p>
          <div className="mt-8 flex flex-col gap-3 text-left">
            {['AI-generated jokes on any topic', 'Auto video prompt creation', 'Lady comedian video generation', '₹500/month subscription'].map((f) => (
              <div key={f} className="flex items-center gap-3 text-emerald-100 text-sm">
                <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center flex-shrink-0">
                  <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                    <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                {f}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Auth form card */}
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
        {/* Logo - mobile only */}
        <div className="flex items-center gap-2 mb-6 lg:hidden">
          <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">J</div>
          <span className="font-semibold text-gray-900">JokeAI</span>
        </div>

        <h2 className="text-2xl font-bold text-gray-900 mb-1">{title}</h2>
        <p className="text-sm text-gray-500 mb-8">{subtitle}</p>
        {children}
      </div>
    </div>
  )
}
