import Layout from '../componentes/Layout'
import TarjetaModulo from '../componentes/TarjetaModulo'
import { useAutenticacion } from '../contexto/AutenticacionContexto'
import './Panel.css'

/** Saludo según la hora del equipo del usuario. */
function saludo(): string {
  const hora = new Date().getHours()
  if (hora < 12) return 'Buenos días'
  if (hora < 19) return 'Buenas tardes'
  return 'Buenas noches'
}

export default function Panel() {
  const { usuario } = useAutenticacion()

  // El nombre puede ser compuesto; para el saludo basta el primero.
  const primerNombre = usuario?.nombre.split(' ')[0] ?? ''

  return (
    <Layout>
      <section className="panel__bienvenida">
        <h2 className="panel__saludo">
          {saludo()}, {primerNombre}
        </h2>
        <p className="panel__ayuda">
          Resumen de los módulos del sistema.
        </p>
      </section>

      <section className="panel__modulos">
        <TarjetaModulo
          titulo="Ventas"
          descripcion="Registro diario de lo vendido"
          icono="🧾"
          ruta="/ventas"
          pie="Registrar una venta →"
        >
          <p className="sin-datos">Sin ventas registradas todavía.</p>
        </TarjetaModulo>

        <TarjetaModulo
          titulo="Inventario"
          descripcion="Control de insumos y existencias"
          icono="📦"
          pie="Disponible en la fase 2"
        >
          <p className="sin-datos">Sin insumos cargados.</p>
        </TarjetaModulo>

        <TarjetaModulo
          titulo="Recetas"
          descripcion="Carga de recetas en lenguaje cotidiano"
          icono="📖"
          pie="Disponible en la fase 3"
        >
          <p className="sin-datos">Sin recetas cargadas.</p>
        </TarjetaModulo>

        <TarjetaModulo
          titulo="Alertas"
          descripcion="Anomalías detectadas y recomendaciones"
          icono="📊"
          pie="Disponible en la fase 5"
        >
          <p className="sin-datos">Sin alertas. Requiere histórico de ventas.</p>
        </TarjetaModulo>
      </section>
    </Layout>
  )
}
