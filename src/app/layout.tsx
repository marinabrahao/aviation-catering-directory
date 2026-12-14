import type { Metadata, Viewport } from "next";
import { Lora, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Bem Cabin Systems",
    template: "%s · Bem Cabin Systems",
  },
  description:
    "Cabin operations, crew coordination, and supplier management for executive aviation.",
  applicationName: "Bem Cabin Systems",
  icons: {
    icon: [{ url: "/brand-icon.jpeg", type: "image/jpeg" }],
    apple: [{ url: "/brand-icon.jpeg", type: "image/jpeg" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#F7F5F0",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${lora.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-cream font-sans text-ink">{children}</body>
    </html>
  );
}
