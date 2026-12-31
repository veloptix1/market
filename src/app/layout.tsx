import type { Metadata } from "next";
import { AppTitle } from "@/components/AppName";
import BackHandler from "@/components/BackHandler";
import NativeLinks from "@/components/NativeLinks";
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
        <AppTitle />
        <BackHandler />
        <NativeLinks />
        <RouteGate>{children}</RouteGate>
      </body>
    </html>
  );
}
