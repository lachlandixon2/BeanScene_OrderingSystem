import AsyncStorage from '@react-native-async-storage/async-storage';

import { MenuSnapshot } from '../types/api';

export type MenuRetrievalState =
  | 'idle'
  | 'loading'
  | 'live'
  | 'not-modified'
  | 'error';

export interface MenuSnapshotRecord {
  snapshot: MenuSnapshot | null;
  etag: string | null;
  retrievalState: MenuRetrievalState;
  retrievedAt: string | null;
  error: string | null;
}

const MENU_SNAPSHOT_KEY = 'bean_scene.menu_snapshot.v1';

export async function loadMenuSnapshot(): Promise<MenuSnapshotRecord> {
  try {
    const stored = await AsyncStorage.getItem(MENU_SNAPSHOT_KEY);
    if (!stored) {
      return { snapshot: null, etag: null, retrievalState: 'idle', retrievedAt: null, error: null };
    }

    const parsed = JSON.parse(stored) as Partial<MenuSnapshotRecord>;
    return {
      snapshot: parsed.snapshot ?? null,
      etag: parsed.etag ?? null,
      retrievalState: parsed.retrievalState ?? 'idle',
      retrievedAt: parsed.retrievedAt ?? null,
      error: parsed.error ?? null,
    };
  } catch {
    return { snapshot: null, etag: null, retrievalState: 'idle', retrievedAt: null, error: null };
  }
}

export async function saveMenuSnapshot(record: MenuSnapshotRecord): Promise<void> {
  await AsyncStorage.setItem(MENU_SNAPSHOT_KEY, JSON.stringify(record));
}
