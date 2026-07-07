import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Groomsmen HQ",
  description: "What you're on the hook for, and by when.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
