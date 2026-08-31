/** Llamadas a los endpoints de autenticación. */

import type { RespuestaToken, Usuario } from '../tipos'
import { peticion } from './cliente'

export function iniciarSesion(
  email: string,
  contrasena: string,
): Promise<RespuestaToken> {
  return peticion<RespuestaToken>('/auth/login', {
    metodo: 'POST',
    cuerpo: { email, contrasena },
  })
}

/** Devuelve el usuario correspondiente al token guardado.
 *
 * Se usa al cargar la aplicación para comprobar si la sesión almacenada sigue
 * siendo válida. El backend la resuelve consultando la base de datos, de modo
 * que detecta cuentas desactivadas o con el rol cambiado desde que se emitió
 * el token.
 */
export function obtenerUsuarioActual(): Promise<Usuario> {
  return peticion<Usuario>('/auth/yo', { autenticada: true })
}
