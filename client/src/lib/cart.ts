import type { Product } from "@/lib/products";

export type CartItem = { product: Product; quantity: number };
const STORAGE_KEY = "miliki:cart";
const EVENT_NAME = "miliki-cart-updated";

function read(): CartItem[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => item?.product?.id && Number.isInteger(item.quantity) && item.quantity > 0 && item.quantity <= 20);
  } catch {
    return [];
  }
}

function write(items: CartItem[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(EVENT_NAME));
}

export function getCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  return read();
}

export function addToCart(product: Product, quantity = 1) {
  const items = read();
  const existing = items.find((item) => item.product.id === product.id);
  if (existing) existing.quantity = Math.min(20, existing.quantity + quantity);
  else items.push({ product, quantity: Math.max(1, Math.min(20, quantity)) });
  write(items);
}

export function updateCartQuantity(productId: string, quantity: number) {
  const items = read().map((item) => item.product.id === productId ? { ...item, quantity: Math.max(0, Math.min(20, quantity)) } : item).filter((item) => item.quantity > 0);
  write(items);
}

export function removeFromCart(productId: string) {
  write(read().filter((item) => item.product.id !== productId));
}

export function clearCart() {
  write([]);
}

export function cartCount(items = getCart()) {
  return items.reduce((total, item) => total + item.quantity, 0);
}

export function onCartChange(listener: () => void) {
  window.addEventListener(EVENT_NAME, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(EVENT_NAME, listener);
    window.removeEventListener("storage", listener);
  };
}
