import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Strudcom Consultants Pvt Ltd",
  description:
    "Strudcom Consultants Pvt Ltd — Expert consulting services for structural engineering, project management, and infrastructure solutions.",
  keywords: [
    "Strudcom",
    "Strudcom Consultants",
    "structural engineering",
    "consulting",
    "project management",
    "infrastructure",
  ],
  authors: [{ name: "Strudcom Consultants Pvt Ltd" }],
  icons: {
    icon: [
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/apple-icon.png",
  },
  openGraph: {
    title: "Strudcom Consultants Pvt Ltd",
    description:
      "Expert consulting services for structural engineering, project management, and infrastructure solutions.",
    url: "https://strudcom.com",
    siteName: "Strudcom Consultants Pvt Ltd",
    images: [
      {
        url: "/SCPL LOGO.png",
        width: 1200,
        height: 630,
        alt: "Strudcom Consultants Pvt Ltd Logo",
      },
    ],
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Strudcom Consultants Pvt Ltd",
    description:
      "Expert consulting services for structural engineering, project management, and infrastructure solutions.",
    images: ["/SCPL LOGO.png"],
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
