import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

import RutaProtegida from './componentes/RutaProtegida'
import { AutenticacionProveedor } from './contexto/AutenticacionContexto'
import Login from './paginas/Login'
import Panel from './paginas/Panel'

export default function App() {
  return (
    <AutenticacionProveedor>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/panel"
            element={
              <RutaProtegida>
                <Panel />
              </RutaProtegida>
            }
          />
          {/* Cualquier otra ruta lleva al panel, que a su vez redirige al
              login si no hay sesion iniciada. */}
          <Route path="*" element={<Navigate to="/panel" replace />} />
        </Routes>
      </BrowserRouter>
    </AutenticacionProveedor>
  )
}
