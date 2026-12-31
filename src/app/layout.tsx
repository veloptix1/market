import type { Metadata } from "next";
import RouteGate from "@/components/RouteGate";
import "./globals.css";

export const metadata: Metadata = {
  title: "MARKET",
  description: "Achetez à la source, livré chez vous.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <RouteGate>{children}</RouteGate>
      </body>
    </html>
  );
}
