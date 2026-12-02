import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderizarEn, simularApi } from '../../test/apiSimulada'
import { apiDeAgenda, TURNOS_DEL_1_12 } from '../../test/datosAgenda'
import { sesionAdmin as sesionDeAdministrador } from '../../test/datosRecursos'
import { ADMIN } from '../../test/datosUsuarios'
import { contarPorEstado, filtrarTurnos, normalizarTexto } from './filtroRapido'

describe('filtro rápido de la agenda: lógica (C-25, spec identidad-visual "Filtro rápido de la agenda")', () => {
  it('normaliza mayúsculas y tildes', () => {
    expect(normalizarTexto('  Martín PRUEBA ')).toBe('martin prueba')
  })

  it('busca cada palabra en paciente, prestación, profesional y sillón, en cualquier orden', () => {
    expect(filtrarTurnos(TURNOS_DEL_1_12, 'bruno', 'todos').map((turno) => turno.id)).toEqual([2])
    expect(filtrarTurnos(TURNOS_DEL_1_12, 'limpieza martin', 'todos').map((turno) => turno.id)).toEqual([2])
    expect(filtrarTurnos(TURNOS_DEL_1_12, 'sillón 2', 'todos').map((turno) => turno.id)).toEqual([2])
    expect(filtrarTurnos(TURNOS_DEL_1_12, 'nadie', 'todos')).toEqual([])
  })

  it('combina el texto con el estado y sin texto deja todos los del estado', () => {
    expect(filtrarTurnos(TURNOS_DEL_1_12, '', 'confirmado').map((turno) => turno.id)).toEqual([1, 6])
    expect(filtrarTurnos(TURNOS_DEL_1_12, 'ana', 'confirmado').map((turno) => turno.id)).toEqual([1])
    expect(filtrarTurnos(TURNOS_DEL_1_12, '', 'todos')).toHaveLength(TURNOS_DEL_1_12.length)
  })

  it('cuenta los turnos de cada estado', () => {
    expect(contarPorEstado(TURNOS_DEL_1_12)).toEqual({
      pendiente: 1,
      confirmado: 2,
      asistio: 1,
      ausente: 1,
      ausente_con_aviso: 1,
      cancelado: 0,
    })
  })
})

describe('filtro rápido de la agenda: pantalla', () => {
  afterEach(() => {
    sessionStorage.clear()
    vi.unstubAllGlobals()
  })

  it('filtra los turnos cargados por texto sin volver a pedir la agenda', async () => {
    const api = simularApi(apiDeAgenda(ADMIN))
    renderizarEn('/panel/agenda?fecha=2026-12-01', sesionDeAdministrador)
    const usuario = userEvent.setup()
    const lista = await screen.findByRole('list', { name: /Turnos del/ })
    expect(within(lista).getAllByRole('listitem')).toHaveLength(6)
    const pedidosAntes = api.mock.calls.length

    await usuario.type(screen.getByRole('searchbox', { name: 'Buscar en los turnos cargados' }), 'carla')

    expect(within(lista).getAllByRole('listitem')).toHaveLength(1)
    expect(within(lista).getByText('Carla Modelo')).toBeInTheDocument()
    expect(screen.getByText('Mostrando 1 de 6 turnos')).toBeInTheDocument()
    expect(api.mock.calls.length).toBe(pedidosAntes)
  })

  it('filtra por estado con botones que indican si están activos', async () => {
    simularApi(apiDeAgenda(ADMIN))
    renderizarEn('/panel/agenda?fecha=2026-12-01', sesionDeAdministrador)
    const usuario = userEvent.setup()
    const lista = await screen.findByRole('list', { name: /Turnos del/ })
    const estados = screen.getByRole('group', { name: 'Filtrar por estado' })

    await usuario.click(within(estados).getByRole('button', { name: 'Confirmados 2' }))

    expect(within(estados).getByRole('button', { name: 'Confirmados 2' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(estados).getByRole('button', { name: 'Todos 6' })).toHaveAttribute('aria-pressed', 'false')
    expect(within(lista).getAllByRole('listitem')).toHaveLength(2)
  })

  it('si nada coincide lo dice y permite limpiar la búsqueda', async () => {
    simularApi(apiDeAgenda(ADMIN))
    renderizarEn('/panel/agenda?fecha=2026-12-01', sesionDeAdministrador)
    const usuario = userEvent.setup()
    await screen.findByRole('list', { name: /Turnos del/ })

    await usuario.type(screen.getByRole('searchbox', { name: 'Buscar en los turnos cargados' }), 'nadie')
    expect(screen.getByText('Ningún turno coincide con la búsqueda')).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: 'Limpiar la búsqueda' }))
    expect(screen.getByRole('searchbox', { name: 'Buscar en los turnos cargados' })).toHaveValue('')
    expect(await screen.findByRole('list', { name: /Turnos del/ })).toBeInTheDocument()
  })
})
