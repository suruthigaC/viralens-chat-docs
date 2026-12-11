import "./globals.css";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "ViralLens — Chat with your documents", description: "Ask questions across your private PDFs." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
