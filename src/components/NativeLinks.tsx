"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { usePlatform } from "@/lib/platform";

// Dans l'APK, les liens internes passent par le routeur de l'application
// (les adresses directes comme /inscription ne sont pas servies par le téléphone)
export default function NativeLinks() {
  const router = useRouter();
  const platform = usePlatform();

  useEffect(() => {
    if (platform !== "native") return;
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest("a");
      if (!a) return;
      const href = a.getAttribute("href");
      if (!href || !href.startsWith("/") || href.startsWith("//") || a.target === "_blank") return;
      e.preventDefault();
      router.push(href);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [platform, router]);

  return null;
}
