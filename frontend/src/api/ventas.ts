/** Llamadas a los endpoints del módulo de ventas. */

import type { NuevaVenta, ResumenVentas, Venta } from '../tipos'
import { peticion } from './cliente'

export function registrarVenta(venta: NuevaVenta): Promise<Venta> {
  return peticion<Venta>('/ventas', {
    metodo: 'POST',
    cuerpo: venta,
    autenticada: true,
  })
}

export function listarVentas(): Promise<Venta[]> {
  return peticion<Venta[]>('/ventas', { autenticada: true })
}

export function obtenerResumen(): Promise<ResumenVentas> {
  return peticion<ResumenVentas>('/ventas/resumen', { autenticada: true })
}
