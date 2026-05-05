import type { Metadata, Viewport } from "next";
import { Orbitron, DM_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import { Providers } from "./providers";

const orbitron = Orbitron({
  variable: "--font-orbitron",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "QUANTRA — Intelligent Trading",
  description: "Precision. Profit. Power.",
  icons: {
    icon: [{ url: "/logoT1.png", type: "image/png" }],
    shortcut: [{ url: "/logoT1.png", type: "image/png" }],
    apple: [{ url: "/logoT1.png", type: "image/png" }],
  },
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${orbitron.variable} ${dmSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-screen bg-dark-900 text-gray-100">
        <Providers>
          {children}
          <Toaster
            position="top-right"
            toastOptions={{
              className: "glass border border-dark-700",
              style: {
                background: "#111827",
                color: "#E2E8F0",
                border: "1px solid #1A2235",
              },
              success: {
                iconTheme: {
                  primary: "#F4B942",
                  secondary: "#111827",
                },
              },
              error: {
                iconTheme: {
                  primary: "#ef4444",
                  secondary: "#111827",
                },
              },
            }}
          />
        </Providers>
      </body>
    </html>
  );
}
