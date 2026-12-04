import { Pagination, Table, TableCreate, TablePatch } from '../../types/api';
import { apiRequest } from './client';

export interface TableCollection {
  tables: Table[];
  pagination: Pagination;
}

export async function listTables(page = 1, limit = 20): Promise<TableCollection> {
  const response = await apiRequest<TableCollection>('/tables', {
    protected: true,
    query: { page, limit },
  });
  return response.data as TableCollection;
}

export async function getTable(id: string): Promise<Table> {
  const response = await apiRequest<Table>(`/tables/${id}`, { protected: true });
  return response.data as Table;
}

export async function createTable(request: TableCreate): Promise<Table> {
  const response = await apiRequest<Table>('/tables', {
    method: 'POST',
    protected: true,
    body: request,
  });
  return response.data as Table;
}

export async function replaceTable(id: string, request: TableCreate): Promise<Table> {
  const response = await apiRequest<Table>(`/tables/${id}`, {
    method: 'PUT',
    protected: true,
    body: request,
  });
  return response.data as Table;
}

export async function patchTable(id: string, request: TablePatch): Promise<Table> {
  const response = await apiRequest<Table>(`/tables/${id}`, {
    method: 'PATCH',
    protected: true,
    body: request,
  });
  return response.data as Table;
}

export async function deleteTable(id: string): Promise<void> {
  await apiRequest<null>(`/tables/${id}`, {
    method: 'DELETE',
    protected: true,
  });
}
