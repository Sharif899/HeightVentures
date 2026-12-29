export type Category = { slug: string; name: string; description: string; image: string; alt: string };

export type PackagingOption = { id: string; label: string; price: number; originalPrice?: number; wholesalePrice?: number; stock?: number };

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: string;
  categorySlug: string;
  description: string;
  keywords: string[];
  image: string;
  alt: string;
  available: boolean;
  featured?: boolean;
  bestSeller?: boolean;
  stock?: number;
  gallery?: string[];
  createdAt: string;
  packaging: PackagingOption[];
};

export type CartLine = {
  productId: string;
  slug: string;
  name: string;
  image: string;
  alt: string;
  packagingId: string;
  packagingLabel: string;
  unitPrice: number;
  quantity: number;
};

export type CheckoutDetails = { name: string; phone: string; address: string; area: string; instructions?: string };
