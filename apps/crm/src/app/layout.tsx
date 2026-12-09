import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Toaster } from "react-hot-toast";

const inter = localFont({
  src: "./fonts/inter-latin.woff2",
  weight: "100 900",
  variable: "--font-inter",
  display: "swap",
});

const barlow = localFont({
  src: [
    { path: "./fonts/barlow-condensed-latin-400.woff2", weight: "400" },
    { path: "./fonts/barlow-condensed-latin-500.woff2", weight: "500" },
    { path: "./fonts/barlow-condensed-latin-700.woff2", weight: "700" },
    { path: "./fonts/barlow-condensed-latin-800.woff2", weight: "800" },
  ],
  variable: "--font-barlow",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Domus CRM",
  description: "Sistema de Gestão Domus Consórcios",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${barlow.variable} h-full antialiased`}>
      <body className={`${inter.className} min-h-full flex flex-col`}>
        <Toaster position="top-right" />
        {children}
      </body>
    </html>
  );
}
