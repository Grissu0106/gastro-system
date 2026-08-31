import { useAutenticacion } from '../contexto/AutenticacionContexto'

export default function Panel() {
  const { usuario, cerrarSesion } = useAutenticacion()

  return (
    <main style={{ padding: '2rem' }}>
      <h1>Panel</h1>
      <p>
        Sesión iniciada como <strong>{usuario?.nombre}</strong> ({usuario?.rol})
      </p>
      <button className="boton" type="button" onClick={cerrarSesion}>
        Cerrar sesión
      </button>
    </main>
  )
}
