import { Category, CategoryCreate, CategoryPatch, Pagination } from '../../types/api';
import { apiRequest } from './client';

export interface CategoryCollection {
  categories: Category[];
  pagination: Pagination;
}

export async function listCategories(page = 1, limit = 20): Promise<CategoryCollection> {
  const response = await apiRequest<CategoryCollection>('/categories', {
    protected: true,
    query: { page, limit },
  });
  return response.data as CategoryCollection;
}

export async function getCategory(id: string): Promise<Category> {
  const response = await apiRequest<Category>(`/categories/${id}`, { protected: true });
  return response.data as Category;
}

export async function createCategory(request: CategoryCreate): Promise<Category> {
  const response = await apiRequest<Category>('/categories', {
    method: 'POST',
    protected: true,
    body: request,
  });
  return response.data as Category;
}

export async function replaceCategory(id: string, request: CategoryCreate): Promise<Category> {
  const response = await apiRequest<Category>(`/categories/${id}`, {
    method: 'PUT',
    protected: true,
    body: request,
  });
  return response.data as Category;
}

export async function patchCategory(id: string, request: CategoryPatch): Promise<Category> {
  const response = await apiRequest<Category>(`/categories/${id}`, {
    method: 'PATCH',
    protected: true,
    body: request,
  });
  return response.data as Category;
}

export async function deleteCategory(id: string): Promise<void> {
  await apiRequest<null>(`/categories/${id}`, {
    method: 'DELETE',
    protected: true,
  });
}
