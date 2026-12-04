import { HealthStatus } from '../../types/api';
import { apiRequest } from './client';

export async function checkHealth(): Promise<HealthStatus> {
  const response = await apiRequest<HealthStatus>('/', { method: 'GET' });
  return response.data as HealthStatus;
}
