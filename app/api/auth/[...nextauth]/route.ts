// app/api/auth/[...nextauth]/route.ts
import NextAuth, { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import { authApi } from '@/lib/api'

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email:    { label: 'Email',    type: 'email'    },
        password: { label: 'Password', type: 'password' },
      },

      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error('Email and password are required.')
        }

        // Call Laravel login API
        const { data, error } = await authApi.login({
          email:    credentials.email,
          password: credentials.password,
        })

        if (error || !data) {
          throw new Error(error || 'Login failed.')
        }

        // Return user object with Laravel token
        // This gets stored in the JWT
        return {
          id:    String(data.user.id),
          name:  data.user.name,
          email: data.user.email,
          image: data.user.avatar,
          // Store Laravel token in a custom field
          token: data.token,
        }
      },
    }),
  ],

  callbacks: {
    // Store Laravel token + user id in JWT
    async jwt({ token, user }) {
      if (user) {
        token.id          = user.id
        token.laravelToken = (user as any).token
      }
      return token
    },

    // Expose token + id in session so components can use it
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id          = token.id as string
        session.user.laravelToken = token.laravelToken as string
      }
      return session
    },
  },

  pages: {
    signIn: '/login',
    error:  '/login',
  },

  session: {
    strategy: 'jwt',
    maxAge:   30 * 24 * 60 * 60, // 30 days
  },

  secret: process.env.NEXTAUTH_SECRET,
}

const handler = NextAuth(authOptions)
export { handler as GET, handler as POST }
