import type { Metadata } from 'next'
import { Geist } from 'next/font/google'
import Providers from './providers'
import './globals.css'

const geist = Geist({ subsets: ['latin'] })

export const metadata: Metadata = {
  title:       'JokeAI — AI Comedy Video Generator',
  description: 'Generate funny jokes and AI comedy videos with a lady comedian on stage.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={geist.className}>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
