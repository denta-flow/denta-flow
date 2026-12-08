import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { createMemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Proveedores } from '../../Proveedores'
import { rutas } from '../../routes/rutas'
import { pedidos, renderizarEn, simularApi } from '../../test/apiSimulada'

/** C-32, spec verificacion-email-personal "Pantalla de verificación del email". Datos ficticios. */

const ENLACE_INVALIDO =
  'El enlace de verificación no es válido o venció. Pedile al administrador que te lo reenvíe.'
const TOKEN = 'token-de-verificacion-de-prueba-0123456789abc'

afterEach(() => {
  sessionStorage.clear()
  vi.unstubAllGlobals()
})

describe('VerificarEmailPage (C-32)', () => {
  it('con un token válido llama a la API una sola vez aunque StrictMode monte dos veces y ofrece ingresar', async () => {
    const api = simularApi({
      'POST /api/auth/verificar-email': (cuerpo) => {
        expect(cuerpo).toEqual({ token: TOKEN })
        return { status: 200, cuerpo: { mensaje: 'Listo: tu email quedó confirmado. Ya podés ingresar al panel.' } }
      },
    })
    const router = createMemoryRouter(rutas, { initialEntries: [`/verificar-email?token=${TOKEN}`] })
    render(
      <StrictMode>
        <Proveedores router={router} />
      </StrictMode>,
    )

    expect(await screen.findByRole('status')).toHaveTextContent(/email quedó confirmado/i)
    expect(pedidos(api).filter((p) => p === 'POST /api/auth/verificar-email')).toHaveLength(1)
    await userEvent.click(screen.getByRole('link', { name: 'Ingresar' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/ingresar'))
  })

  it('ante un 400 muestra el mensaje de la API y no ofrece ingresar como confirmado', async () => {
    simularApi({ 'POST /api/auth/verificar-email': { status: 400, cuerpo: { detail: ENLACE_INVALIDO } } })
    renderizarEn(`/verificar-email?token=${TOKEN}`)

    expect(await screen.findByRole('alert')).toHaveTextContent(ENLACE_INVALIDO)
    expect(screen.queryByRole('link', { name: 'Ingresar' })).not.toBeInTheDocument()
  })

  it('sin token no llama a la API y avisa que el enlace está incompleto', async () => {
    const api = simularApi({})
    renderizarEn('/verificar-email')

    expect(await screen.findByRole('alert')).toHaveTextContent(/enlace está incompleto/i)
    expect(pedidos(api)).not.toContain('POST /api/auth/verificar-email')
  })

  it('anuncia el estado en una región aria-live mientras verifica', async () => {
    simularApi({ 'POST /api/auth/verificar-email': { status: 200, cuerpo: { mensaje: 'ok' } } })
    renderizarEn(`/verificar-email?token=${TOKEN}`)

    const region = await screen.findByTestId('estado-verificacion')
    expect(region).toHaveAttribute('aria-live', 'polite')
    await screen.findByRole('status')
  })
})
