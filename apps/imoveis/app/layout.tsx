import type { Metadata } from "next";
import { Barlow_Condensed, Inter } from "next/font/google";
import AppHeader from "./components/AppHeader";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: '--font-inter',
  display: 'swap',
});

const barlowCondensed = Barlow_Condensed({
  weight: ['700'],
  subsets: ["latin"],
  variable: '--font-display',
  display: 'swap',
});

export const metadata: Metadata = {
  title: "Central de Imóveis | Encontre seu novo lar",
  description: "A melhor plataforma para encontrar imóveis agregados de diversos sites em um só lugar.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className={`${inter.variable} ${barlowCondensed.variable}`}>
        <AppHeader />
        {children}
        <footer className="app-footer">© {new Date().getFullYear()} DOMUS Imóveis · Seleção e organização de imóveis</footer>
      </body>
    </html>
  );
}
