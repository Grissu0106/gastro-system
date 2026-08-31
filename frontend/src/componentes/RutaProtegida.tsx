import { Navigate, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'

import { useAutenticacion } from '../contexto/AutenticacionContexto'
import type { Rol } from '../tipos'

interface Props {
  children: ReactNode
  /** Si se indica, además de haber sesión el rol debe estar en la lista. */
  rolesPermitidos?: Rol[]
}

/** Envuelve una pantalla que requiere sesión iniciada.
 *
 * Esta comprobación es de conveniencia, no de seguridad: sirve para no mostrar
 * pantallas inútiles a quien no ha entrado. La verificación real la hace el
 * backend en cada petición, que es lo único que un cliente no puede eludir.
 */
export default function RutaProtegida({ children, rolesPermitidos }: Props) {
  const { usuario, comprobandoSesion } = useAutenticacion()
  const ubicacion = useLocation()

  // Mientras se valida el token guardado no se puede decidir todavía. Sin esta
  // espera, al recargar la página se enviaría al login a un usuario que sí
  // tiene una sesión válida.
  if (comprobandoSesion) {
    return (
      <div className="cargando" role="status">
        <p>Cargando…</p>
      </div>
    )
  }

  if (!usuario) {
    // Se recuerda a dónde quería ir, para volver ahí tras iniciar sesión.
    return (
      <Navigate to="/login" replace state={{ desde: ubicacion.pathname }} />
    )
  }

  if (rolesPermitidos && !rolesPermitidos.includes(usuario.rol)) {
    return <Navigate to="/panel" replace />
  }

  return <>{children}</>
}
