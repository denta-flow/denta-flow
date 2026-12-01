import { NavLink, Outlet } from 'react-router-dom'
import { CLASES_ENCABEZADO_FIJO } from '../../components/formulario/estilos'
import { PanelLayout } from '../auth/PanelLayout'

const PESTANAS = [
  { ruta: 'profesionales', nombre: 'Profesionales' },
  { ruta: 'sillones', nombre: 'Sillones' },
  { ruta: 'prestaciones', nombre: 'Prestaciones' },
]

function clasesDePestana({ isActive }: { isActive: boolean }): string {
  const base =
    '-mb-px border-b-2 px-3 py-2 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-foco'
  return isActive
    ? `${base} border-acento font-semibold text-acento`
    : `${base} border-transparent text-slate-700 hover:border-slate-400 hover:text-slate-900`
}

/**
 * Sección Recursos del panel (US-001, spec "Sección Recursos del panel", design D6): una pestaña por tipo
 * de recurso, cada una con su propia URL. Las pestañas son enlaces, así el botón atrás y los lectores de
 * pantalla funcionan sin estado extra.
 */
export function RecursosPage() {
  return (
    <PanelLayout>
      <main className="mx-auto flex max-w-5xl flex-col gap-4 p-4 sm:p-6">
        <div className={`${CLASES_ENCABEZADO_FIJO} flex flex-col gap-3 pb-0`}>
          <h1 className="text-2xl font-bold tracking-tight text-texto sm:text-3xl">Recursos</h1>
          <nav aria-label="Tipos de recurso" className="flex flex-wrap gap-1">
            {PESTANAS.map((pestana) => (
              <NavLink key={pestana.ruta} to={pestana.ruta} className={clasesDePestana}>
                {pestana.nombre}
              </NavLink>
            ))}
          </nav>
        </div>
        <Outlet />
      </main>
    </PanelLayout>
  )
}
