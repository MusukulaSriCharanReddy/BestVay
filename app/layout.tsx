import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Lato } from 'next/font/google'
import { ServiceWorkerRegistration } from '@/components/offline/ServiceWorkerRegistration'
import './globals.css'

const lato = Lato({
  subsets: ['latin'],
  weight: ['400', '700', '900'],
  variable: '--font-lato',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'BestVay — Door-to-door train trip planner',
  description:
    'Plan every leg of your trip: getting to the station, the right train, and what to do when you arrive.',
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/icon-light-32x32.png' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#051b33',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={lato.variable} suppressHydrationWarning>
      <body className="antialiased" suppressHydrationWarning>
        <ServiceWorkerRegistration />
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
