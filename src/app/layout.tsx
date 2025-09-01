"use client";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";
import Nav from "../components/ui/Nav";
import Footer from "../components/ui/Footer";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider
      appearance={{
        variables: {
          colorPrimary: "#24A890",
        },
      }}
    >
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
          <Nav />
          <div className="page-content-padded">{children}</div>
          <Footer />
        </body>
      </html>
    </ClerkProvider>
  );
}
