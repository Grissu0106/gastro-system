/** Cliente HTTP del proyecto.
 *
 * Concentra en un solo lugar la URL base, el envío del token y la traducción
 * de los errores de la API a mensajes legibles. Los módulos de cada módulo
 * funcional lo usan en lugar de llamar a fetch directamente, para no repetir
 * ese manejo en cada pantalla.
 */

const URL_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

const CLAVE_TOKEN = 'gastro_token'

/** Error de una petición a la API, con el código de estado asociado. */
export class ErrorApi extends Error {
  constructor(
    mensaje: string,
    public readonly estado: number,
  ) {
    super(mensaje)
    this.name = 'ErrorApi'
  }
}

export function guardarToken(token: string): void {
  localStorage.setItem(CLAVE_TOKEN, token)
}

export function leerToken(): string | null {
  return localStorage.getItem(CLAVE_TOKEN)
}

export function borrarToken(): void {
  localStorage.removeItem(CLAVE_TOKEN)
}

/** Convierte el cuerpo de error de FastAPI en un mensaje para el usuario.
 *
 * FastAPI usa el campo `detail` con dos formas distintas: una cadena en los
 * errores que lanza el código (400, 401, 403) y una lista de objetos en los
 * errores de validación (422). Se contemplan ambas.
 */
function mensajeDeError(cuerpo: unknown, estado: number): string {
  if (typeof cuerpo === 'object' && cuerpo !== null && 'detail' in cuerpo) {
    const detalle = (cuerpo as { detail: unknown }).detail

    if (typeof detalle === 'string') {
      return detalle
    }

    if (Array.isArray(detalle) && detalle.length > 0) {
      const primero = detalle[0] as { msg?: string }
      if (primero.msg) {
        return primero.msg
      }
    }
  }

  if (estado >= 500) {
    return 'Error en el servidor. Intente nuevamente en unos momentos.'
  }

  return `La solicitud falló (código ${estado}).`
}

interface OpcionesPeticion {
  metodo?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  cuerpo?: unknown
  /** Adjunta el token guardado en la cabecera Authorization. */
  autenticada?: boolean
}

export async function peticion<T>(
  ruta: string,
  opciones: OpcionesPeticion = {},
): Promise<T> {
  const { metodo = 'GET', cuerpo, autenticada = false } = opciones

  const cabeceras: Record<string, string> = {}

  if (cuerpo !== undefined) {
    cabeceras['Content-Type'] = 'application/json'
  }

  if (autenticada) {
    const token = leerToken()
    if (token) {
      cabeceras.Authorization = `Bearer ${token}`
    }
  }

  let respuesta: Response

  try {
    respuesta = await fetch(`${URL_BASE}${ruta}`, {
      method: metodo,
      headers: cabeceras,
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    })
  } catch {
    // fetch solo rechaza cuando la petición no llegó a completarse: el
    // servidor está apagado, no hay red, o CORS la bloqueó.
    throw new ErrorApi(
      'No se pudo conectar con el servidor. Verifique que el backend esté en ejecución.',
      0,
    )
  }

  if (respuesta.status === 204) {
    return undefined as T
  }

  const texto = await respuesta.text()
  let datos: unknown = null

  if (texto) {
    try {
      datos = JSON.parse(texto)
    } catch {
      datos = null
    }
  }

  if (!respuesta.ok) {
    throw new ErrorApi(mensajeDeError(datos, respuesta.status), respuesta.status)
  }

  return datos as T
}
