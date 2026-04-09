import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { generateToken, tokenExpiry, hashPassword } from '@/lib/auth-utils'
import { sendResetPasswordEmail } from '@/lib/mailer'

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json()

    if (!email) {
      return NextResponse.json(
        { success: false, message: 'Email is required.' },
        { status: 400 }
      )
    }

    const user = await prisma.user.findUnique({ where: { email } })

    // Always return success to prevent email enumeration
    if (!user) {
      return NextResponse.json({
        success: true,
        message: 'If this email exists, a reset link has been sent.',
      })
    }

    const token  = generateToken()
    const expiry = tokenExpiry(60) // 1 hour

    await prisma.user.update({
      where: { email },
      data: {
        resetPasswordToken:   token,
        resetPasswordExpires: expiry,
      },
    })

    await sendResetPasswordEmail(email, user.name, token)

    return NextResponse.json({
      success: true,
      message: 'Password reset link sent to your email.',
    })
  } catch (error) {
    console.error('Forgot password error:', error)
    return NextResponse.json(
      { success: false, message: 'Something went wrong. Please try again.' },
      { status: 500 }
    )
  }
}
