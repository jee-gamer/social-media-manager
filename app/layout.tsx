import type { Metadata } from "next";
import Link from "next/link";
import { History, PlusCircle, Settings } from "lucide-react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Social Media Manager",
  description: "Private local dashboard for short-form video publishing."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="shell">
          <header className="topbar">
            <Link className="brand" href="/">
              Social Media Manager
            </Link>
            <nav className="nav" aria-label="Primary">
              <Link href="/">
                <History size={16} aria-hidden />
                Posts
              </Link>
              <Link href="/posts">
                <PlusCircle size={16} aria-hidden />
                New
              </Link>
              <Link href="/settings">
                <Settings size={16} aria-hidden />
                Settings
              </Link>
            </nav>
          </header>
          <main className="content">{children}</main>
        </div>
      </body>
    </html>
  );
}
