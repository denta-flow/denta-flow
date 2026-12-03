import { screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderizarEn, simularApi } from '../test/apiSimulada'

const PRESTACIONES = [
  { id: 1, nombre: 'Consulta y diagnóstico', duracionMinutos: 30 },
  { id: 2, nombre: 'Limpieza (profilaxis)', duracionMinutos: 40 },
]

describe('portada pública (C-25, spec identidad-visual "Portada pública con prestaciones y contacto")', () => {
  afterEach(() => {
    sessionStorage.clear()
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('muestra una tarjeta por prestación activa, con su duración, leída de la API pública', async () => {
    simularApi({
      'GET /api/publico/prestaciones': { status: 200, cuerpo: PRESTACIONES },
      'GET /api/publico/contacto': { status: 200, cuerpo: { contacto: 'Llamanos al consultorio.' } },
    })
    renderizarEn('/')

    const seccion = await screen.findByRole('region', { name: 'Nuestras prestaciones' })
    expect(await within(seccion).findByRole('heading', { level: 3, name: 'Limpieza (profilaxis)' })).toBeInTheDocument()
    expect(within(seccion).getByText('40 min')).toBeInTheDocument()
    expect(within(seccion).getByText('30 min')).toBeInTheDocument()
  })

  it('muestra los horarios de atención y el contacto del consultorio', async () => {
    simularApi({
      'GET /api/publico/prestaciones': { status: 200, cuerpo: [] },
      'GET /api/publico/contacto': { status: 200, cuerpo: { contacto: 'Llamanos al consultorio.' } },
    })
    renderizarEn('/')

    const seccion = await screen.findByRole('region', { name: 'Horarios y contacto' })
    expect(within(seccion).getByText(/Lunes a viernes/)).toBeInTheDocument()
    expect(await within(seccion).findByText('Llamanos al consultorio.')).toBeInTheDocument()
  })

  it('si las prestaciones no cargan, igual ofrece reservar y el manual', async () => {
    simularApi({ 'GET /api/publico/prestaciones': { status: 500 } })
    renderizarEn('/')

    // Un 500 se reintenta una vez (queryClient), por eso la espera más larga.
    expect(await screen.findByText('Elegí la prestación al reservar tu turno.', {}, { timeout: 4000 })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Reservar un turno' })).toHaveAttribute('href', '/reservar')
    expect(screen.getByRole('link', { name: 'Manual de uso' })).toHaveAttribute('href', '/manual')
  })

  it('la cabecera ofrece accesos rápidos a prestaciones, horarios, manual e ingreso (C-25)', async () => {
    simularApi({})
    renderizarEn('/')

    const accesos = await screen.findByRole('navigation', { name: 'Accesos rápidos' })
    expect(within(accesos).getByRole('link', { name: 'Prestaciones' })).toHaveAttribute('href', '#prestaciones')
    expect(within(accesos).getByRole('link', { name: 'Horarios' })).toHaveAttribute('href', '#horarios')
    expect(within(accesos).getByRole('link', { name: 'Manual' })).toHaveAttribute('href', '/manual')
    expect(within(accesos).getByRole('link', { name: 'Ingresar' })).toHaveAttribute('href', '/ingresar')
    expect(document.getElementById('prestaciones')).toHaveAccessibleName('Nuestras prestaciones')
    expect(document.getElementById('horarios')).toHaveAccessibleName('Horarios y contacto')
  })

  it('sin número de WhatsApp configurado no muestra el botón flotante', async () => {
    vi.stubEnv('VITE_WHATSAPP_CONSULTORIO', '')
    simularApi({})
    renderizarEn('/')

    await screen.findByRole('heading', { level: 1, name: 'DentaFlow' })
    expect(screen.queryByRole('link', { name: 'Escribinos por WhatsApp' })).not.toBeInTheDocument()
  })

  it('con el número configurado muestra el botón flotante hacia wa.me (RN-NO-04)', async () => {
    vi.stubEnv('VITE_WHATSAPP_CONSULTORIO', '+54 9 11 0000-0000')
    simularApi({})
    renderizarEn('/')

    const enlace = await screen.findByRole('link', { name: 'Escribinos por WhatsApp' })
    expect(enlace.getAttribute('href')).toMatch(/^https:\/\/wa\.me\/5491100000000\?text=/)
    expect(enlace).toHaveAttribute('target', '_blank')
    expect(enlace).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('C-30: normaliza un número en formato nacional para wa.me', async () => {
    vi.stubEnv('VITE_WHATSAPP_CONSULTORIO', '011 15 5555-0000')
    simularApi({})
    renderizarEn('/')

    const enlace = await screen.findByRole('link', { name: 'Escribinos por WhatsApp' })
    expect(enlace.getAttribute('href')).toMatch(/^https:\/\/wa\.me\/5491155550000\?text=/)
  })

  it('C-30: con un número inválido no muestra el botón flotante ni errores', async () => {
    vi.stubEnv('VITE_WHATSAPP_CONSULTORIO', 'consultar')
    const errores = vi.spyOn(console, 'error')
    simularApi({})
    renderizarEn('/')

    await screen.findByRole('heading', { level: 1, name: 'DentaFlow' })
    expect(screen.queryByRole('link', { name: 'Escribinos por WhatsApp' })).not.toBeInTheDocument()
    expect(errores).not.toHaveBeenCalled()
    errores.mockRestore()
  })
})
