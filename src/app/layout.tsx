import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HomeDive",
  description: "Find your perfect neighborhood in London",
  icons: {
    icon: [
      {
        url: '/favicon.svg',
        type: 'image/svg+xml',
      }
    ]
  }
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
        {/* Preload initial mini-wrapper images for faster decode */}
        <link
          rel="preload"
          href="/HQ-images/chingford+woodford_green.webp"
          as="image"
          fetchPriority="high"
        />
        <link
          rel="preload"
          href="/HQ-images/beckenham+penge.webp"
          as="image"
          fetchPriority="high"
        />
        <link
          rel="preload"
          href="/HQ-images/islington_north.webp"
          as="image"
          fetchPriority="high"
        />
      </head>
      <body>
        {children}
      </body>
    </html>
  );
}