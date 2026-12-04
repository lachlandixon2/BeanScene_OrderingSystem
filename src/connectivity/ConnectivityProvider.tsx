import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

import {
  ConnectivityState,
  setConnectivityState,
  subscribeToConnectivity,
} from './connectivityStore';

interface ConnectivityContextValue {
  state: ConnectivityState;
  isConnected: boolean;
}

const ConnectivityContext = createContext<ConnectivityContextValue | null>(null);

function toConnectivityState(state: NetInfoState): ConnectivityState {
  if (state.isConnected === null || state.isInternetReachable === null) {
    return 'uncertain';
  }
  if (state.isConnected && state.isInternetReachable !== false) return 'connected';
  return 'disconnected';
}

export function ConnectivityProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<ConnectivityState>('uncertain');

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((netInfoState) => {
      setConnectivityState(toConnectivityState(netInfoState));
    });

    void NetInfo.fetch().then((netInfoState) => {
      setConnectivityState(toConnectivityState(netInfoState));
    });

    const unsubscribeStore = subscribeToConnectivity(setState);
    return () => {
      unsubscribe();
      unsubscribeStore();
    };
  }, []);

  const value = useMemo(
    () => ({ state, isConnected: state === 'connected' }),
    [state],
  );

  return (
    <ConnectivityContext.Provider value={value}>
      {children}
    </ConnectivityContext.Provider>
  );
}

export function useConnectivity(): ConnectivityContextValue {
  const value = useContext(ConnectivityContext);
  if (!value) throw new Error('useConnectivity must be used inside ConnectivityProvider');
  return value;
}
