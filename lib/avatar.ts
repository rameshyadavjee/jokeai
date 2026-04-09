// lib/avatar.ts
// Converts Laravel storage path to full accessible URL

export function getAvatarUrl(avatar: string | null | undefined): string | null {
  if (!avatar) return null

  // Already a full URL (http/https) — return as is
  if (avatar.startsWith('http://') || avatar.startsWith('https://')) {
    return avatar
  }

  // Laravel returns paths like:
  // "/storage/avatars/filename.jpg"  OR
  // "avatars/filename.jpg"           OR
  // "/avatars/filename.jpg"

  const laravelUrl = process.env.NEXT_PUBLIC_LARAVEL_URL || 'http://localhost:8000'

  // Remove leading slash if present
  const cleanPath = avatar.startsWith('/') ? avatar : `/${avatar}`

  // If path already has /storage prefix
  if (cleanPath.startsWith('/storage/')) {
    return `${laravelUrl}${cleanPath}`
  }

  // Add /storage prefix
  return `${laravelUrl}/storage${cleanPath}`
}
