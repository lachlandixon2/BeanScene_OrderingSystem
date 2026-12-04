import {
  CreateOrder,
  Order,
  OrderStatusUpdate,
  OrderUpdate,
  Pagination,
} from '../../types/api';
import { apiRequest } from './client';

export interface OrderCollection {
  orders: Order[];
  pagination: Pagination;
}

export interface OrderFilters {
  page?: number;
  limit?: number;
  status?: Order['status'];
  table?: string;
  createdBy?: string;
}

export async function listOrders(filters: OrderFilters = {}): Promise<OrderCollection> {
  const response = await apiRequest<OrderCollection>('/orders', {
    protected: true,
    query: filters,
  });
  return response.data as OrderCollection;
}

export async function getOrder(id: string): Promise<Order> {
  const response = await apiRequest<Order>(`/orders/${id}`, { protected: true });
  return response.data as Order;
}

export async function createOrder(request: CreateOrder): Promise<Order> {
  const response = await apiRequest<Order>('/orders', {
    method: 'POST',
    protected: true,
    body: request,
  });
  return response.data as Order;
}

export async function updateOrder(id: string, request: OrderUpdate): Promise<Order> {
  const response = await apiRequest<Order>(`/orders/${id}`, {
    method: 'PATCH',
    protected: true,
    body: request,
  });
  return response.data as Order;
}

export async function updateOrderStatus(id: string, request: OrderStatusUpdate): Promise<Order> {
  const response = await apiRequest<Order>(`/orders/${id}/status`, {
    method: 'PATCH',
    protected: true,
    body: request,
  });
  return response.data as Order;
}

export async function cancelOrder(id: string): Promise<Order> {
  const response = await apiRequest<Order>(`/orders/${id}/cancel`, {
    method: 'POST',
    protected: true,
  });
  return response.data as Order;
}
