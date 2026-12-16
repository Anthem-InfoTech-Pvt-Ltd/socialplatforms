// app/layout.tsx
import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'
import { AuthProvider } from '@/store/AuthContext'
import { PostsProvider } from '@/store/PostsContext'
import { AccountsProvider } from '@/store/AccountsContext'
import { Toaster } from 'sonner'

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] })
const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: 'Social Posts - Social Media Dashboard',
  description: 'Manage all your social media accounts in one place',
  generator: 'v0.app',
  icons: {
    icon: '/image/logo.png',
    apple: '/image/logo.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#0f172a',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body className="font-sans antialiased bg-background">
        <AuthProvider>
          <PostsProvider>
            <AccountsProvider>
              {children}
              <Toaster position="top-right" richColors closeButton theme="light" />
            </AccountsProvider>
          </PostsProvider>
        </AuthProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}