import { Outlet } from 'react-router-dom'
import { AsistenteDentaFlow } from '../features/asistente/AsistenteDentaFlow'

/** Envoltorio sin ruta propia de toda la SPA (C-26): la pantalla y, encima, el asistente flotante. */
export function DisposicionRaiz() {
  return (
    <>
      <Outlet />
      <AsistenteDentaFlow />
    </>
  )
}
