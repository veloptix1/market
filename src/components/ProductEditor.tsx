"use client";

import AppProductForm from "@/components/AppProductForm";
import ProductForm from "@/components/ProductForm";
import { usePlatform } from "@/lib/platform";
import type { Product } from "@/lib/products";

// Affiche l'assistant pas à pas dans l'application, le formulaire complet sur le web
export default function ProductEditor({ product }: { product?: Product }) {
  const platform = usePlatform();
  if (platform === "unknown") return <div className="min-h-[60dvh] rounded-3xl shimmer" />;
  if (platform === "native") return <AppProductForm product={product} />;
  return <ProductForm product={product} />;
}
