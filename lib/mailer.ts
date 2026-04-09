import nodemailer from 'nodemailer'

const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST || 'smtp.mailtrap.io',
  port: Number(process.env.MAIL_PORT) || 2525,
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS,
  },
})

// ─── Send Reset Password Email ────────────────────────────────────────────────

export async function sendResetPasswordEmail(
  email: string,
  name: string,
  token: string
) {
  const resetUrl = `${process.env.NEXTAUTH_URL}/reset-password?token=${token}&email=${encodeURIComponent(email)}`

  await transporter.sendMail({
    from: `"JokeAI" <${process.env.MAIL_FROM || 'noreply@jokeai.in'}>`,
    to: email,
    subject: 'Reset your JokeAI password',
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 32px;">
        <h2 style="color: #111; margin-bottom: 8px;">Reset your password</h2>
        <p style="color: #666; margin-bottom: 24px;">Hi ${name}, click the button below to reset your JokeAI password. This link expires in 1 hour.</p>
        <a href="${resetUrl}"
           style="display: inline-block; background: #1D9E75; color: white; padding: 12px 24px;
                  border-radius: 8px; text-decoration: none; font-weight: 500;">
          Reset Password
        </a>
        <p style="color: #999; font-size: 12px; margin-top: 24px;">
          If you didn't request this, you can safely ignore this email.
        </p>
      </div>
    `,
  })
}

// ─── Send Welcome Email ───────────────────────────────────────────────────────

export async function sendWelcomeEmail(email: string, name: string) {
  await transporter.sendMail({
    from: `"JokeAI" <${process.env.MAIL_FROM || 'noreply@jokeai.in'}>`,
    to: email,
    subject: 'Welcome to JokeAI!',
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 32px;">
        <h2 style="color: #111;">Welcome to JokeAI, ${name}!</h2>
        <p style="color: #666;">Your account has been created successfully. Start generating funny joke videos today!</p>
        <a href="${process.env.NEXTAUTH_URL}/login"
           style="display: inline-block; background: #1D9E75; color: white; padding: 12px 24px;
                  border-radius: 8px; text-decoration: none; font-weight: 500;">
          Login Now
        </a>
      </div>
    `,
  })
}
