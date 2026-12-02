import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BotonVolverArriba } from './BotonVolverArriba'

function desplazarVentana(y: number) {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true })
  act(() => {
    fireEvent.scroll(document)
  })
}

describe('botón "Volver arriba" (C-25, spec identidad-visual "Botón para volver arriba")', () => {
  afterEach(() => {
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true })
    vi.restoreAllMocks()
  })

  it('no aparece hasta superar los 300 px de desplazamiento', () => {
    render(<BotonVolverArriba />)

    desplazarVentana(300)
    expect(screen.queryByRole('button', { name: 'Volver arriba' })).not.toBeInTheDocument()

    desplazarVentana(301)
    expect(screen.getByRole('button', { name: 'Volver arriba' })).toBeInTheDocument()

    desplazarVentana(120)
    expect(screen.queryByRole('button', { name: 'Volver arriba' })).not.toBeInTheDocument()
  })

  it('sube la página y deja el foco en el título de la pantalla', async () => {
    const scrollTo = vi.fn()
    vi.stubGlobal('scrollTo', scrollTo)
    const usuario = userEvent.setup()
    render(
      <main>
        <h1>Agenda</h1>
        <BotonVolverArriba />
      </main>,
    )

    desplazarVentana(800)
    await usuario.click(screen.getByRole('button', { name: 'Volver arriba' }))

    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }))
    expect(screen.getByRole('heading', { name: 'Agenda' })).toHaveFocus()
    vi.unstubAllGlobals()
  })

  it('también sigue el scroll del contenedor del panel, que en escritorio scrollea solo', async () => {
    const usuario = userEvent.setup()
    render(
      <div data-testid="contenedor">
        <BotonVolverArriba />
      </div>,
    )
    const contenedor = screen.getByTestId('contenedor')
    const scrollTo = vi.fn()
    contenedor.scrollTo = scrollTo
    Object.defineProperty(contenedor, 'scrollTop', { value: 500, configurable: true })

    act(() => {
      fireEvent.scroll(contenedor)
    })
    await usuario.click(screen.getByRole('button', { name: 'Volver arriba' }))

    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }))
  })
})
