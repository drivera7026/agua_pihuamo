// src/app/layout.tsx
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import AuthGuard from "@/components/AuthGuard"; // <--- IMPORTAR

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Sistema Agua Pihuamo",
  description: "Control de Cobros y Caja",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className={inter.className}>
        {/* Envolvemos la app con AuthGuard */}
        <AuthGuard>
          {children}
        </AuthGuard>
      </body>
    </html>
  );
}