import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderizarEn, sesionDe, simularApi } from '../test/apiSimulada'

describe('InicioPage — acceso al manual (C-24, spec "Enlaces de acceso al manual")', () => {
  afterEach(() => {
    sessionStorage.clear()
    vi.unstubAllGlobals()
  })

  it('la portada ofrece un enlace accesible "Manual de uso" hacia /manual', async () => {
    simularApi({})
    renderizarEn('/')

    expect(await screen.findByRole('link', { name: 'Manual de uso' })).toHaveAttribute('href', '/manual')
  })

  it('el enlace también aparece con sesión iniciada', async () => {
    simularApi({ 'GET /api/auth/yo': { status: 200, cuerpo: sesionDe('recepcion').usuario } })
    renderizarEn('/', sesionDe('recepcion'))

    expect(await screen.findByRole('link', { name: 'Manual de uso' })).toHaveAttribute('href', '/manual')
  })

  it('con el teclado se llega al enlace y Enter abre el manual', async () => {
    simularApi({})
    const { router } = renderizarEn('/')
    const usuario = userEvent.setup()
    const enlace = await screen.findByRole('link', { name: 'Manual de uso' })

    for (let intentos = 0; intentos < 10 && document.activeElement !== enlace; intentos++) {
      await usuario.tab()
    }
    expect(enlace).toHaveFocus()
    await usuario.keyboard('{Enter}')

    expect(await screen.findByRole('heading', { level: 1, name: 'DentaFlow — Manual de Uso' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/manual')
  })
})
