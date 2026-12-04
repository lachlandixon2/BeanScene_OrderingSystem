import { Pagination, StaffAccount, StaffCreate, StaffPatch, StaffReplace } from '../../types/api';
import { apiRequest } from './client';

export interface StaffCollection {
  accounts: StaffAccount[];
  pagination: Pagination;
}

export async function listStaff(page = 1, limit = 20): Promise<StaffCollection> {
  const response = await apiRequest<StaffCollection>('/staff', {
    protected: true,
    query: { page, limit },
  });
  return response.data as StaffCollection;
}

export async function getStaff(id: string): Promise<StaffAccount> {
  const response = await apiRequest<StaffAccount>(`/staff/${id}`, { protected: true });
  return response.data as StaffAccount;
}

export async function createStaff(request: StaffCreate): Promise<StaffAccount> {
  const response = await apiRequest<StaffAccount>('/staff', {
    method: 'POST',
    protected: true,
    body: request,
  });
  return response.data as StaffAccount;
}

export async function replaceStaff(id: string, request: StaffReplace): Promise<StaffAccount> {
  const response = await apiRequest<StaffAccount>(`/staff/${id}`, {
    method: 'PUT',
    protected: true,
    body: request,
  });
  return response.data as StaffAccount;
}

export async function patchStaff(id: string, request: StaffPatch): Promise<StaffAccount> {
  const response = await apiRequest<StaffAccount>(`/staff/${id}`, {
    method: 'PATCH',
    protected: true,
    body: request,
  });
  return response.data as StaffAccount;
}

export async function deleteStaff(id: string): Promise<void> {
  await apiRequest<null>(`/staff/${id}`, {
    method: 'DELETE',
    protected: true,
  });
}
