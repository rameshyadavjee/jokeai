'use client'
import { ButtonHTMLAttributes } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean
  variant?: 'primary' | 'outline'
}

export default function Button({
  children,
  loading,
  variant = 'primary',
  disabled,
  className = '',
  ...props
}: ButtonProps) {
  const base = 'w-full h-11 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed'

  const variants = {
    primary: 'bg-emerald-600 text-white hover:bg-emerald-700 active:scale-[0.98]',
    outline: 'border border-gray-200 text-gray-700 hover:bg-gray-50 active:scale-[0.98]',
  }

  return (
    <button
      disabled={disabled || loading}
      className={`${base} ${variants[variant]} ${className}`}
      {...props}
    >
      {loading && (
        <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
        </svg>
      )}
      {children}
    </button>
  )
}
