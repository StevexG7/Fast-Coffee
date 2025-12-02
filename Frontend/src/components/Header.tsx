import React, { useState } from 'react';
import logo from '../img/logoprincipal.png';
import './Header.css';

type NavItem = 'inicio' | 'sobre-nosotros' | 'ajustes' | 'carrito';

interface HeaderProps {
  token: string | null;
  onAuthClick: () => void;
  onNavChange: (page: NavItem) => void;
  currentPage: NavItem;
  cartItemsCount: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export default function Header({
  token,
  onAuthClick,
  onNavChange,
  currentPage,
  cartItemsCount,
  theme,
  onToggleTheme,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="main-header">
      <div className="header-container">
        <div className="header-logo" onClick={() => onNavChange('inicio')}>
          <img src={logo} alt="Fast Coffee" className="header-logo-img" />
        </div>

        <nav className={`header-nav ${menuOpen ? 'nav-open' : ''}`}>
          <button
            className={`nav-item ${currentPage === 'inicio' ? 'active' : ''}`}
            onClick={() => {
              onNavChange('inicio');
              setMenuOpen(false);
            }}
          >
            Inicio
          </button>
          <button
            className={`nav-item ${currentPage === 'sobre-nosotros' ? 'active' : ''}`}
            onClick={() => {
              onNavChange('sobre-nosotros');
              setMenuOpen(false);
            }}
            disabled
            title="Próximamente"
          >
            Sobre Nosotros
          </button>
          <button
            className={`nav-item ${currentPage === 'carrito' ? 'active' : ''}`}
            onClick={() => {
              onNavChange('carrito');
              setMenuOpen(false);
            }}
          >
            Carrito {cartItemsCount > 0 && <span className="cart-badge">{cartItemsCount}</span>}
          </button>
          <button
            className={`nav-item ${currentPage === 'ajustes' ? 'active' : ''}`}
            onClick={() => {
              onNavChange('ajustes');
              setMenuOpen(false);
            }}
            disabled
            title="Próximamente"
          >
            Ajustes
          </button>
        </nav>

        <div className="header-auth">
          <button
            className="btn btn-secondary btn-small theme-toggle"
            type="button"
            onClick={onToggleTheme}
          >
            {theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
          </button>
          {token ? (
            <button className="btn btn-secondary btn-small" onClick={onAuthClick}>
              Mi cuenta
            </button>
          ) : (
            <button className="btn btn-small" onClick={onAuthClick}>
              Iniciar sesión
            </button>
          )}
          <button
            className="menu-toggle"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            <span></span>
            <span></span>
            <span></span>
          </button>
        </div>
      </div>
    </header>
  );
}

