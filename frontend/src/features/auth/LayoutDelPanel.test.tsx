import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderizarEn, simularApi } from '../../test/apiSimulada'
import { apiDeAgenda, sesionProfesional, sesionRecepcion } from '../../test/datosAgenda'

function valorDe(rotulo: string): string | null | undefined {
  return screen.getByText(rotulo).nextElementSibling?.textContent
}

describe('layout del panel (C-25, spec identidad-visual "Layout del panel con sidebar")', () => {
  afterEach(() => {
    sessionStorage.clear()
    vi.unstubAllGlobals()
  })

  it('el botón "Menú" despliega y pliega las secciones en móvil con aria-expanded', async () => {
    simularApi(apiDeAgenda(sesionRecepcion.usuario))
    renderizarEn('/panel', sesionRecepcion)
    const usuario = userEvent.setup()

    const boton = await screen.findByRole('button', { name: 'Menú' })
    const menu = screen.getByRole('navigation', { name: 'Secciones del panel' })
    expect(boton).toHaveAttribute('aria-expanded', 'false')
    expect(boton).toHaveAttribute('aria-controls', menu.id)

    await usuario.click(boton)
    expect(boton).toHaveAttribute('aria-expanded', 'true')

    await usuario.click(boton)
    expect(boton).toHaveAttribute('aria-expanded', 'false')
  })

  it('la cabecera muestra el email, el rol y el cierre de sesión; la barra lleva el logo hacia el panel', async () => {
    simularApi(apiDeAgenda(sesionRecepcion.usuario))
    renderizarEn('/panel', sesionRecepcion)

    const cabecera = await screen.findByRole('banner')
    expect(within(cabecera).getByText('recepcion@example.com')).toBeInTheDocument()
    expect(within(cabecera).getByText('Recepción')).toBeInTheDocument()
    expect(within(cabecera).getByRole('button', { name: 'Cerrar sesión' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'DentaFlow' })).toHaveAttribute('href', '/panel')
  })
})

describe('tablero del panel (C-25, spec identidad-visual "Tablero del panel con KPIs del día")', () => {
  afterEach(() => {
    sessionStorage.clear()
    vi.unstubAllGlobals()
  })

  it('recepción ve los KPIs de los turnos de hoy y el acceso a cargar un turno', async () => {
    simularApi(apiDeAgenda(sesionRecepcion.usuario))
    renderizarEn('/panel', sesionRecepcion)

    await screen.findByRole('heading', { level: 1, name: 'Panel' })
    await waitFor(() => expect(valorDe('Turnos de hoy')).toBe('6'))
    expect(valorDe('Pendientes')).toBe('1')
    expect(valorDe('Confirmados')).toBe('2')
    expect(valorDe('Asistencias')).toBe('1')
    expect(screen.getByRole('link', { name: 'Cargar un turno' })).toHaveAttribute('href', '/panel/agenda/nuevo-turno')
  })

  it('el profesional no ve el acceso a cargar turnos', async () => {
    simularApi(apiDeAgenda(sesionProfesional.usuario))
    renderizarEn('/panel', sesionProfesional)

    await waitFor(() => expect(valorDe('Turnos de hoy')).toBe('6'))
    expect(screen.queryByRole('link', { name: 'Cargar un turno' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver la agenda' })).toHaveAttribute('href', '/panel/agenda')
  })

  it('si la agenda no carga, los KPIs muestran "—" y el panel sigue usable', async () => {
    simularApi(apiDeAgenda(sesionRecepcion.usuario, { status: 500 }))
    renderizarEn('/panel', sesionRecepcion)

    await waitFor(() => expect(valorDe('Turnos de hoy')).toBe('—'))
    expect(screen.getByRole('navigation', { name: 'Secciones del panel' })).toBeInTheDocument()
  })
})
