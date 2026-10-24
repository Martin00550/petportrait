import type { Metadata } from "next";
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/500.css";
import "@fontsource/dm-sans/600.css";
import "@fontsource/dm-sans/700.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/500-italic.css";
import "@fontsource/cormorant-garamond/600.css";
import "./globals.css";
export const metadata: Metadata = {
  title: "Pet & Palette — Their personality. Beautifully framed.",
  description:
    "Turn your favorite pet photo into a personal work of art. Choose watercolor, royal, or cartoon. A digital keepsake or a beautiful canvas, made just for you.",
  robots: {
    index: process.env.STORE_LIVE === "true",
    follow: process.env.STORE_LIVE === "true",
  },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
