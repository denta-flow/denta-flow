import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { pedidos, renderizarEn, sesionDe, simularApi } from '../../test/apiSimulada'
import { CON_AFECTADOS, HORARIOS_LAURA, SIN_AFECTADOS, apiDeConfiguracion } from '../../test/datosConfiguracion'
import { sesionAdmin } from '../../test/datosRecursos'

const RUTA = '/panel/horarios'

/** Spec configuracion-clinica-ui (C-26): horario semanal por profesional y bloqueos con turnos afectados. */
describe('HorariosPage (C-26)', () => {
  afterEach(() => {
    sessionStorage.clear()
    vi.unstubAllGlobals()
  })

  async function abrir(extra = {}) {
    const fetchSimulado = simularApi(apiDeConfiguracion(extra))
    renderizarEn(RUTA, sesionAdmin)
    await screen.findByRole('heading', { level: 1, name: 'Horarios y bloqueos' })
    return fetchSimulado
  }

  it('solo ofrece profesionales activos y muestra el horario agrupado por día, ordenado y con días sin atención', async () => {
    await abrir()

    const selector = await screen.findByRole('combobox', { name: 'Profesional' })
    expect(within(selector).getAllByRole('option').map((opcion) => opcion.textContent)).toEqual(['Laura Ejemplo'])

    const semana = await screen.findByRole('list', { name: 'Horario semanal de Laura Ejemplo' })
    const dias = within(semana).getAllByRole('listitem').filter((item) => item.parentElement === semana)
    expect(dias.map((dia) => dia.querySelector('h3')?.textContent)).toEqual([
      'Lunes',
      'Martes',
      'Miércoles',
      'Jueves',
      'Viernes',
      'Sábado',
      'Domingo',
    ])
    expect(within(dias[0]).getAllByRole('button', { name: /^Editar franja/ }).map((b) => b.textContent)).toEqual([
      '09:00–13:00',
      '14:00–18:00',
    ])
    expect(within(dias[1]).getByText('Sin atención')).toBeInTheDocument()
    expect(within(dias[2]).getByText('09:00–13:00')).toBeInTheDocument()
  })

  it('muestra un resumen semanal compacto de lunes a sábado con los bloques activos y las horas totales', async () => {
    await abrir()

    const resumen = await screen.findByRole('region', { name: 'Resumen semanal de Laura Ejemplo' })
    const dias = within(resumen).getAllByRole('listitem')
    expect(dias.map((dia) => dia.querySelector('[data-dia]')?.textContent)).toEqual(['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'])
    expect(dias[0]).toHaveAccessibleName('Lunes: 09:00–13:00 y 14:00–18:00')
    expect(dias[1]).toHaveAccessibleName('Martes: sin atención')
    expect(dias[2]).toHaveAccessibleName('Miércoles: 09:00–13:00')
    expect(resumen).toHaveTextContent('12 h por semana')
    expect(resumen).toHaveTextContent('2 días con atención')
  })

  it('valida la franja antes de enviar: formato HH:mm e inicio anterior al fin', async () => {
    const usuario = userEvent.setup()
    const fetchSimulado = await abrir()
    await screen.findByRole('list', { name: /Horario semanal/ })

    await usuario.click(screen.getByRole('button', { name: 'Agregar franja' }))
    const dialogo = screen.getByRole('dialog', { name: 'Nueva franja de atención' })
    await usuario.clear(within(dialogo).getByLabelText('Desde'))
    await usuario.type(within(dialogo).getByLabelText('Desde'), '18:00')
    await usuario.clear(within(dialogo).getByLabelText('Hasta'))
    await usuario.type(within(dialogo).getByLabelText('Hasta'), '09:00')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Guardar franja' }))

    expect(await within(dialogo).findByText('La hora de fin tiene que ser posterior al inicio')).toBeInTheDocument()
    expect(pedidos(fetchSimulado)).not.toContain('POST /api/profesionales/10/horarios')
  })

  it('crea una franja con el día y las horas elegidas y muestra el 409 del backend sin perder lo cargado', async () => {
    const usuario = userEvent.setup()
    const enviados: unknown[] = []
    await abrir({
      'POST /api/profesionales/10/horarios': (cuerpo: unknown) => {
        enviados.push(cuerpo)
        return { status: 409, cuerpo: { detail: 'El rango se superpone con otro del mismo día' } }
      },
    })
    await screen.findByRole('list', { name: /Horario semanal/ })

    await usuario.click(screen.getByRole('button', { name: 'Agregar franja' }))
    const dialogo = screen.getByRole('dialog', { name: 'Nueva franja de atención' })
    await usuario.selectOptions(within(dialogo).getByLabelText('Día'), 'LUNES')
    await usuario.clear(within(dialogo).getByLabelText('Desde'))
    await usuario.type(within(dialogo).getByLabelText('Desde'), '12:00')
    await usuario.clear(within(dialogo).getByLabelText('Hasta'))
    await usuario.type(within(dialogo).getByLabelText('Hasta'), '15:00')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Guardar franja' }))

    expect(await within(dialogo).findByRole('alert')).toHaveTextContent('El rango se superpone con otro del mismo día')
    expect(enviados).toEqual([{ dia: 'LUNES', inicio: '12:00', fin: '15:00' }])
    expect(within(dialogo).getByLabelText('Desde')).toHaveValue('12:00')
  })

  it('edita una franja existente con PUT /api/horarios/{id} y refresca el horario', async () => {
    const usuario = userEvent.setup()
    let horarios = HORARIOS_LAURA
    const enviados: unknown[] = []
    await abrir({
      'GET /api/profesionales/10/horarios': () => ({ status: 200, cuerpo: horarios }),
      'PUT /api/horarios/3': (cuerpo: unknown) => {
        enviados.push(cuerpo)
        horarios = horarios.map((h) => (h.id === 3 ? { ...h, fin: '19:00' } : h))
        return { status: 200, cuerpo: { ...HORARIOS_LAURA[0], fin: '19:00' } }
      },
    })

    await usuario.click(await screen.findByRole('button', { name: 'Editar franja del lunes 14:00–18:00' }))
    const dialogo = screen.getByRole('dialog', { name: 'Editar franja de atención' })
    await usuario.clear(within(dialogo).getByLabelText('Hasta'))
    await usuario.type(within(dialogo).getByLabelText('Hasta'), '19:00')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Guardar franja' }))

    expect(await screen.findByRole('button', { name: 'Editar franja del lunes 14:00–19:00' })).toBeInTheDocument()
    expect(enviados).toEqual([{ dia: 'LUNES', inicio: '14:00', fin: '19:00' }])
    expect(screen.getByRole('status')).toHaveTextContent('Franja actualizada')
  })

  it('registra un feriado de todo el consultorio con desplazamiento -03:00 y avisa sin alerta si no hay turnos afectados', async () => {
    const usuario = userEvent.setup()
    const enviados: unknown[] = []
    await abrir({
      'POST /api/bloqueos': (cuerpo: unknown) => {
        enviados.push(cuerpo)
        return { status: 201, cuerpo: SIN_AFECTADOS }
      },
    })

    const formulario = await screen.findByRole('form', { name: 'Nuevo bloqueo' })
    await usuario.selectOptions(within(formulario).getByLabelText('A quién afecta'), 'CONSULTORIO')
    expect(within(formulario).queryByLabelText('Profesional del bloqueo')).not.toBeInTheDocument()
    await usuario.type(within(formulario).getByLabelText('Desde'), '2026-12-24T08:00')
    await usuario.type(within(formulario).getByLabelText('Hasta'), '2026-12-24T20:00')
    await usuario.selectOptions(within(formulario).getByLabelText('Motivo'), 'FERIADO')
    await usuario.click(within(formulario).getByRole('button', { name: 'Registrar bloqueo' }))

    await waitFor(() => expect(enviados).toHaveLength(1))
    expect(enviados[0]).toEqual({
      ambito: 'CONSULTORIO',
      profesionalId: null,
      sillonId: null,
      inicio: '2026-12-24T08:00:00-03:00',
      fin: '2026-12-24T20:00:00-03:00',
      motivo: 'FERIADO',
      detalle: null,
    })
    expect(await screen.findByText('Bloqueo registrado. No hay turnos activos en esa franja.')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: /turnos afectados/i })).not.toBeInTheDocument()
  })

  it('muestra la alerta con los turnos afectados en hora del consultorio, sin datos del paciente', async () => {
    const usuario = userEvent.setup()
    await abrir({ 'POST /api/bloqueos': { status: 201, cuerpo: CON_AFECTADOS } })

    const formulario = await screen.findByRole('form', { name: 'Nuevo bloqueo' })
    await usuario.selectOptions(within(formulario).getByLabelText('A quién afecta'), 'PROFESIONAL')
    await usuario.selectOptions(within(formulario).getByLabelText('Profesional del bloqueo'), '10')
    await usuario.type(within(formulario).getByLabelText('Desde'), '2026-12-10T08:00')
    await usuario.type(within(formulario).getByLabelText('Hasta'), '2026-12-10T13:00')
    await usuario.selectOptions(within(formulario).getByLabelText('Motivo'), 'AUSENCIA')
    await usuario.click(within(formulario).getByRole('button', { name: 'Registrar bloqueo' }))

    const alerta = await screen.findByRole('region', { name: '2 turnos afectados por el bloqueo' })
    const filas = within(alerta).getAllByRole('listitem')
    expect(filas).toHaveLength(2)
    expect(filas[0]).toHaveTextContent('jueves 10/12 · 09:00–09:30')
    expect(filas[0]).toHaveTextContent('Laura Ejemplo')
    expect(filas[0]).toHaveTextContent('Sillón 1')
    expect(alerta).toHaveTextContent('no se modificaron')
    expect(alerta).toHaveTextContent(/reprogramalos o avisá a los pacientes desde la agenda/i)
    expect(within(alerta).getByRole('link', { name: 'Ir a la agenda del 10/12' })).toHaveAttribute(
      'href',
      '/panel/agenda?fecha=2026-12-10',
    )
  })

  it('exige el recurso según el ámbito y un fin posterior al inicio, sin enviar nada', async () => {
    const usuario = userEvent.setup()
    const fetchSimulado = await abrir()

    const formulario = await screen.findByRole('form', { name: 'Nuevo bloqueo' })
    await usuario.selectOptions(within(formulario).getByLabelText('A quién afecta'), 'SILLON')
    await usuario.type(within(formulario).getByLabelText('Desde'), '2026-12-10T13:00')
    await usuario.type(within(formulario).getByLabelText('Hasta'), '2026-12-10T08:00')
    await usuario.click(within(formulario).getByRole('button', { name: 'Registrar bloqueo' }))

    expect(await within(formulario).findByText('Elegí el sillón')).toBeInTheDocument()
    expect(within(formulario).getByText('El fin tiene que ser posterior al inicio')).toBeInTheDocument()
    expect(pedidos(fetchSimulado)).not.toContain('POST /api/bloqueos')
  })

  it('recepción no puede usar la pantalla', async () => {
    simularApi({ 'GET /api/auth/yo': { status: 200, cuerpo: sesionDe('recepcion').usuario } })
    renderizarEn(RUTA, sesionDe('recepcion'))

    expect(await screen.findByRole('heading', { name: 'No tenés permiso para esta sección' })).toBeInTheDocument()
  })
})
