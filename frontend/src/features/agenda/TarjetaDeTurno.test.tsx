import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { crearQueryClient } from '../../lib/queryClient'
import { renderizarEn, sesionDe, simularApi } from '../../test/apiSimulada'
import { apiDeAgenda, TURNOS_DEL_1_12 } from '../../test/datosAgenda'
import { TarjetaDeTurno } from './TarjetaDeTurno'

const TURNO = TURNOS_DEL_1_12[0]

function mostrar(contenido: ReactNode) {
  return render(<QueryClientProvider client={crearQueryClient()}>{contenido}</QueryClientProvider>)
}

describe('tarjeta de turno', () => {
  it('rotula prestación, profesional y sillón', () => {
    mostrar(<ol><TarjetaDeTurno turno={TURNO} /></ol>)
    const tarjeta = screen.getByRole('listitem')
    expect(within(tarjeta).getByText('Prestación')).toBeVisible()
    expect(within(tarjeta).getByText('Laura Ejemplo')).toBeInTheDocument()
  })

  it('alerta en texto que el turno sigue sin confirmar después del segundo aviso (C-22)', () => {
    const pendiente = TURNOS_DEL_1_12[1]
    mostrar(<ol><TarjetaDeTurno turno={pendiente} /></ol>)
    const tarjeta = screen.getByRole('listitem')
    expect(within(tarjeta).getByText('Pendiente')).toBeInTheDocument()
    expect(within(tarjeta).getByText('Sin confirmar: se reenvió el aviso')).toBeVisible()
  })

  it('sin la marca no muestra la alerta', () => {
    mostrar(<ol><TarjetaDeTurno turno={TURNO} /></ol>)
    expect(screen.queryByText('Sin confirmar: se reenvió el aviso')).not.toBeInTheDocument()
  })

  it('la alerta también se ve en la versión compacta y su ícono no se lee', () => {
    const pendiente = TURNOS_DEL_1_12[1]
    mostrar(<ol><TarjetaDeTurno turno={pendiente} compacta /></ol>)
    const alerta = screen.getByText('Sin confirmar: se reenvió el aviso')
    expect(alerta).toBeVisible()
    const icono = alerta.closest('[data-alerta="sin-confirmar"]')?.querySelector('svg')
    expect(icono).toHaveAttribute('aria-hidden', 'true')
  })

  it('la versión compacta (columnas angostas de la semana) apila los datos y deja los rótulos para lectores de pantalla', () => {
    mostrar(<ol><TarjetaDeTurno turno={TURNO} compacta /></ol>)
    const tarjeta = screen.getByRole('listitem')
    expect(within(tarjeta).getByText('Prestación')).toHaveClass('sr-only')
    expect(tarjeta.querySelector('dl')).toHaveClass('grid-cols-1')
  })
})

describe('acceso a la historia clínica desde la agenda (C-28)', () => {
  afterEach(() => {
    sessionStorage.clear()
    vi.unstubAllGlobals()
  })

  it('el profesional ve "Historia clínica" solo en los turnos asistidos, con el id del paciente en la URL', async () => {
    simularApi(apiDeAgenda(sesionDe('profesional').usuario))
    renderizarEn('/panel/agenda?vista=dia&fecha=2026-12-01', sesionDe('profesional'))

    const enlace = await screen.findByRole('link', { name: 'Historia clínica de Carla Modelo' })
    expect(enlace).toHaveAttribute('href', '/panel/pacientes?paciente=103&vista=historia-clinica')
    expect(screen.getAllByRole('link', { name: /^Historia clínica de/ })).toHaveLength(1)
  })

  it.each(['administrador', 'recepcion'] as const)('el rol %s no ve el acceso en la agenda', async (rol) => {
    simularApi(apiDeAgenda(sesionDe(rol).usuario))
    renderizarEn('/panel/agenda?vista=dia&fecha=2026-12-01', sesionDe(rol))

    await screen.findAllByText('Carla Modelo')
    expect(screen.queryByRole('link', { name: /^Historia clínica de/ })).not.toBeInTheDocument()
  })
})
