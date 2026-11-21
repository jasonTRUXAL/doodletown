import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Doodletown",
  description: "A town built from a streamer's community. Every viewer gets a home.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
