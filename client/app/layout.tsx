import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ShieldStack - SaaS Security & Compliance",
  description: "Multi-tenant security scanning and compliance automation for SaaS startups.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
