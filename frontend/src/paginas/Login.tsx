import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'

import { useAutenticacion } from '../contexto/AutenticacionContexto'
import './Login.css'

export default function Login() {
  const { usuario, iniciarSesion } = useAutenticacion()
  const navegar = useNavigate()
  const ubicacion = useLocation()

  const [email, setEmail] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  // Si ya hay sesión, esta pantalla no tiene sentido.
  if (usuario) {
    return <Navigate to="/panel" replace />
  }

  async function manejarEnvio(evento: FormEvent) {
    evento.preventDefault()
    setError(null)
    setEnviando(true)

    try {
      await iniciarSesion(email, contrasena)

      // Si el usuario llegó aquí por intentar entrar a una página protegida,
      // se le devuelve a ella. Si no, al panel.
      const destino =
        (ubicacion.state as { desde?: string } | null)?.desde ?? '/panel'
      navegar(destino, { replace: true })
    } catch (fallo) {
      setError(
        fallo instanceof Error
          ? fallo.message
          : 'No se pudo iniciar sesión. Intente nuevamente.',
      )
      setEnviando(false)
    }
  }

  return (
    <div className="login">
      <main className="login__tarjeta">
        <header className="login__encabezado">
          <p className="login__marca">Gastro System</p>
          <h1 className="login__titulo">Iniciar sesión</h1>
          <p className="login__subtitulo">
            Gestión para emprendimientos gastronómicos
          </p>
        </header>

        <form className="login__formulario" onSubmit={manejarEnvio} noValidate>
          {error && (
            <p className="login__error" role="alert">
              {error}
            </p>
          )}

          <div className="campo">
            <label className="campo__etiqueta" htmlFor="email">
              Correo electrónico
            </label>
            <input
              id="email"
              className="campo__control"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nombre@ejemplo.com"
              autoComplete="username"
              required
              disabled={enviando}
            />
          </div>

          <div className="campo">
            <label className="campo__etiqueta" htmlFor="contrasena">
              Contraseña
            </label>
            <input
              id="contrasena"
              className="campo__control"
              type="password"
              value={contrasena}
              onChange={(e) => setContrasena(e.target.value)}
              autoComplete="current-password"
              required
              disabled={enviando}
            />
          </div>

          <button className="boton" type="submit" disabled={enviando}>
            {enviando ? 'Verificando…' : 'Entrar'}
          </button>
        </form>
      </main>
    </div>
  )
}
