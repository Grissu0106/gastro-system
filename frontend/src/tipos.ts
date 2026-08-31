/** Tipos compartidos que reflejan el contrato de la API.
 *
 * Se mantienen alineados con los schemas de Pydantic del backend
 * (backend/app/schemas/usuario.py). Si cambia uno, debe cambiar el otro.
 */

export type Rol = 'admin' | 'propietario' | 'empleado'

export interface Usuario {
  id: number
  nombre: string
  email: string
  rol: Rol
  activo: boolean
  fecha_registro: string
}

export interface RespuestaToken {
  access_token: string
  token_type: string
  usuario: Usuario
}

export interface Venta {
  id: number
  producto: string
  cantidad: number
  /** Llega como número en el JSON, con dos decimales. */
  precio_unitario: number
  total: number
  fecha: string
  usuario_id: number
}

export interface NuevaVenta {
  producto: string
  cantidad: number
  precio_unitario: number
}

export interface ResumenVentas {
  cantidad_ventas: number
  total_vendido: number
}
