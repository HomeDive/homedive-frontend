import { cookies } from 'next/headers';
import type { Metadata } from 'next';
import './globals.css';
import Nav from '../components/ui/Nav';
import Footer from '../components/ui/Footer';
import IntroGate from '../components/IntroGate';
import { SavedItemsProviderWrapper } from '../components/providers/SavedItemsProviderWrapper';
import { ToastProvider } from '../contexts/ToastContext';
import { ToastManager } from '../components/ui/ToastManager';
import { AuthProvider } from '../contexts/AuthContext';
import { LoginModalProvider } from '../contexts/LoginModalContext';

export const metadata: Metadata = {
  title: 'HomeDive',
  description: 'Find your perfect neighborhood in the UK',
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
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const hasSeen = !!cookieStore.get('hd_seen_intro')?.value; // true if cookie exists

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
        <AuthProvider>
          <SavedItemsProviderWrapper>
            <ToastProvider>
              <LoginModalProvider>
                <IntroGate hasSeen={hasSeen}>
                  <Nav />
                  <div className="page-content-padded">{children}</div>
                  <Footer />
                </IntroGate>
              </LoginModalProvider>
              <ToastManager />
            </ToastProvider>
          </SavedItemsProviderWrapper>
        </AuthProvider>
      </body>
    </html>
  );
}
