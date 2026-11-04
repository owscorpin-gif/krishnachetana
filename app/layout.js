import { Playfair_Display, Inter } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthProvider } from "@/components/AuthContext";
import PWARegistry from "@/components/PWARegistry";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-serif",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

export const metadata = {
  metadataBase: new URL('https://krishnachetana.in'),
  title: {
    default: "Krishna Chetana | Spiritual Learning Platform",
    template: "%s | Krishna Chetana",
  },
  description: "Modern Spiritual Learning Platform for Vedic Wisdom, Conscious Living, and transformative spiritual courses.",
  keywords: ["Vedic Wisdom", "Spiritual Learning", "Krishna Consciousness", "Meditation", "Yoga", "Online Courses", "Spirituality"],
  openGraph: {
    title: "Krishna Chetana | Spiritual Learning Platform",
    description: "Modern Spiritual Learning Platform for Vedic Wisdom, Conscious Living, and transformative spiritual courses.",
    url: 'https://krishnachetana.in',
    siteName: 'Krishna Chetana',
    images: [
      {
        url: '/logo.png', // Fallback global open graph image
        width: 800,
        height: 600,
        alt: 'Krishna Chetana Logo',
      },
    ],
    locale: 'en_IN',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: "Krishna Chetana | Spiritual Learning Platform",
    description: "Modern Spiritual Learning Platform for Vedic Wisdom & Conscious Living",
  },
  manifest: "/manifest.json",
  appleWebApp: {
    title: "Krishna Chetana",
    statusBarStyle: "black-translucent",
    startupImage: ["/logo.png"]
  }
};

export const viewport = {
  themeColor: "#8B2E15"
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${playfair.variable} ${inter.variable}`} suppressHydrationWarning>
        <ThemeProvider>
          <AuthProvider>
            <PWARegistry />
            <Navbar />
            {children}
            <Footer />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
