import type { ReactNode } from 'react'

import { ETIQUETAS_ROL, NOMBRE_NEGOCIO } from '../config'
import { useAutenticacion } from '../contexto/AutenticacionContexto'
import './Layout.css'

/** Estructura común de las pantallas con sesión iniciada.
 *
 * Contiene la cabecera con el negocio y los datos del usuario, de modo que no
 * haya que repetirla en cada pantalla.
 */
export default function Layout({ children }: { children: ReactNode }) {
  const { usuario, cerrarSesion } = useAutenticacion()

  return (
    <div className="disposicion">
      <header className="cabecera">
        <div className="cabecera__contenido">
          <div>
            <p className="cabecera__marca">Gastro System</p>
            <h1 className="cabecera__negocio">{NOMBRE_NEGOCIO}</h1>
          </div>

          <div className="cabecera__usuario">
            <div className="cabecera__datos">
              <p className="cabecera__nombre">{usuario?.nombre}</p>
              {usuario && (
                <p className="cabecera__rol">{ETIQUETAS_ROL[usuario.rol]}</p>
              )}
            </div>
            <button
              className="boton boton--secundario"
              type="button"
              onClick={cerrarSesion}
            >
              Salir
            </button>
          </div>
        </div>
      </header>

      <main className="contenido">{children}</main>
    </div>
  )
}
