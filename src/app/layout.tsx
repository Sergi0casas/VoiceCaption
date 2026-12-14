import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SuPiscina — Formulario Inteligente por Voz",
  description:
    "Aplicación móvil de SuPiscina para capturar datos y llenar formularios por voz con Inteligencia Artificial.",
  icons: {
    icon: "/logo-supiscina.png",
    apple: "/logo-supiscina.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "SuPiscina Voz",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#e6f5ff",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode}>) {
  return (
    <html lang="es">
      <body className="min-h-dvh liquid-ambient-bg">{children}</body>
    </html>
  );
}
