// components/ui/Avatar.tsx
// Reusable avatar component — shows image if available, else initials

import { getAvatarUrl } from '@/lib/avatar'

interface AvatarProps {
  name?:       string | null
  avatarPath?: string | null
  size?:       'sm' | 'md' | 'lg' | 'xl'
  className?:  string
}

const sizes = {
  sm: { outer: 'w-8 h-8',   text: 'text-xs'  },
  md: { outer: 'w-10 h-10', text: 'text-sm'  },
  lg: { outer: 'w-14 h-14', text: 'text-lg'  },
  xl: { outer: 'w-20 h-20', text: 'text-2xl' },
}

export default function Avatar({
  name,
  avatarPath,
  size      = 'md',
  className = '',
}: AvatarProps) {
  const avatarUrl = getAvatarUrl(avatarPath)

  const initials = name
    ? name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : 'U'

  const { outer, text } = sizes[size]

  return (
    <div
      className={`
        ${outer} rounded-full bg-emerald-600 flex items-center justify-center
        overflow-hidden flex-shrink-0 ${className}
      `}
    >
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={name || 'Avatar'}
          className="w-full h-full object-cover"
          onError={(e) => {
            // If image fails to load, hide it and show initials
            ;(e.target as HTMLImageElement).style.display = 'none'
          }}
        />
      ) : (
        <span className={`text-white font-semibold ${text}`}>{initials}</span>
      )}
    </div>
  )
}
