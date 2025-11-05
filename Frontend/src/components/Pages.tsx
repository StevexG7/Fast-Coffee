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

export function Carrito() {
  return (
    <section className="page-placeholder">
      <h2 className="section-title">Carrito de Compras</h2>
      <div className="placeholder-content">
        <p>Esta sección estará disponible próximamente.</p>
      </div>
    </section>
  );
}

