import { createContext, ReactNode, useContext, useState } from 'react';

import { MenuItem, MenuItemTags } from '../types/api';

export interface DraftOrderItem {
  menuItem: MenuItem;
  quantity: number;
  dietaryRequirements?: MenuItemTags;
  specialRequest?: string;
  note?: string;
}

interface OrderDraftContextValue {
  items: DraftOrderItem[];
  specialRequest: string;
  notes: string;
  addItem: (item: MenuItem) => boolean;
  removeItem: (menuItemId: string) => void;
  setQuantity: (menuItemId: string, quantity: number) => void;
  updateItem: (menuItemId: string, updates: Partial<Omit<DraftOrderItem, 'menuItem'>>) => void;
  setSpecialRequest: (value: string) => void;
  setNotes: (value: string) => void;
  clearDraft: () => void;
}

const OrderDraftContext = createContext<OrderDraftContextValue | null>(null);

export function OrderProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<DraftOrderItem[]>([]);
  const [specialRequest, setSpecialRequest] = useState('');
  const [notes, setNotes] = useState('');

  function addItem(item: MenuItem) {
    if (!item.availability) return false;

    setItems((current) => {
      const existing = current.find((entry) => entry.menuItem.id === item.id);
      if (existing) {
        return current.map((entry) =>
          entry.menuItem.id === item.id
            ? { ...entry, quantity: entry.quantity + 1 }
            : entry);
      }
      return [...current, { menuItem: item, quantity: 1 }];
    });
    return true;
  }

  function removeItem(menuItemId: string) {
    setItems((current) => current.filter((entry) => entry.menuItem.id !== menuItemId));
  }

  function setQuantity(menuItemId: string, quantity: number) {
    if (!Number.isInteger(quantity) || quantity < 1) return;
    setItems((current) => current.map((entry) =>
      entry.menuItem.id === menuItemId ? { ...entry, quantity } : entry));
  }

  function updateItem(
    menuItemId: string,
    updates: Partial<Omit<DraftOrderItem, 'menuItem'>>,
  ) {
    setItems((current) => current.map((entry) =>
      entry.menuItem.id === menuItemId ? { ...entry, ...updates } : entry));
  }

  function clearDraft() {
    setItems([]);
    setSpecialRequest('');
    setNotes('');
  }

  const value: OrderDraftContextValue = {
    items,
    specialRequest,
    notes,
    addItem,
    removeItem,
    setQuantity,
    updateItem,
    setSpecialRequest,
    setNotes,
    clearDraft,
  };

  return (
    <OrderDraftContext.Provider value={value}>
      {children}
    </OrderDraftContext.Provider>
  );
}

export function useOrderDraft() {
  const context = useContext(OrderDraftContext);
  if (!context) {
    throw new Error('useOrderDraft must be used within OrderProvider');
  }
  return context;
}
