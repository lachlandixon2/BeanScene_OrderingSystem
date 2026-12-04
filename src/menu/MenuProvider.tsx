import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { useAuth } from '../auth/AuthProvider';
import { useConnectivity } from '../connectivity/ConnectivityProvider';
import { getConnectivityState } from '../connectivity/connectivityStore';
import { getMenuSnapshot } from '../services/api/menu';
import { MenuSnapshot } from '../types/api';
import {
  loadMenuSnapshot,
  MenuRetrievalState,
  MenuSnapshotRecord,
  saveMenuSnapshot,
} from '../storage/menuSnapshot';

interface MenuContextValue {
  snapshot: MenuSnapshot | null;
  etag: string | null;
  retrievalState: MenuRetrievalState;
  retrievedAt: string | null;
  retrievalError: string | null;
  revalidate: () => Promise<void>;
}

const MenuContext = createContext<MenuContextValue | null>(null);

export function MenuProvider({ children }: { children: React.ReactNode }) {
  const { staff } = useAuth();
  const staffRef = useRef(staff);
  const { state: connectivityState } = useConnectivity();
  const recordRef = useRef<MenuSnapshotRecord>({
    snapshot: null,
    etag: null,
    retrievalState: 'idle',
    retrievedAt: null,
    error: null,
  });
  const revalidationInFlight = useRef(false);
  const [record, setRecord] = useState<MenuSnapshotRecord>({
    snapshot: null,
    etag: null,
    retrievalState: 'idle',
    retrievedAt: null,
    error: null,
  });

  useEffect(() => {
    staffRef.current = staff;
  }, [staff]);

  useEffect(() => {
    let active = true;
    void loadMenuSnapshot().then((stored) => {
      if (active) {
        recordRef.current = stored;
        setRecord(stored);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const revalidate = useCallback(async () => {
    if (!staffRef.current || getConnectivityState() === 'disconnected') return;
    if (revalidationInFlight.current) return;
    revalidationInFlight.current = true;

    const currentRecord = recordRef.current;
    const loadingRecord: MenuSnapshotRecord = {
      ...currentRecord,
      retrievalState: 'loading',
      error: null,
    };
    recordRef.current = loadingRecord;
    setRecord(loadingRecord);
    await saveMenuSnapshot(loadingRecord);

    try {
      const response = await getMenuSnapshot(currentRecord.etag ?? undefined);
      let nextRecord: MenuSnapshotRecord;

      if (response.status === 304) {
        nextRecord = {
          snapshot: currentRecord.snapshot,
          etag: currentRecord.etag,
          retrievalState: 'not-modified',
          retrievedAt: new Date().toISOString(),
          error: null,
        };
      } else if (response.status === 200 && response.data) {
        nextRecord = {
          snapshot: response.data,
          etag: response.etag,
          retrievalState: 'live',
          retrievedAt: new Date().toISOString(),
          error: null,
        };
      } else {
        throw new Error('The menu service returned an unexpected response.');
      }

      recordRef.current = nextRecord;
      setRecord(nextRecord);
      await saveMenuSnapshot(nextRecord);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to update the menu.';
      const errorRecord: MenuSnapshotRecord = {
        ...currentRecord,
        retrievalState: 'error',
        error: message,
      };
      recordRef.current = errorRecord;
      setRecord(errorRecord);
      await saveMenuSnapshot(errorRecord);
    } finally {
      revalidationInFlight.current = false;
    }
  }, []);

  useEffect(() => {
    if (!staff || connectivityState !== 'connected') return;
    void revalidate();
  }, [connectivityState, revalidate, staff]);

  const value = useMemo(
    () => ({
      snapshot: record.snapshot,
      etag: record.etag,
      retrievalState: record.retrievalState,
      retrievedAt: record.retrievedAt,
      retrievalError: record.error,
      revalidate,
    }),
    [record, revalidate],
  );

  return <MenuContext.Provider value={value}>{children}</MenuContext.Provider>;
}

export function useMenu(): MenuContextValue {
  const value = useContext(MenuContext);
  if (!value) throw new Error('useMenu must be used inside MenuProvider');
  return value;
}
