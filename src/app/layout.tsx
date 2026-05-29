import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ETIKA Flow AI - Insurance and Immigration CRM",
  description: "Premium AI CRM for ACA insurance, policies, immigration workflows, documents, automations, and agent operations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased" data-scroll-behavior="smooth">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
