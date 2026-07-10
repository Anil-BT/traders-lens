import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/context/ThemeContext";
import { AuthProvider } from "@/context/AuthContext";
import { TradesProvider } from "@/context/TradesContext";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGate } from "@/components/auth/AuthGate";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Traders Lens — Trading Journal",
  description:
    "Traders Lens is a trading journal for intraday, swing, and positional traders. Cloud sync with Firebase, rich analytics, R-multiples, and equity curves.",
  applicationName: "Traders Lens",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          <AuthProvider>
            <TradesProvider>
              <AppShell>
                <AuthGate>{children}</AuthGate>
              </AppShell>
            </TradesProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
