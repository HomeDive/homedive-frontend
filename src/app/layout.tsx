import type { Metadata } from 'next';
import Image from 'next/image';
import './globals.css';
import Nav from '../components/ui/Nav';
import Footer from '../components/ui/Footer';
import IntroGate from '../components/IntroGate';
import { SavedItemsProviderWrapper } from '../components/providers/SavedItemsProviderWrapper';
import { ToastProvider } from '../contexts/ToastContext';
import { ToastManager } from '../components/ui/ToastManager';
import { AuthProvider } from '../contexts/AuthContext';
import { LoginModalProvider } from '../contexts/LoginModalContext';
import { HomeDivePlusModalProvider } from '../contexts/HomeDivePlusModalContext';
import { SearchLoadingProvider } from '../contexts/SearchLoadingContext';
import { getImagePath } from '../lib/utils';
import { requireEnv } from '../lib/requiredEnv';

export const metadata: Metadata = {
  metadataBase: new URL(
    requireEnv('NEXT_PUBLIC_SITE_URL', process.env.NEXT_PUBLIC_SITE_URL),
  ),
  title: 'HomeDive',
  description: 'Find your perfect neighborhood in the UK',
  alternates: {
    canonical: '/',
  },
  icons: {
    icon: [
      {
        url: '/favicon.svg',
        type: 'image/svg+xml',
      },
    ],
    shortcut: '/favicon.svg',
    apple: '/favicon.svg',
  },
  openGraph: {
    type: 'website',
    url: '/',
    siteName: 'HomeDive',
    title: 'HomeDive',
    description: 'Find your perfect neighborhood in the UK',
    images: [
      {
        url: '/images-src/og/homedive-og.jpg',
        width: 1200,
        height: 630,
        type: 'image/jpeg',
        alt: 'HomeDive',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'HomeDive',
    description: 'Find your perfect neighborhood in the UK',
    images: ['/images-src/og/homedive-og.jpg'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link
          rel="preload"
          href="/fonts/sf-pro-text-medium.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body>
        <div className="mobile-message-wrapper">
          <div className="minis mobile-minis-top">
            <div className="mini-wrapper centre">
              <img src={getImagePath('E14001334', 'mini')} alt="Mini Card" />
            </div>
            <div className="mini-wrapper left">
              <img
                src={getImagePath('E14001086', 'mini')}
                alt="Mini Card Left"
              />
            </div>
            <div className="mini-wrapper right">
              <img
                src={getImagePath('E14001310', 'mini')}
                alt="Mini Card Right"
              />
            </div>
          </div>
          <div className="flex-v-16">
            <Image
              src="/logo/wordmark.svg"
              alt="HomeDive"
              width={160.44}
              height={40}
              className="nav-logo-img"
              priority
            />
            <p className="body-small neutral-800 is-415">
              HomeDive is best experienced on a larger screen right now. We're
              in beta, and mobile is on the way. See you on desktop!
            </p>
          </div>
          <div className="minis">
            <div className="mini-wrapper centre">
              <img src={getImagePath('E14001081', 'mini')} alt="Mini Card" />
            </div>
            <div className="mini-wrapper left">
              <img
                src={getImagePath('E14001085', 'mini')}
                alt="Mini Card Left"
              />
            </div>
            <div className="mini-wrapper right">
              <img
                src={getImagePath('E14001503', 'mini')}
                alt="Mini Card Right"
              />
            </div>
          </div>
        </div>
        <div className="app-content-wrapper">
          <AuthProvider>
            <SavedItemsProviderWrapper>
              <ToastProvider>
                <LoginModalProvider>
                  <HomeDivePlusModalProvider>
                    <SearchLoadingProvider>
                      <IntroGate>
                        <Nav />
                        <div className="page-content-padded">{children}</div>
                        <Footer />
                      </IntroGate>
                    </SearchLoadingProvider>
                  </HomeDivePlusModalProvider>
                </LoginModalProvider>
                <ToastManager />
              </ToastProvider>
            </SavedItemsProviderWrapper>
          </AuthProvider>
        </div>
      </body>
    </html>
  );
}
