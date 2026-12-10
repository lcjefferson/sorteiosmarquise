import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Confra da Sede 2026 — Sorteios | Grupo Marquise",
  description: "Cadastro e sorteios da festa de final de ano do Grupo Marquise",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="antialiased">{children}</body>
    </html>
  );
}