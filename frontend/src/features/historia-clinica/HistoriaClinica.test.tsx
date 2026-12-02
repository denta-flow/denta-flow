import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Rol } from '../auth/sesion'
import { renderizarEn, sesionDe, simularApi, type Manejador } from '../../test/apiSimulada'

/**
 * Spec historia-clinica (C-28): pestaña "Historia clínica" en la ficha del paciente, alerta de alergias, solo lectura
 * del administrador, nueva evolución con pieza FDI y turno, edición de antecedentes, "Editar" solo en las propias,
 * versiones y apertura por `?paciente=<id>&vista=historia-clinica`. Datos ficticios.
 */

const VALENTINA = {
  id: 44,
  dni: '30000103',
  nombre: 'Valentina',
  apellido: 'Romero',
  telefono: '1155550103',
  email: 'valentina.romero@example.com',
  turnos: 2,
  ausencias: 0,
}

const LAURA = { id: 10, nombre: 'Laura', apellido: 'Méndez' }
const SOFIA = { id: 12, nombre: 'Sofía', apellido: 'Quiroga' }

function evolucion(datos: Record<string, unknown>) {
  return {
    id: 1,
    fechaAtencion: '2026-11-20',
    piezaDental: 'general',
    diagnostico: 'Control de rutina',
    tratamientoRealizado: 'Examen clínico',
    indicacionesPostoperatorias: null,
    observaciones: null,
    turnoId: 120,
    profesional: LAURA,
    creadoEn: '2026-11-20T13:30:00Z',
    actualizadoEn: '2026-11-20T13:30:00Z',
    editada: false,
    versiones: 0,
    puedeEditar: true,
    ...datos,
  }
}

function historia(rol: Rol) {
  const esProfesional = rol === 'profesional'
  return {
    antecedentes: {
      alergias: 'Látex',
      medicacionActual: 'Ibuprofeno 400 mg a demanda',
      antecedentesMedicos: null,
      observacionesGenerales: 'Ansiedad ante el torno',
      actualizadoEn: '2026-11-20T13:30:00Z',
      actualizadoPor: LAURA,
    },
    puedeEscribir: esProfesional,
    evoluciones: [
      evolucion({ id: 2, puedeEditar: esProfesional, editada: true, versiones: 1, diagnostico: 'Caries corregida' }),
      evolucion({
        id: 1,
        fechaAtencion: '2026-11-19',
        piezaDental: '46',
        diagnostico: 'Pulpitis irreversible en 46',
        profesional: SOFIA,
        puedeEditar: false,
        turnoId: 119,
      }),
    ],
    turnosAtendidos: esProfesional
      ? [{ id: 120, inicio: '2026-11-20T15:00:00Z', prestacion: 'Consulta y Diagnóstico' }]
      : [],
  }
}

function apiDeHistoria(rol: Rol, extra: Record<string, Manejador> = {}) {
  return simularApi({
    'GET /api/auth/yo': { status: 200, cuerpo: sesionDe(rol).usuario },
    'POST /api/pacientes/consulta': { status: 200, cuerpo: { pacientes: [VALENTINA], total: 1, pagina: 0, tamano: 10 } },
    'GET /api/pacientes/44': {
      status: 200,
      cuerpo: { ...VALENTINA, resumen: { asistidos: 2, pendientes: 0, cancelados: 0, ausencias: 0, total: 2 } },
    },
    'GET /api/pacientes/44/turnos': { status: 200, cuerpo: [] },
    'GET /api/pacientes/44/historia-clinica': { status: 200, cuerpo: historia(rol) },
    ...extra,
  })
}

async function abrirHistoria(rol: Rol, extra: Record<string, Manejador> = {}) {
  const simulado = apiDeHistoria(rol, extra)
  renderizarEn('/panel/pacientes', sesionDe(rol))
  await userEvent.click(await screen.findByRole('button', { name: 'Historia clínica de Valentina Romero' }))
  const dialogo = await screen.findByRole('dialog', { name: 'Valentina Romero' })
  await within(dialogo).findByRole('list', { name: 'Evoluciones odontológicas' })
  return { simulado, dialogo }
}

function cuerpoDe(simulado: ReturnType<typeof simularApi>, metodo: string, ruta: string): unknown {
  const llamado = simulado.mock.calls.find(
    ([url, init]) => (init?.method ?? 'GET') === metodo && new URL(url, 'http://localhost').pathname === ruta,
  )
  return llamado === undefined ? undefined : JSON.parse(String(llamado[1]?.body))
}

describe('Historia clínica en la sección Pacientes (C-28)', () => {
  afterEach(() => {
    sessionStorage.clear()
    vi.unstubAllGlobals()
  })

  it('el profesional abre la pestaña con la alerta de alergias, los antecedentes y las evoluciones', async () => {
    const { dialogo } = await abrirHistoria('profesional')

    expect(within(dialogo).getByRole('tab', { name: 'Historia clínica' })).toHaveAttribute('aria-selected', 'true')
    expect(within(dialogo).getByRole('alert')).toHaveTextContent(/Alergias.*Látex/)
    expect(within(dialogo).getByText('Ibuprofeno 400 mg a demanda')).toBeInTheDocument()
    const evoluciones = within(dialogo).getAllByRole('listitem').filter((item) => item.closest('ol[aria-label="Evoluciones odontológicas"]'))
    expect(evoluciones).toHaveLength(2)
    expect(evoluciones[0]).toHaveTextContent('General / Arcada completa')
    expect(evoluciones[0]).toHaveTextContent('Laura Méndez')
    expect(evoluciones[0]).toHaveTextContent('Editada')
    expect(evoluciones[1]).toHaveTextContent('Pieza 46')
    expect(evoluciones[1]).toHaveTextContent('Sofía Quiroga')
    expect(within(evoluciones[0]).getByRole('button', { name: /Editar evolución/ })).toBeInTheDocument()
    expect(within(evoluciones[1]).queryByRole('button', { name: /Editar evolución/ })).not.toBeInTheDocument()
    expect(within(dialogo).getByRole('button', { name: 'Editar antecedentes' })).toBeInTheDocument()
    expect(within(dialogo).getByRole('button', { name: '+ Nueva evolución' })).toBeInTheDocument()
  })

  it('el administrador la ve en modo auditoría, sin botones para escribir', async () => {
    const { dialogo } = await abrirHistoria('administrador')

    expect(within(dialogo).getByText(/Solo lectura \(auditoría\)/)).toBeInTheDocument()
    expect(within(dialogo).queryByRole('button', { name: 'Editar antecedentes' })).not.toBeInTheDocument()
    expect(within(dialogo).queryByRole('button', { name: '+ Nueva evolución' })).not.toBeInTheDocument()
    expect(within(dialogo).queryByRole('button', { name: /Editar evolución/ })).not.toBeInTheDocument()
  })

  it('recepción no ve el botón ni la pestaña de historia clínica y no la pide', async () => {
    const simulado = apiDeHistoria('recepcion')
    renderizarEn('/panel/pacientes', sesionDe('recepcion'))

    await userEvent.click(await screen.findByRole('button', { name: 'Ver ficha e historial de Valentina Romero' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Valentina Romero' })
    expect(screen.queryByRole('button', { name: /^Historia clínica de/ })).not.toBeInTheDocument()
    expect(within(dialogo).queryByRole('tab', { name: 'Historia clínica' })).not.toBeInTheDocument()
    expect(simulado.mock.calls.some(([url]) => String(url).includes('historia-clinica'))).toBe(false)
  })

  it('registra una evolución con pieza FDI y turno atendido, y la fecha sale del turno', async () => {
    const { simulado, dialogo } = await abrirHistoria('profesional', {
      'POST /api/pacientes/44/historia-clinica/evoluciones': {
        status: 201,
        cuerpo: evolucion({ id: 3, piezaDental: '36', diagnostico: 'Caries oclusal en 36' }),
      },
    })

    await userEvent.click(within(dialogo).getByRole('button', { name: '+ Nueva evolución' }))
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Guardar evolución' }))
    expect(await within(dialogo).findByText('Elegí la pieza dental')).toBeInTheDocument()
    expect(within(dialogo).getByText('Completá el diagnóstico')).toBeInTheDocument()

    await userEvent.selectOptions(within(dialogo).getByLabelText('Pieza dental'), '36')
    await userEvent.selectOptions(within(dialogo).getByLabelText('Turno atendido (opcional)'), '120')
    expect(within(dialogo).getByLabelText('Fecha de atención')).toHaveValue('2026-11-20')
    await userEvent.type(within(dialogo).getByLabelText('Diagnóstico'), 'Caries oclusal en 36')
    await userEvent.type(within(dialogo).getByLabelText('Tratamiento realizado'), 'Restauración con resina')
    await userEvent.type(within(dialogo).getByLabelText('Indicaciones postoperatorias'), 'No comer por 2 horas')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Guardar evolución' }))

    await waitFor(() =>
      expect(cuerpoDe(simulado, 'POST', '/api/pacientes/44/historia-clinica/evoluciones')).toEqual({
        turnoId: 120,
        fechaAtencion: '2026-11-20',
        piezaDental: '36',
        diagnostico: 'Caries oclusal en 36',
        tratamientoRealizado: 'Restauración con resina',
        indicacionesPostoperatorias: 'No comer por 2 horas',
        observaciones: null,
      }),
    )
    expect(await within(dialogo).findByText('Evolución registrada')).toBeInTheDocument()
  })

  it('el selector de pieza ofrece las 32 piezas FDI agrupadas por cuadrante y General', async () => {
    const { dialogo } = await abrirHistoria('profesional')
    await userEvent.click(within(dialogo).getByRole('button', { name: '+ Nueva evolución' }))

    const pieza = within(dialogo).getByLabelText('Pieza dental')
    const opciones = within(pieza).getAllByRole('option').map((opcion) => opcion.getAttribute('value'))
    expect(opciones.filter((valor) => valor !== '')).toHaveLength(33)
    expect(opciones).toContain('general')
    expect(within(pieza).getAllByRole('group').map((grupo) => grupo.getAttribute('label'))).toEqual([
      'General',
      'Superior derecho (11–18)',
      'Superior izquierdo (21–28)',
      'Inferior izquierdo (31–38)',
      'Inferior derecho (41–48)',
    ])
  })

  it('edita los antecedentes y manda los campos vacíos como null', async () => {
    const { simulado, dialogo } = await abrirHistoria('profesional', {
      'PUT /api/pacientes/44/historia-clinica/antecedentes': {
        status: 200,
        cuerpo: { ...historia('profesional').antecedentes, alergias: 'Látex y penicilina' },
      },
    })

    await userEvent.click(within(dialogo).getByRole('button', { name: 'Editar antecedentes' }))
    const alergias = within(dialogo).getByLabelText('Alergias')
    await userEvent.clear(alergias)
    await userEvent.type(alergias, 'Látex y penicilina')
    await userEvent.clear(within(dialogo).getByLabelText('Observaciones generales'))
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Guardar antecedentes' }))

    await waitFor(() =>
      expect(cuerpoDe(simulado, 'PUT', '/api/pacientes/44/historia-clinica/antecedentes')).toEqual({
        alergias: 'Látex y penicilina',
        medicacionActual: 'Ibuprofeno 400 mg a demanda',
        antecedentesMedicos: null,
        observacionesGenerales: null,
      }),
    )
    expect(await within(dialogo).findByText('Antecedentes guardados')).toBeInTheDocument()
  })

  it('edita una evolución propia con sus datos precargados', async () => {
    const { simulado, dialogo } = await abrirHistoria('profesional', {
      'PUT /api/pacientes/44/historia-clinica/evoluciones/2': {
        status: 200,
        cuerpo: evolucion({ id: 2, diagnostico: 'Caries corregida otra vez', editada: true, versiones: 2 }),
      },
    })

    await userEvent.click(within(dialogo).getByRole('button', { name: /Editar evolución/ }))
    const diagnostico = within(dialogo).getByLabelText('Diagnóstico')
    expect(diagnostico).toHaveValue('Caries corregida')
    await userEvent.clear(diagnostico)
    await userEvent.type(diagnostico, 'Caries corregida otra vez')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Guardar evolución' }))

    await waitFor(() =>
      expect(cuerpoDe(simulado, 'PUT', '/api/pacientes/44/historia-clinica/evoluciones/2')).toMatchObject({
        diagnostico: 'Caries corregida otra vez',
        piezaDental: 'general',
        turnoId: 120,
      }),
    )
  })

  it('muestra las versiones anteriores de una evolución editada', async () => {
    const { dialogo } = await abrirHistoria('profesional', {
      'GET /api/pacientes/44/historia-clinica/evoluciones/2/versiones': {
        status: 200,
        cuerpo: [
          {
            fechaAtencion: '2026-11-20',
            piezaDental: '36',
            diagnostico: 'Caries oclusal (versión original)',
            tratamientoRealizado: 'Examen clínico',
            indicacionesPostoperatorias: null,
            observaciones: null,
            turnoId: 120,
            escritoEn: '2026-11-20T13:30:00Z',
            reemplazadoEn: '2026-11-21T13:30:00Z',
          },
        ],
      },
    })

    await userEvent.click(within(dialogo).getByRole('button', { name: /Ver versiones anteriores/ }))
    const versiones = await within(dialogo).findByRole('list', { name: 'Versiones anteriores' })
    expect(versiones).toHaveTextContent('Caries oclusal (versión original)')
    expect(versiones).toHaveTextContent('Pieza 36')
  })

  it('se abre directo desde la agenda con ?paciente=<id>&vista=historia-clinica', async () => {
    apiDeHistoria('profesional')
    renderizarEn('/panel/pacientes?paciente=44&vista=historia-clinica', sesionDe('profesional'))

    const dialogo = await screen.findByRole('dialog', { name: 'Valentina Romero' })
    const pestana = within(dialogo).getByRole('tab', { name: 'Historia clínica' })
    expect(pestana).toHaveAttribute('aria-selected', 'true')
    // El foco inicial va a la pestaña activa, no a la que tiene tabindex -1.
    expect(pestana).toHaveFocus()
    expect(await within(dialogo).findByRole('alert')).toHaveTextContent('Látex')
  })

  it('si el paciente de la URL no es visible, avisa y no abre el panel', async () => {
    apiDeHistoria('profesional', { 'GET /api/pacientes/99': { status: 404, cuerpo: { detail: 'No hay un paciente con ese id' } } })
    renderizarEn('/panel/pacientes?paciente=99&vista=historia-clinica', sesionDe('profesional'))

    expect(await screen.findByText('No encontramos al paciente elegido.')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
