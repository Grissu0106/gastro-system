/** Estado de sesión compartido por toda la aplicación.
 *
 * Cualquier componente puede leer el usuario autenticado con el hook
 * useAutenticacion, sin que haya que pasar esos datos de padre a hijo por
 * cada nivel del árbol.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import { iniciarSesion as pedirInicioSesion, obtenerUsuarioActual } from '../api/auth'
import { borrarToken, guardarToken, leerToken } from '../api/cliente'
import type { Usuario } from '../tipos'

interface ValorContexto {
  usuario: Usuario | null
  /** Verdadero mientras se comprueba la sesión guardada al cargar la página. */
  comprobandoSesion: boolean
  iniciarSesion: (email: string, contrasena: string) => Promise<void>
  cerrarSesion: () => void
}

const Contexto = createContext<ValorContexto | null>(null)

export function AutenticacionProveedor({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [comprobandoSesion, setComprobandoSesion] = useState(true)

  // Al cargar la aplicación, se valida contra el servidor el token guardado.
  // No basta con comprobar que exista: puede haber expirado, o la cuenta pudo
  // desactivarse desde la última vez.
  useEffect(() => {
    if (!leerToken()) {
      setComprobandoSesion(false)
      return
    }

    let cancelado = false

    obtenerUsuarioActual()
      .then((datos) => {
        if (!cancelado) {
          setUsuario(datos)
        }
      })
      .catch(() => {
        // El token ya no sirve. Se descarta para no reintentarlo en cada carga.
        borrarToken()
      })
      .finally(() => {
        if (!cancelado) {
          setComprobandoSesion(false)
        }
      })

    return () => {
      cancelado = true
    }
  }, [])

  const iniciarSesion = useCallback(async (email: string, contrasena: string) => {
    const respuesta = await pedirInicioSesion(email, contrasena)
    guardarToken(respuesta.access_token)
    setUsuario(respuesta.usuario)
  }, [])

  const cerrarSesion = useCallback(() => {
    borrarToken()
    setUsuario(null)
  }, [])

  const valor = useMemo(
    () => ({ usuario, comprobandoSesion, iniciarSesion, cerrarSesion }),
    [usuario, comprobandoSesion, iniciarSesion, cerrarSesion],
  )

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function useAutenticacion(): ValorContexto {
  const valor = useContext(Contexto)

  if (!valor) {
    throw new Error(
      'useAutenticacion debe usarse dentro de un AutenticacionProveedor',
    )
  }

  return valor
}
