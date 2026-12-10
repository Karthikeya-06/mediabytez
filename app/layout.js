import { Fraunces, Inter, Geist_Mono, Poppins } from "next/font/google";
import "./globals.css";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import CommandPalette from "@/components/layout/CommandPalette";
import ScrollProgress from "@/components/layout/ScrollProgress";
import SmoothScroll from "@/components/providers/SmoothScroll";
import { AppProvider } from "@/components/providers/AppProvider";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});
const mono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono-geist",
  display: "swap",
});
const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata = {
  title: "Mediabytez — Every creative tool. Right in your browser.",
  description:
    "A browser-native studio of creative and utility tools — video editing with effects & transitions, audio, image, PDF, data and developer tools. No sign-up, no upload, no API keys. Your files never leave your device.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${inter.variable} ${mono.variable} ${poppins.variable}`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('mediabytez:theme');if(!t){t='light';}document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`,
          }}
        />
      </head>
      <body className="antialiased">
        <AppProvider>
          <SmoothScroll />
          <ScrollProgress />
          <Header />
          <main className="min-h-screen">{children}</main>
          <Footer />
          <CommandPalette />
        </AppProvider>
      </body>
    </html>
  );
}
