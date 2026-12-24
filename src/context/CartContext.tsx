import React, { createContext, useContext, useEffect, useState } from 'react';
import type { CartItem } from '../types';
import { generateId } from '../lib/format';

interface CartContextValue {
  items: CartItem[];
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  addItem: (item: Omit<CartItem, 'id'>) => void;
  updateQty: (id: string, qty: number) => void;
  removeItem: (id: string) => void;
  clearCart: () => void;
  subtotal: number;
  totalCount: number;
}

const CartContext = createContext<CartContextValue | null>(null);
const CART_KEY = 'botrix_cart_v1';

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      // ignore storage quota errors
    }
  }, [items]);

  const addItem = (item: Omit<CartItem, 'id'>) => {
    setItems((prev) => {
      if (item.type === 'course') {
        const exists = prev.find((p) => p.type === 'course' && p.titleEn === item.titleEn);
        if (exists) return prev;
      }
      return [...prev, { ...item, id: generateId('cart') }];
    });
    setIsOpen(true);
  };

  const updateQty = (id: string, qty: number) => {
    const safeQty = Math.max(1, Math.min(200, Math.floor(qty)));
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, quantity: safeQty, totalPrice: Math.round(item.unitPrice * safeQty * 100) / 100 }
          : item
      )
    );
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const clearCart = () => setItems([]);

  const subtotal = items.reduce((sum, i) => sum + i.totalPrice, 0);
  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        setIsOpen,
        addItem,
        updateQty,
        removeItem,
        clearCart,
        subtotal,
        totalCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
