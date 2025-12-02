import React from 'react';
import { Product } from '../api';
import { formatPriceCOP } from '../utils';

interface InicioProps {
  products: Product[];
  loading: boolean;
  error: string | null;
  qty: Record<number, number>;
  onQtyChange: (id: number, value: number) => void;
}

export function Inicio({ products, loading, error, qty, onQtyChange }: InicioProps) {
  return (
    <section className="products-section">
      <h2 className="section-title">Nuestros Productos</h2>
      {loading && <div className="loading">Cargando productos...</div>}
      {error && <div className="error">{error}</div>}
      {!loading && products.length === 0 && <div className="empty">No hay productos disponibles</div>}
      <div className="products-grid">
        {products.map(p => (
          <div key={p.id} className="product-card">
            <div className="product-name">{p.name}</div>
            <div className="product-description">{p.description || 'Sin descripción'}</div>
            <div className="product-info">
              <span className="product-price">{formatPriceCOP(p.price_cents)}</span>
              <span className="product-stock">{p.stock} disponibles</span>
            </div>
            <div className="product-qty">
              <input
                type="number"
                min={0}
                max={p.stock}
                value={qty[p.id] || 0}
                onChange={e => onQtyChange(p.id, Number(e.target.value))}
              />
              <span className="product-qty-label">unidades</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function SobreNosotros() {
  return (
    <section className="page-placeholder">
      <h2 className="section-title">Sobre Nosotros</h2>
      <div className="placeholder-content">
        <p>Esta sección estará disponible próximamente.</p>
      </div>
    </section>
  );
}

export function Ajustes() {
  return (
    <section className="page-placeholder">
      <h2 className="section-title">Ajustes</h2>
      <div className="placeholder-content">
        <p>Esta sección estará disponible próximamente.</p>
      </div>
    </section>
  );
}

interface CarritoProps {
  products: Product[];
  qty: Record<number, number>;
  onQtyChange: (id: number, value: number) => void;
  total: number;
  formatPrice: (cents: number) => string;
  onCreateOrder: () => void;
  orderSuccess: boolean;
}

export function Carrito({ products, qty, onQtyChange, total, formatPrice, onCreateOrder, orderSuccess }: CarritoProps) {
  const items = products.filter(p => (qty[p.id] || 0) > 0);

  return (
    <section className="page-placeholder">
      <h2 className="section-title">Carrito de Compras</h2>
      {items.length === 0 ? (
        <div className="placeholder-content">
          <p>No tienes productos en el carrito todavía.</p>
        </div>
      ) : (
        <div className="placeholder-content">
          <div className="cart-items">
            {items.map(p => (
              <div key={p.id} className="cart-item">
                <div className="cart-item-main">
                  <div className="cart-item-name">{p.name}</div>
                  <div className="cart-item-price">{formatPrice(p.price_cents)}</div>
                </div>
                <div className="cart-item-controls">
                  <input
                    type="number"
                    min={0}
                    max={p.stock}
                    value={qty[p.id] || 0}
                    onChange={e => onQtyChange(p.id, Number(e.target.value))}
                  />
                  <span className="cart-item-subtotal">
                    Subtotal: {formatPrice((qty[p.id] || 0) * p.price_cents)}
                  </span>
                </div>
              </div>
            ))}
          </div>
          <div className="cart-footer">
            <div className="cart-footer-total">
              <span>Total:</span>
              <strong>{formatPrice(total)}</strong>
            </div>
            <button className="btn" onClick={onCreateOrder}>
              {orderSuccess ? '✓ Pedido creado' : 'Pagar ahora'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

