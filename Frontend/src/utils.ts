// Formatear precio en pesos colombianos (COP)
export function formatPriceCOP(cents: number): string {
  const pesos = Math.floor(cents / 100);
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(pesos);
}

