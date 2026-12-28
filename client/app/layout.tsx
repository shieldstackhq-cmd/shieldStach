import type { Metadata } from "next";
import { Inter, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const instrumentSerif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-instrument-serif", display: "swap" });
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains-mono", display: "swap" });

export const metadata: Metadata = {
  title: "ShieldX — Answer the security questionnaire. Prove it with evidence.",
  description: "When a customer asks for security proof, ShieldX runs OWASP checks, tracks SOC 2 / HIPAA / GDPR / ISO 27001 / PCI / NIST readiness, and generates a public Trust Center you share with that customer.",
  verification: {
    google: "p0NXkkuSbWG72Z05tq5sEB5y7Y5RQB46p-SjRW7jLvg",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable} overflow-x-hidden w-full`}>
      <body className="bg-[#09090B] text-[#FAFAFA] antialiased overflow-x-hidden w-full">
        {children}
      </body>
    </html>
  );
}
