import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://decipher.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Decipher — Interactive Cryptanalysis Workbench",
    template: "%s · Decipher",
  },
  description:
    "Break and build classical ciphers in your browser. Caesar, Vigenère, substitution, Playfair, Rail Fence, XOR, DES and RSA — with frequency analysis, automatic cipher detection and a quadgram hill-climbing solver. Everything runs client-side.",
  keywords: [
    "cryptanalysis",
    "cipher",
    "Vigenère",
    "substitution cipher",
    "frequency analysis",
    "DES",
    "RSA",
    "quadgram",
    "codebreaking",
  ],
  authors: [{ name: "Shashvat Singham" }],
  openGraph: {
    title: "Decipher — Interactive Cryptanalysis Workbench",
    description:
      "Break and build classical ciphers in your browser, with frequency analysis, auto-detection and a quadgram solver.",
    url: SITE_URL,
    siteName: "Decipher",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Decipher — Interactive Cryptanalysis Workbench",
    description: "Break and build classical ciphers in your browser.",
  },
};

function Nav() {
  return (
    <header className="sticky top-0 z-40 border-b border-line-soft/70 bg-ink/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-5">
        <Link href="/" className="group flex shrink-0 items-center gap-2 sm:gap-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-line bg-panel font-mono text-accent shadow-inner">
            &lt;/&gt;
          </span>
          {/* Narrower than a 360px phone there is no room for both the wordmark
              and the links, and the links are what you came for. */}
          <span className="hidden font-mono text-[15px] font-semibold tracking-tight min-[360px]:inline">
            Decipher
          </span>
        </Link>
        <nav className="flex items-center gap-0.5 text-[13px] sm:gap-1 sm:text-sm">
          <Link
            href="/workbench"
            className="rounded-md px-2 py-2 text-fg-dim transition-colors hover:text-fg sm:px-3"
          >
            Workbench
          </Link>
          <Link
            href="/#ciphers"
            className="hidden rounded-md px-2 py-2 text-fg-dim transition-colors hover:text-fg sm:block sm:px-3"
          >
            Ciphers
          </Link>
          <Link
            href="/about"
            className="rounded-md px-2 py-2 text-fg-dim transition-colors hover:text-fg sm:px-3"
          >
            About
          </Link>
          <a
            href="https://github.com/shashvat-singham/Decipher"
            target="_blank"
            rel="noreferrer"
            className="ml-0.5 rounded-md border border-line bg-panel px-2 py-2 text-fg-dim transition-colors hover:border-accent/50 hover:text-fg sm:ml-1 sm:px-3"
          >
            GitHub
          </a>
        </nav>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="border-t border-line-soft/70">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 text-sm text-muted sm:flex-row">
        <p className="font-mono">
          Decipher — cryptanalysis in the browser.
        </p>
        <div className="flex items-center gap-5">
          <Link href="/about" className="transition-colors hover:text-fg">
            About the author
          </Link>
          <a
            href="https://github.com/shashvat-singham/Decipher"
            target="_blank"
            rel="noreferrer"
            className="transition-colors hover:text-fg"
          >
            Source
          </a>
        </div>
      </div>
    </footer>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${mono.variable}`}>
      <body className="min-h-screen">
        <div className="bg-field" aria-hidden />
        <Nav />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
