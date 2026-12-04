import {
  LoginRequest,
  LoginResult,
  SuccessEnvelope,
} from '../../types/api';
import { apiRequest } from './client';

export async function login(request: LoginRequest): Promise<LoginResult> {
  const response = await apiRequest<LoginResult>('/auth/login', {
    method: 'POST',
    body: request,
  });
  return response.data as LoginResult;
}

export async function logout(): Promise<void> {
  await apiRequest<SuccessEnvelope<Record<string, never>>>('/auth/logout', {
    method: 'POST',
    protected: true,
  });
}
