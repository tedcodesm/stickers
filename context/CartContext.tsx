"use client";

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
  ReactNode,
} from "react";

const STORAGE_KEY = "stickerkat_cart_v1";

export interface CartItem {
  id: string; // local unique id
  type: "PRE_MADE" | "CUSTOM";
  sticker_id?: string;
  title: string;
  image_url: string;
  custom_image_url?: string;
  size: "10x10 cm" | "A4";
  finish: "Matte" | "Glossy" | "Holographic";
  quantity: number;
  price: number;
}

interface CartContextValue {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "id">) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  totalAmount: number;
}

const CartContext = createContext<CartContextValue | null>(null);

function normalizeCartItems(rawItems: unknown[]): CartItem[] {
  const seenStickerIds = new Set<string>();
  const normalized: CartItem[] = [];
  for (const entry of rawItems) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry as CartItem;
    if (item.type === "PRE_MADE" && item.sticker_id) {
      if (seenStickerIds.has(item.sticker_id)) continue;
      seenStickerIds.add(item.sticker_id);
    }
    normalized.push({ ...item, quantity: 1 });
  }
  return normalized;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const hydratedRef = useRef(false);

  // Hydrate cart from localStorage after mount so SSR and client match cleanly
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const clean = normalizeCartItems(parsed);
          queueMicrotask(() => {
            setItems(clean);
            hydratedRef.current = true;
          });
          return;
        }
      }
    } catch {
      // Ignore storage read errors
    }
    hydratedRef.current = true;
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage write errors
    }
  }, [items]);

  const addItem = useCallback((item: Omit<CartItem, "id">) => {
    setItems((prev) => {
      if (item.type === "PRE_MADE" && item.sticker_id) {
        const exists = prev.some(
          (i) => i.type === "PRE_MADE" && i.sticker_id === item.sticker_id
        );
        if (exists) return prev;
      }
      return [...prev, { ...item, quantity: 1, id: crypto.randomUUID() }];
    });
  }, []);

  const removeItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  // Quantity is locked to 1 per sticker.
  const updateQuantity = useCallback((_id: string, _quantity: number) => {
    void _id;
    void _quantity;
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const totalItems = items.length;
  const totalAmount = items.reduce((acc, i) => acc + i.price, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        totalItems,
        totalAmount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
