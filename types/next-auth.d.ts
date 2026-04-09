// types/next-auth.d.ts
import 'next-auth'
import 'next-auth/jwt'

declare module 'next-auth' {
  interface User {
    token?: string
  }
  interface Session {
    user: {
      id:           string
      name:         string
      email:        string
      image?:       string
      laravelToken: string   // ← Laravel Bearer token
    }
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id:           string
    laravelToken: string
  }
}
