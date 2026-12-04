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
  const endDate = /^\d{4}-\d{2}-\d{2}$/.test(filters.endDate ?? '')
    ? `${filters.endDate}T23:59:59.999Z`
    : filters.endDate;
  const response = await apiRequest<OrderReport>('/reports/orders', {
    protected: true,
    query: {
      ...filters,
      ...(endDate ? { endDate } : {}),
    },
  });
  return response.data as OrderReport;
}
