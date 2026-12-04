import * as SecureStore from 'expo-secure-store';

import { StaffAccount } from '../types/api';

const SESSION_KEY = 'bean_scene.auth_session';

export interface SecureSession {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: string;
  expiresAt: number | null;
  staff: StaffAccount;
}

export async function saveSecureSession(session: SecureSession): Promise<void> {
  await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session));
}

export async function getSecureSession(): Promise<SecureSession | null> {
  const stored = await SecureStore.getItemAsync(SESSION_KEY);
  if (!stored) return null;

  try {
    const session = JSON.parse(stored) as Partial<SecureSession>;
    if (
      typeof session.accessToken !== 'string'
      || session.tokenType !== 'Bearer'
      || typeof session.expiresIn !== 'string'
      || !session.staff
      || typeof session.staff.id !== 'string'
      || typeof session.staff.name !== 'string'
      || typeof session.staff.email !== 'string'
      || (session.staff.role !== 'staff' && session.staff.role !== 'manager')
    ) {
      await clearSecureSession();
      return null;
    }

    return session as SecureSession;
  } catch {
    await clearSecureSession();
    return null;
  }
}

export async function clearSecureSession(): Promise<void> {
  await SecureStore.deleteItemAsync(SESSION_KEY);
}
