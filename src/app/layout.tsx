import type { Metadata } from "next";
import { Manrope, Source_Sans_3 } from "next/font/google";
import { AppShell } from "@/components/shell/app-shell";
import "./globals.css";

const display = Manrope({
  variable: "--font-display",
  subsets: ["latin"],
});

const body = Source_Sans_3({
  variable: "--font-body",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Level-Up · Winter Break Navigator",
  description:
    "A profile-inspired, evidence-aware roadmap that fits inside your winter break.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
