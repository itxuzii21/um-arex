import { Product } from "../types";

export const CATEGORY_ORDER = [
  "Casual",
  "Semi Automatic",
  "Automatic",
  "Ladies",
  "Master Copy",
  "Accessories",
];

export const ACCESSORIES_CATEGORY_NAME = "Accessories";

export function sortCategories(names: string[]): string[] {
  return [...names].sort((a, b) => {
    const ai = CATEGORY_ORDER.indexOf(a);
    const bi = CATEGORY_ORDER.indexOf(b);
    if (ai !== -1 || bi !== -1) {
      return (ai === -1 ? Number.MAX_SAFE_INTEGER : ai) - (bi === -1 ? Number.MAX_SAFE_INTEGER : bi);
    }
    return a.localeCompare(b);
  });
}

export function getCategories(products: Product[]): { name: string; image: string; count: number }[] {
  const map = new Map<string, { image: string; count: number }>();
  for (const p of products) {
    const trimmedCategory = p.category.trim();
    const category =
      trimmedCategory.toLowerCase() === ACCESSORIES_CATEGORY_NAME.toLowerCase()
        ? ACCESSORIES_CATEGORY_NAME
        : trimmedCategory;
    const existing = map.get(category);
    if (existing) {
      existing.count += 1;
    } else {
      map.set(category, { image: p.image, count: 1 });
    }
  }
  if (!map.has(ACCESSORIES_CATEGORY_NAME)) {
    map.set(ACCESSORIES_CATEGORY_NAME, { image: "", count: 0 });
  }
  return sortCategories(Array.from(map.keys())).map((name) => ({
    name,
    image: map.get(name)!.image,
    count: map.get(name)!.count,
  }));
}

export function productHref(product: Product): string {
  return `/watch?id=${encodeURIComponent(product.id)}`;
}