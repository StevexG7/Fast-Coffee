// Formatear precio en pesos colombianos (COP)
// En la base de datos los valores se guardan directamente en COP (no en centavos),
// así que aquí formateamos el número tal cual llega.
export function formatPriceCOP(pesos: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(pesos);
}

