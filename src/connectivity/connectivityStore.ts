export type ConnectivityState = 'connected' | 'disconnected' | 'uncertain';

type ConnectivityListener = (state: ConnectivityState) => void;

let connectivityState: ConnectivityState = 'uncertain';
const listeners = new Set<ConnectivityListener>();

export function getConnectivityState(): ConnectivityState {
  return connectivityState;
}

export function setConnectivityState(state: ConnectivityState): void {
  if (connectivityState === state) return;
  connectivityState = state;
  listeners.forEach((listener) => listener(state));
}

export function subscribeToConnectivity(listener: ConnectivityListener): () => void {
  listeners.add(listener);
  listener(connectivityState);
  return () => {
    listeners.delete(listener);
  };
}
