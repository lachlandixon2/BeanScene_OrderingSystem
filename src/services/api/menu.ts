import {
  MenuItem,
  MenuItemCreate,
  MenuItemPatch,
  MenuSnapshot,
  Pagination,
} from '../../types/api';
import { ApiResponse, apiRequest } from './client';

export interface MenuCollection {
  menuItems: MenuItem[];
  pagination: Pagination;
}

export interface MenuFilters {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  dietary?: string;
  allergen?: string;
  availability?: boolean;
  sortBy?: 'name' | 'price' | 'category';
  sortOrder?: 'asc' | 'desc';
}

export async function listMenuItems(filters: MenuFilters = {}): Promise<MenuCollection> {
  const response = await apiRequest<MenuCollection>('/menu-items', {
    protected: true,
    query: filters,
  });
  return response.data as MenuCollection;
}

export async function getMenuItem(id: string): Promise<MenuItem> {
  const response = await apiRequest<MenuItem>(`/menu-items/${id}`, { protected: true });
  return response.data as MenuItem;
}

export async function createMenuItem(request: MenuItemCreate): Promise<MenuItem> {
  const response = await apiRequest<MenuItem>('/menu-items', {
    method: 'POST',
    protected: true,
    body: request,
  });
  return response.data as MenuItem;
}

export async function replaceMenuItem(id: string, request: MenuItemCreate): Promise<MenuItem> {
  const response = await apiRequest<MenuItem>(`/menu-items/${id}`, {
    method: 'PUT',
    protected: true,
    body: request,
  });
  return response.data as MenuItem;
}

export async function patchMenuItem(id: string, request: MenuItemPatch): Promise<MenuItem> {
  const response = await apiRequest<MenuItem>(`/menu-items/${id}`, {
    method: 'PATCH',
    protected: true,
    body: request,
  });
  return response.data as MenuItem;
}

export async function deleteMenuItem(id: string): Promise<void> {
  await apiRequest<null>(`/menu-items/${id}`, {
    method: 'DELETE',
    protected: true,
  });
}

export async function getMenuSnapshot(etag?: string): Promise<ApiResponse<MenuSnapshot>> {
  return apiRequest<MenuSnapshot>('/menu-items/snapshot', {
    protected: true,
    headers: etag ? { 'If-None-Match': etag } : undefined,
  });
}
