export interface Category {
  id: string;
  name: string;
  _count?: { products: number };
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  description: string | null;
  price: number;
  stock: number;
  minStock: number;
  categoryId: string;
  category: Category;
}

export interface ProductInput {
  name: string;
  sku: string;
  description: string;
  price: number;
  stock: number;
  minStock: number;
  categoryId: string;
}

export interface AiDescriptionInput {
  name: string;
  categoryName?: string;
  sku?: string;
  price?: number;
}

export interface AiDescriptionResponse {
  description: string;
  model: string;
}

export interface AiAnalyzeResponse {
  answer: string;
  model: string;
  summary: {
    totalCategories: number;
    totalProducts: number;
    lowStockCount: number;
  };
}

