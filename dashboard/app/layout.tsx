import type { ReactNode } from "react";

export const metadata = { title: "Coach dashboard" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 24, maxWidth: 880 }}>{children}</body>
    </html>
  );
}
