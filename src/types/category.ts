/**
 * Category and Subcategory TypeScript Models
 * Phase 3.5 — Firestore Database Foundation
 */

export interface Category {
  id: string;
  name: string; // e.g. "राष्ट्रीय"
  nameEn: string; // e.g. "National"
  slug: string; // e.g. "national"
  description?: string;
  order: number;
  icon?: string;
  color?: string;
  isActive: boolean;
  metaTitle?: string;
  metaDescription?: string;
  createdAt: any;
  updatedAt: any;
}

export interface Subcategory {
  id: string;
  categoryId: string; // Parent category ID
  name: string; // e.g. "संसद"
  nameEn: string; // e.g. "Parliament"
  slug: string; // e.g. "parliament"
  description?: string;
  order: number;
  isActive: boolean;
  createdAt: any;
  updatedAt: any;
}

export interface CreateCategoryInput {
  name: string;
  nameEn: string;
  slug?: string;
  description?: string;
  order?: number;
  icon?: string;
  color?: string;
  isActive?: boolean;
  metaTitle?: string;
  metaDescription?: string;
}

export interface UpdateCategoryInput {
  name?: string;
  nameEn?: string;
  slug?: string;
  description?: string;
  order?: number;
  icon?: string;
  color?: string;
  isActive?: boolean;
  metaTitle?: string;
  metaDescription?: string;
}

export interface CreateSubcategoryInput {
  categoryId: string;
  name: string;
  nameEn: string;
  slug?: string;
  description?: string;
  order?: number;
  isActive?: boolean;
}

export interface UpdateSubcategoryInput {
  categoryId?: string;
  name?: string;
  nameEn?: string;
  slug?: string;
  description?: string;
  order?: number;
  isActive?: boolean;
}
