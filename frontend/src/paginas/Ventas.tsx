import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'

import { listarVentas, registrarVenta } from '../api/ventas'
import Layout from '../componentes/Layout'
import { formatearFecha, formatearMoneda } from '../formato'
import type { Venta } from '../tipos'
import './Ventas.css'

export default function Ventas() {
  const [ventas, setVentas] = useState<Venta[]>([])
  const [cargando, setCargando] = useState(true)

  const [producto, setProducto] = useState('')
  const [cantidad, setCantidad] = useState('1')
  const [precio, setPrecio] = useState('')

  const [error, setError] = useState<string | null>(null)
  const [confirmacion, setConfirmacion] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    let cancelado = false

    listarVentas()
      .then((datos) => {
        if (!cancelado) setVentas(datos)
      })
      .catch((fallo) => {
        if (!cancelado) {
          setError(
            fallo instanceof Error
              ? fallo.message
              : 'No se pudieron cargar las ventas.',
          )
        }
      })
      .finally(() => {
        if (!cancelado) setCargando(false)
      })

    return () => {
      cancelado = true
    }
  }, [])

  // Se calcula en el momento solo para mostrarlo. El total que se guarda lo
  // calcula el servidor, que es el único que no depende del cliente.
  const totalPrevisto = Number(cantidad) * Number(precio)
  const previsionValida = Number.isFinite(totalPrevisto) && totalPrevisto > 0

  async function manejarEnvio(evento: FormEvent) {
    evento.preventDefault()
    setError(null)
    setConfirmacion(null)
    setEnviando(true)

    try {
      const venta = await registrarVenta({
        producto: producto.trim(),
        cantidad: Number(cantidad),
        precio_unitario: Number(precio),
      })

      // Se antepone la nueva venta en lugar de volver a pedir la lista
      // completa: el servidor ya devolvió el registro creado.
      setVentas((anteriores) => [venta, ...anteriores])
      setConfirmacion(
        `Venta registrada: ${venta.producto} por ${formatearMoneda(venta.total)}`,
      )
      setProducto('')
      setCantidad('1')
      setPrecio('')
    } catch (fallo) {
      setError(
        fallo instanceof Error
          ? fallo.message
          : 'No se pudo registrar la venta.',
      )
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Layout>
      <nav className="migas">
        <Link to="/panel">← Volver al panel</Link>
      </nav>

      <h2 className="ventas__titulo">Ventas</h2>

      <div className="ventas__columnas">
        <section className="ventas__formulario">
          <h3 className="ventas__subtitulo">Registrar una venta</h3>

          <form onSubmit={manejarEnvio} noValidate>
            {error && (
              <p className="aviso aviso--error" role="alert">
                {error}
              </p>
            )}
            {confirmacion && (
              <p className="aviso aviso--exito" role="status">
                {confirmacion}
              </p>
            )}

            <div className="campo">
              <label className="campo__etiqueta" htmlFor="producto">
                Producto
              </label>
              <input
                id="producto"
                className="campo__control"
                type="text"
                value={producto}
                onChange={(e) => setProducto(e.target.value)}
                placeholder="Silpancho"
                maxLength={100}
                required
                disabled={enviando}
              />
            </div>

            <div className="ventas__fila">
              <div className="campo">
                <label className="campo__etiqueta" htmlFor="cantidad">
                  Cantidad
                </label>
                <input
                  id="cantidad"
                  className="campo__control"
                  type="number"
                  value={cantidad}
                  onChange={(e) => setCantidad(e.target.value)}
                  min={1}
                  step={1}
                  required
                  disabled={enviando}
                />
              </div>

              <div className="campo">
                <label className="campo__etiqueta" htmlFor="precio">
                  Precio unitario (Bs.)
                </label>
                <input
                  id="precio"
                  className="campo__control"
                  type="number"
                  value={precio}
                  onChange={(e) => setPrecio(e.target.value)}
                  placeholder="0.00"
                  min="0.01"
                  step="0.01"
                  required
                  disabled={enviando}
                />
              </div>
            </div>

            <p className="ventas__total">
              Total:{' '}
              <strong>
                {previsionValida ? formatearMoneda(totalPrevisto) : '—'}
              </strong>
            </p>

            <button className="boton" type="submit" disabled={enviando}>
              {enviando ? 'Guardando…' : 'Registrar venta'}
            </button>
          </form>
        </section>

        <section className="ventas__historial">
          <h3 className="ventas__subtitulo">
            Últimas ventas{' '}
            {ventas.length > 0 && (
              <span className="ventas__conteo">({ventas.length})</span>
            )}
          </h3>

          {cargando ? (
            <p className="sin-datos">Cargando…</p>
          ) : ventas.length === 0 ? (
            <p className="sin-datos">
              Todavía no hay ventas registradas. La primera aparecerá aquí.
            </p>
          ) : (
            <div className="tabla__contenedor">
              <table className="tabla">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th className="tabla--numero">Cant.</th>
                    <th className="tabla--numero">Precio</th>
                    <th className="tabla--numero">Total</th>
                    <th>Fecha</th>
                  </tr>
                </thead>
                <tbody>
                  {ventas.map((venta) => (
                    <tr key={venta.id}>
                      <td>{venta.producto}</td>
                      <td className="tabla--numero">{venta.cantidad}</td>
                      <td className="tabla--numero">
                        {formatearMoneda(venta.precio_unitario)}
                      </td>
                      <td className="tabla--numero">
                        <strong>{formatearMoneda(venta.total)}</strong>
                      </td>
                      <td className="tabla__fecha">
                        {formatearFecha(venta.fecha)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </Layout>
  )
}
