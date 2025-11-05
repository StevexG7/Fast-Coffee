const BASE = 'http://localhost:3001';

export type Product = {
  id: number;
  name: string;
  description: string | null;
  price_cents: number;
  stock: number;
};

export async function apiGetProducts(): Promise<Product[]> {
  const res = await fetch(`${BASE}/products`);
  if (!res.ok) throw new Error('Failed products');
  return res.json();
}

export async function apiRegister(email: string, password: string, fullName?: string) {
  const res = await fetch(`${BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, fullName })
  });
  if (!res.ok) throw new Error('Failed register');
  return res.json() as Promise<{ token: string }>;
}

export async function apiLogin(email: string, password: string) {
  const res = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  if (!res.ok) throw new Error('Failed login');
  return res.json() as Promise<{ token: string }>;
}

export async function apiCreateOrder(token: string, items: { productId: number; quantity: number }[]) {
  const res = await fetch(`${BASE}/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
    body: JSON.stringify({ items })
  });
  if (!res.ok) throw new Error('Failed order');
  return res.json();
}


