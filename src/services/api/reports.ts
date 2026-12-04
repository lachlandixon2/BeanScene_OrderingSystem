import { OrderReport, OrderStatus } from '../../types/api';
import { apiRequest } from './client';

export interface OrderReportFilters {
  startDate?: string;
  endDate?: string;
  createdBy?: string;
  table?: string;
  status?: OrderStatus;
}

export async function getOrderReport(filters: OrderReportFilters = {}): Promise<OrderReport> {
  const response = await apiRequest<OrderReport>('/reports/orders', {
    protected: true,
    query: filters,
  });
  return response.data as OrderReport;
}
