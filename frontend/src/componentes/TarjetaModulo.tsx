import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

import './TarjetaModulo.css'

interface Props {
  titulo: string
  descripcion: string
  icono: string
  /** Contenido principal: una cifra, un estado o un texto de vacío. */
  children: ReactNode
  /** Si se indica, la tarjeta enlaza a esa ruta. Si no, se muestra inactiva. */
  ruta?: string
  /** Texto del enlace o motivo por el que el módulo aún no está disponible. */
  pie: string
}

export default function TarjetaModulo({
  titulo,
  descripcion,
  icono,
  children,
  ruta,
  pie,
}: Props) {
  const cuerpo = (
    <>
      <div className="tarjeta__encabezado">
        <span className="tarjeta__icono" aria-hidden="true">
          {icono}
        </span>
        <div>
          <h2 className="tarjeta__titulo">{titulo}</h2>
          <p className="tarjeta__descripcion">{descripcion}</p>
        </div>
      </div>

      <div className="tarjeta__cuerpo">{children}</div>

      <p className="tarjeta__pie">{pie}</p>
    </>
  )

  if (ruta) {
    return (
      <Link className="tarjeta tarjeta--activa" to={ruta}>
        {cuerpo}
      </Link>
    )
  }

  return <article className="tarjeta">{cuerpo}</article>
}
