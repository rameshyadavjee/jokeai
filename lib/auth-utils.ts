import bcrypt from 'bcryptjs'
import crypto from 'crypto'

// ─── Password Helpers ─────────────────────────────────────────────────────────

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12)
}

export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword)
}

// ─── Token Helpers ────────────────────────────────────────────────────────────

export function generateToken(length: number = 64): string {
  return crypto.randomBytes(length).toString('hex')
}

export function tokenExpiry(minutes: number = 60): Date {
  return new Date(Date.now() + minutes * 60 * 1000)
}

// ─── Validation Helpers ───────────────────────────────────────────────────────

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export function isStrongPassword(password: string): boolean {
  return password.length >= 4
}
