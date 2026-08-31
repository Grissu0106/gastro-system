/** Funciones de formato para mostrar datos al usuario. */

const MONEDA = new Intl.NumberFormat('es-BO', {
  style: 'currency',
  currency: 'BOB',
  minimumFractionDigits: 2,
})

const FECHA = new Intl.DateTimeFormat('es-BO', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

export function formatearMoneda(valor: number): string {
  return MONEDA.format(valor)
}

export function formatearFecha(iso: string): string {
  return FECHA.format(new Date(iso))
}
