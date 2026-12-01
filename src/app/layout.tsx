import type { Metadata } from 'next';
import { Inter } from 'next/font/google'

const inter = Inter({ subsets: ['latin'] })
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { ThemeProvider } from '@/components/theme-provider';
import { AnalyticsConsentProvider } from '@/components/analytics/analytics-consent-provider';
import { cn } from '@/lib/utils';

function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const vercelProduction = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();

  if (configured && !configured.includes('localhost')) {
    return configured;
  }

  if (vercelProduction) {
    return `https://${vercelProduction}`;
  }

  return configured || 'http://localhost:3000';
}

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: 'JobTracker',
  description: 'Gestiona tus postulaciones laborales de forma inteligente',
  openGraph: {
    type: 'website',
    locale: 'es_AR',
    siteName: 'JobTracker',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'JobTracker: de postulación en postulación, sin perder el hilo.',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    images: ['/og-image.jpg'],
  },
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/icon.png', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-icon.png' },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
      </head>
      {/* Browser extensions such as Grammarly inject attributes into body before hydration. */}
      <body
        className={cn(inter.className, "font-body antialiased")}
        suppressHydrationWarning
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <AnalyticsConsentProvider>
            {children}
            <Toaster />
          </AnalyticsConsentProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
