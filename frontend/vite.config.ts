import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    // El backend autoriza http://localhost:3000 en su configuracion de CORS.
    // Vite usa el 5173 por defecto, asi que se fija el 3000 para no tener que
    // cambiar la configuracion del backend.
    port: 3000,
    strictPort: true,
  },
})
