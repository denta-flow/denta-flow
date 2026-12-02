import type { ReactNode } from 'react'
import { BotonVolverArriba } from '../../components/marca/BotonVolverArriba'
import { BarraDelPanel } from './BarraDelPanel'

/**
 * "App shell" del panel interno (C-25, design D11). En escritorio ocupa el alto de la pantalla: la barra lateral queda
 * fija, la cabecera arriba y solo el contenido (`data-contenedor-scroll`) se desplaza, así el menú, el usuario y el
 * selector de tema nunca se pierden. En el celular la página scrollea normal con la barra arriba fija.
 *
 * Cada pantalla pasa su `<main>` como hijo. `BarraDelPanel` se importa de su propio módulo para que los tests que lo
 * reemplazan con `vi.mock` sigan funcionando.
 */
export function PanelLayout({ children }: { children: ReactNode }) {
  return (
    <div className="lg:flex lg:h-screen lg:flex-col lg:overflow-hidden">
      <BarraDelPanel />
      <div data-contenedor-scroll className="pb-24 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain">
        {children}
      </div>
      <BotonVolverArriba />
    </div>
  )
}
