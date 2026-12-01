import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderizarEn, simularApi, type RespuestaSimulada } from '../../test/apiSimulada'
import { sesionRecepcion } from '../../test/datosAgenda'
import { apiDeRecursos } from '../../test/datosRecursos'

/** Buscador de pacientes de la carga manual (C-25, spec identidad-visual "Buscador de pacientes en la carga manual"). */

const ANA = { id: 5, dni: '30123456', nombre: 'Ana', apellido: 'Ejemplo', telefono: '+541155550000', email: 'ana@example.com' }
const BRUNO = { id: 6, dni: '30999888', nombre: 'Bruno', apellido: 'Muestra', telefono: '+541155551111', email: 'bruno@example.com' }

function porDni(cuerpo: unknown): RespuestaSimulada {
  const { dni } = cuerpo as { dni: string }
  const paciente = [ANA, BRUNO].find((posible) => posible.dni === dni)
  return paciente === undefined ? { status: 404, cuerpo: { detail: 'No hay un paciente con ese DNI' } } : { status: 200, cuerpo: paciente }
}

async function abrirBuscador() {
  const simulada = simularApi(apiDeRecursos(sesionRecepcion.usuario, { 'POST /api/pacientes/busqueda': porDni }))
  renderizarEn('/panel/agenda/nuevo-turno', sesionRecepcion)
  const usuario = userEvent.setup()
  await screen.findByRole('option', { name: 'Limpieza' })
  await usuario.click(screen.getByRole('button', { name: 'Buscar paciente existente' }))
  const dialogo = await screen.findByRole('dialog', { name: 'Buscar paciente existente' })
  return { simulada, usuario, dialogo }
}

async function buscarEn(dialogo: HTMLElement, usuario: ReturnType<typeof userEvent.setup>, dni: string) {
  const campo = within(dialogo).getByLabelText('DNI del paciente')
  await usuario.clear(campo)
  await usuario.type(campo, dni)
  await usuario.click(within(dialogo).getByRole('button', { name: 'Buscar' }))
}

describe('buscador de pacientes existentes en Nuevo turno', () => {
  afterEach(() => {
    sessionStorage.clear()
    vi.unstubAllGlobals()
  })

  it('busca por DNI con el endpoint de C-12 (DNI en el cuerpo) y al elegir completa el formulario', async () => {
    const { simulada, usuario, dialogo } = await abrirBuscador()

    await buscarEn(dialogo, usuario, '30.123.456')
    await usuario.click(await within(dialogo).findByRole('button', { name: 'Usar a Ana Ejemplo' }))

    expect(screen.queryByRole('dialog', { name: 'Buscar paciente existente' })).not.toBeInTheDocument()
    expect(screen.getByLabelText('DNI')).toHaveValue('30123456')
    expect(screen.getByLabelText('Nombre')).toHaveValue('Ana')
    expect(screen.getByLabelText('Email')).toHaveValue('ana@example.com')
    expect(screen.getByText('Paciente encontrado: revisá sus datos y corregilos si hace falta')).toBeInTheDocument()
    const busquedas = simulada.mock.calls.filter(([url]) => String(url).includes('/api/pacientes/busqueda'))
    expect(busquedas.map(([, init]) => JSON.parse(String(init?.body)))).toEqual([{ dni: '30123456' }])
    expect(busquedas.every(([url]) => !String(url).includes('30123456'))).toBe(true)
  })

  it('junta los encontrados y permite filtrarlos por nombre', async () => {
    const { usuario, dialogo } = await abrirBuscador()

    await buscarEn(dialogo, usuario, '30123456')
    await within(dialogo).findByRole('button', { name: 'Usar a Ana Ejemplo' })
    await buscarEn(dialogo, usuario, '30999888')
    await within(dialogo).findByRole('button', { name: 'Usar a Bruno Muestra' })

    const lista = within(dialogo).getByRole('list', { name: 'Pacientes encontrados' })
    expect(within(lista).getAllByRole('listitem')).toHaveLength(2)
    await usuario.type(within(dialogo).getByRole('searchbox', { name: 'Filtrar pacientes encontrados' }), 'bru')
    expect(within(lista).getAllByRole('listitem')).toHaveLength(1)
    expect(within(lista).getByText('Bruno Muestra')).toBeInTheDocument()
  })

  it('un DNI no registrado ofrece cargarlo como paciente nuevo con ese DNI', async () => {
    const { usuario, dialogo } = await abrirBuscador()

    await buscarEn(dialogo, usuario, '40111222')
    expect(await within(dialogo).findByText('No hay un paciente registrado con ese DNI')).toBeInTheDocument()
    await usuario.click(within(dialogo).getByRole('button', { name: 'Cargar como paciente nuevo' }))

    expect(screen.queryByRole('dialog', { name: 'Buscar paciente existente' })).not.toBeInTheDocument()
    expect(screen.getByLabelText('DNI')).toHaveValue('40111222')
    expect(screen.getByLabelText('Nombre')).toHaveValue('')
    expect(screen.getByText('Paciente nuevo: completá sus datos')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByLabelText('Nombre')).toHaveFocus())
  })

  it('valida el DNI antes de consultar', async () => {
    const { simulada, usuario, dialogo } = await abrirBuscador()

    await buscarEn(dialogo, usuario, '12')

    expect(within(dialogo).getByLabelText('DNI del paciente')).toHaveAttribute('aria-invalid', 'true')
    expect(simulada.mock.calls.some(([url]) => String(url).includes('/api/pacientes/busqueda'))).toBe(false)
  })
})
