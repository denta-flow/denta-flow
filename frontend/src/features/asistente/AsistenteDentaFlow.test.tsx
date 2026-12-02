import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { TurnoDeAgenda } from '../agenda/api'
import { pedidos, renderizarEn, sesionDe, simularApi } from '../../test/apiSimulada'

/** Spec asistente-virtual (C-26): Aura, la asistente virtual, conversa con el paciente en el portal y opera en el panel. */

const CATALOGO = {
  'GET /api/publico/prestaciones': {
    status: 200,
    cuerpo: [
      { id: 1, nombre: 'Consulta y Diagnóstico', duracionMinutos: 30 },
      { id: 4, nombre: 'Endodoncia / Conducto', duracionMinutos: 60 },
    ],
  },
  'GET /api/publico/reglas-reserva': { status: 200, cuerpo: { anticipacionMinimaHoras: 36, diasMaximosConsulta: 14 } },
  'GET /api/publico/contacto': { status: 200, cuerpo: { contacto: 'Llamanos al 011 15 5555-0000' } },
  'GET /api/publico/profesionales': (_cuerpo: unknown, url: URL) => ({
    status: 200,
    cuerpo:
      url.searchParams.get('prestacionId') === '4'
        ? [{ id: 11, nombre: 'Martín', apellido: 'Pereyra' }]
        : [
            { id: 10, nombre: 'Laura', apellido: 'Méndez' },
            { id: 11, nombre: 'Martín', apellido: 'Pereyra' },
          ],
  }),
}

function turno(id: number, estado: TurnoDeAgenda['estado']): TurnoDeAgenda {
  return {
    id,
    inicio: '2026-12-02T12:00:00Z',
    fin: '2026-12-02T12:30:00Z',
    estado,
    origen: 'recepcion',
    esSobreturno: false,
    sinConfirmar: false,
    paciente: { id: 1, nombre: 'Lucía', apellido: 'Fernández' },
    prestacion: { id: 1, nombre: 'Consulta y Diagnóstico' },
    profesional: { id: 10, nombre: 'Laura', apellido: 'Méndez' },
    sillon: { id: 1, nombre: 'Sillón 1' },
  }
}

const TURNOS_HOY = [turno(1, 'confirmado'), turno(2, 'confirmado'), turno(3, 'pendiente'), turno(4, 'asistio')]

const AURA = 'Aura, asistente virtual de DentaFlow'

function boton() {
  return screen.getByRole('button', { name: AURA })
}

async function abrir() {
  const usuario = userEvent.setup()
  await usuario.click(await screen.findByRole('button', { name: AURA }))
  return { usuario, panel: screen.getByRole('dialog', { name: /Aura/ }) }
}

/** Escribe en el campo de texto libre y lo manda con Enter. */
async function escribir(usuario: ReturnType<typeof userEvent.setup>, panel: HTMLElement, texto: string) {
  await usuario.type(within(panel).getByRole('textbox', { name: 'Escribí tu consulta' }), `${texto}{Enter}`)
}

describe('AsistenteDentaFlow — portal del paciente', () => {
  afterEach(() => {
    sessionStorage.clear()
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it.each(['/', '/reservar', '/manual'])('aparece en %s, cerrado y sin pedir sus datos a la API hasta abrirse', async (ruta) => {
    const fetchSimulado = simularApi(CATALOGO)
    renderizarEn(ruta)

    expect(await screen.findByRole('button', { name: AURA })).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(pedidos(fetchSimulado).filter((pedido) => /reglas-reserva/.test(pedido))).toEqual([])
  })

  it.each(['/turno/tok-1/confirmar', '/lista-espera/aceptar?token=x', '/ingresar'])('no aparece en %s', async (ruta) => {
    simularApi({})
    renderizarEn(ruta)

    await screen.findByRole('heading', { level: 1 })
    expect(screen.queryByRole('button', { name: AURA })).not.toBeInTheDocument()
  })

  it('el botón flotante muestra el retrato ilustrado de Aura y la invitación "¿Dudas? Hablá con Aura"', async () => {
    simularApi(CATALOGO)
    renderizarEn('/')
    const disparador = await screen.findByRole('button', { name: AURA })

    expect(disparador).toHaveTextContent('¿Dudas? Hablá con Aura')
    expect(disparador.querySelector('[data-avatar-aura]')).toHaveClass('h-14', 'w-14')
    await userEvent.setup().click(disparador)
    expect(disparador).not.toHaveTextContent('¿Dudas? Hablá con Aura')
  })

  it('el retrato aparece en la cabecera (44 px, con anillo y punto en línea) y en cada respuesta (28 px)', async () => {
    simularApi(CATALOGO)
    renderizarEn('/manual')
    const { usuario, panel } = await abrir()

    const cabecera = within(panel).getByRole('heading', { name: /Aura/ }).closest('.bg-medianoche')
    const retrato = cabecera?.querySelector('[data-avatar-aura]')
    expect(retrato).toHaveClass('h-11', 'w-11')
    expect(retrato?.parentElement).toHaveClass('ring-2', 'ring-turquesa')
    await escribir(usuario, panel, 'hola')
    const respuestas = within(panel).getByRole('log').querySelectorAll('[data-autor="aura"] [data-avatar-aura]')
    expect(respuestas).toHaveLength(1)
    expect(respuestas[0]).toHaveClass('h-7', 'w-7')
  })

  it('se presenta como Aura, en línea, con su avatar, un saludo cálido y sugerencias para el paciente', async () => {
    simularApi(CATALOGO)
    renderizarEn('/manual')
    const { panel } = await abrir()

    expect(within(panel).getByRole('heading', { name: 'Aura · Asistente Virtual de DentaFlow' })).toBeInTheDocument()
    expect(within(panel).getByText('En línea')).toBeInTheDocument()
    expect(panel.querySelector('[data-avatar-aura]')).toHaveAttribute('aria-hidden', 'true')
    expect(within(panel).getByText('¡Hola! Soy Aura, la asistente virtual de DentaFlow.')).toBeInTheDocument()
    const campo = within(panel).getByRole('textbox', { name: 'Escribí tu consulta' })
    expect(campo).toHaveAttribute('type', 'text')
    expect(campo).toHaveAttribute('placeholder', 'Escribí tu consulta...')
    const sugerencias = within(panel).getByRole('group', { name: 'Sugerencias' })
    expect(within(sugerencias).getByRole('button', { name: 'Quiero sacar un turno' })).toBeInTheDocument()
    expect(within(panel).queryByRole('button', { name: 'Limpiar chat' })).not.toBeInTheDocument()
  })

  it('"¿Qué tratamientos hacen?" lista el catálogo público con la duración', async () => {
    simularApi(CATALOGO)
    renderizarEn('/manual')
    const { usuario, panel } = await abrir()

    await escribir(usuario, panel, '¿Qué tratamientos hacen?')

    const conversacion = within(panel).getByRole('log')
    expect(await within(conversacion).findByText('Consulta y Diagnóstico — 30 min')).toBeInTheDocument()
    expect(within(conversacion).getByText('Endodoncia / Conducto — 60 min')).toBeInTheDocument()
    expect(within(conversacion).getByRole('link', { name: 'Reservar un turno' })).toHaveAttribute('href', '/reservar')
  })

  it('la anticipación mínima sale de las reglas vigentes', async () => {
    simularApi(CATALOGO)
    renderizarEn('/manual')
    const { usuario, panel } = await abrir()

    await escribir(usuario, panel, '¿con cuánta anticipación reservo?')

    expect(await within(panel).findByText(/36 horas/)).toBeInTheDocument()
  })

  it('el horario de atención usa la configuración del consultorio', async () => {
    simularApi(CATALOGO)
    renderizarEn('/manual')
    const { usuario, panel } = await abrir()

    await usuario.click(within(within(panel).getByRole('group', { name: 'Sugerencias' })).getByRole('button', { name: '¿En qué horario atienden?' }))

    expect(within(panel).getByRole('log')).toHaveTextContent('Lunes a viernes, de 9 a 13 y de 14 a 18 h')
  })

  it('reconoce una pregunta escrita y explica cómo cancelar, sin mandar ese texto a la API', async () => {
    const fetchSimulado = simularApi(CATALOGO)
    renderizarEn('/manual')
    const { usuario, panel } = await abrir()
    const antes = fetchSimulado.mock.calls.length

    await usuario.type(within(panel).getByRole('textbox', { name: 'Escribí tu consulta' }), 'Quiero cancelar mi turno, DNI 30000101')
    await usuario.click(within(panel).getByRole('button', { name: 'Enviar' }))

    const conversacion = within(panel).getByRole('log')
    expect(conversacion).toHaveTextContent('Quiero cancelar mi turno, DNI 30000101')
    expect(conversacion).toHaveTextContent(/enlace "Cancelar el turno" del email/)
    await waitFor(() => expect(conversacion).toHaveTextContent('36 horas'))
    fetchSimulado.mock.calls.slice(antes).forEach(([url, init]) => {
      expect(String(url)).not.toContain('30000101')
      expect(String(init?.body ?? '')).not.toContain('30000101')
    })
  })

  it('fuera de tema responde con empatía y, si insiste, ofrece el contacto del consultorio', async () => {
    simularApi(CATALOGO)
    renderizarEn('/manual')
    const { usuario, panel } = await abrir()

    await escribir(usuario, panel, 'me gusta el fútbol')
    const conversacion = within(panel).getByRole('log')
    expect(conversacion).toHaveTextContent(/Perdón, no llegué a entenderte/)
    expect(conversacion).not.toHaveTextContent(/011 15 5555-0000/)

    await escribir(usuario, panel, '¿y el clima?')
    expect(await within(conversacion).findByText(/011 15 5555-0000/)).toBeInTheDocument()
  })

  it('reserva guiada: pregunta la prestación, ofrece las reales y entrega el acceso con la prestación elegida', async () => {
    simularApi(CATALOGO)
    const { router } = renderizarEn('/manual')
    const { usuario, panel } = await abrir()

    await escribir(usuario, panel, 'necesito atenderme')
    const conversacion = within(panel).getByRole('log')
    expect(conversacion).toHaveTextContent('¿Qué prestación necesitás?')
    const opciones = await within(conversacion).findByRole('group', { name: 'Prestaciones para reservar' })

    await usuario.click(await within(opciones).findByRole('button', { name: 'Endodoncia / Conducto · 60 min' }))
    expect(conversacion).toHaveTextContent('¡Perfecto! Endodoncia / Conducto dura 60 minutos.')
    const acceso = within(conversacion).getByRole('link', { name: 'Reservar Endodoncia / Conducto' })
    expect(acceso).toHaveAttribute('href', '/reservar?prestacion=4')

    await usuario.click(acceso)
    expect(router.state.location.pathname).toBe('/reservar')
    expect(router.state.location.search).toBe('?prestacion=4')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('"Todavía no sé" en la reserva guiada lleva a la reserva completa', async () => {
    simularApi(CATALOGO)
    renderizarEn('/manual')
    const { usuario, panel } = await abrir()

    await usuario.click(within(within(panel).getByRole('group', { name: 'Sugerencias' })).getByRole('button', { name: 'Quiero sacar un turno' }))
    await usuario.click(await within(panel).findByRole('button', { name: 'Todavía no sé' }))

    expect(within(panel).getByRole('link', { name: 'Ir a reservar' })).toHaveAttribute('href', '/reservar')
  })

  it('recuerda la prestación de la charla y responde quién la hace con los profesionales reales', async () => {
    simularApi(CATALOGO)
    renderizarEn('/manual')
    const { usuario, panel } = await abrir()
    const conversacion = within(panel).getByRole('log')
    // El motor reconoce las prestaciones por su nombre real: primero llega el catálogo.
    await escribir(usuario, panel, '¿Qué tratamientos hacen?')
    await within(conversacion).findByText('Endodoncia / Conducto — 60 min')

    await escribir(usuario, panel, '¿cuánto dura un tratamiento de conducto?')
    expect(await within(conversacion).findByText('Endodoncia / Conducto: el turno dura 60 minutos.')).toBeInTheDocument()

    await escribir(usuario, panel, '¿y quién lo hace?')
    expect(await within(conversacion).findByText('Endodoncia / Conducto la realizan:')).toBeInTheDocument()
    expect(within(conversacion).getByText('Martín Pereyra')).toBeInTheDocument()
    expect(within(conversacion).queryByText('Laura Méndez')).not.toBeInTheDocument()
  })

  it('"¿Quién atiende?" junta los profesionales de todas las prestaciones, con el horario y la anticipación', async () => {
    simularApi(CATALOGO)
    renderizarEn('/manual')
    const { usuario, panel } = await abrir()

    await escribir(usuario, panel, 'qué especialistas hay?')

    const conversacion = within(panel).getByRole('log')
    expect(await within(conversacion).findByText('En el consultorio atienden:')).toBeInTheDocument()
    expect(within(conversacion).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Laura Méndez', 'Martín Pereyra'])
    expect(conversacion).toHaveTextContent('Atendemos Lunes a viernes, de 9 a 13 y de 14 a 18 h.')
    expect(await within(conversacion).findByText(/hasta 36 horas antes del turno, dentro de los próximos 14 días/)).toBeInTheDocument()
  })

  it('las sugerencias cambian según el tema y "Limpiar chat" reinicia la charla', async () => {
    simularApi(CATALOGO)
    renderizarEn('/manual')
    const { usuario, panel } = await abrir()
    const sugerencias = () =>
      within(within(panel).getByRole('group', { name: 'Sugerencias' }))
        .getAllByRole('button')
        .map((b) => b.textContent)

    await escribir(usuario, panel, 'quiero cancelar mi turno')
    expect(sugerencias()).toContain('¿Cómo reprogramo mi turno?')
    expect(sugerencias()).not.toContain('¿Cómo cancelo mi turno?')

    await usuario.click(within(panel).getByRole('button', { name: 'Limpiar chat' }))
    expect(within(panel).getByRole('log')).toBeEmptyDOMElement()
    expect(sugerencias()).toContain('Quiero sacar un turno')
    expect(within(panel).getByRole('textbox', { name: 'Escribí tu consulta' })).toHaveFocus()
    expect(within(panel).queryByRole('button', { name: 'Limpiar chat' })).not.toBeInTheDocument()
  })

  it.each(['claro', 'oscuro'])('en modo %s conversa igual y mantiene la identidad turquesa y medianoche', async (tema) => {
    document.documentElement.classList.toggle('dark', tema === 'oscuro')
    try {
      simularApi(CATALOGO)
      renderizarEn('/')
      const { usuario, panel } = await abrir()

      expect(boton().querySelector('[data-retrato-aura]')).toHaveClass('bg-medianoche')
      expect(within(panel).getByRole('heading', { name: /Aura/ }).closest('.bg-medianoche')).not.toBeNull()
      await escribir(usuario, panel, 'hola!')
      expect(within(panel).getByRole('log')).toHaveTextContent('Contame qué necesitás')
    } finally {
      document.documentElement.classList.remove('dark')
    }
  })

  it('se abre con Enter, se cierra con Escape, devuelve el foco y olvida la conversación', async () => {
    simularApi(CATALOGO)
    renderizarEn('/manual')
    const usuario = userEvent.setup()
    const disparador = await screen.findByRole('button', { name: AURA })

    disparador.focus()
    await usuario.keyboard('{Enter}')
    const panel = screen.getByRole('dialog', { name: /Aura/ })
    expect(disparador).toHaveAttribute('aria-expanded', 'true')
    expect(within(panel).getByRole('textbox', { name: 'Escribí tu consulta' })).toHaveFocus()
    await usuario.type(within(panel).getByRole('textbox', { name: 'Escribí tu consulta' }), 'mi email es ana@example.com{Enter}')

    await usuario.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(boton()).toHaveFocus()

    await usuario.keyboard('{Enter}')
    expect(screen.getByRole('dialog')).not.toHaveTextContent('ana@example.com')
    expect(JSON.stringify({ ...sessionStorage, ...localStorage })).not.toContain('ana@example.com')
  })

  it('en la portada con WhatsApp queda encima del botón de WhatsApp', async () => {
    vi.stubEnv('VITE_WHATSAPP_CONSULTORIO', '5491155550000')
    simularApi(CATALOGO)
    renderizarEn('/')

    expect(await screen.findByRole('link', { name: /WhatsApp/ })).toHaveClass('bottom-4')
    expect(boton().closest('[data-asistente]')).toHaveClass('bottom-20')
  })

  it('sin WhatsApp ocupa la esquina', async () => {
    simularApi(CATALOGO)
    renderizarEn('/manual')

    expect((await screen.findByRole('button', { name: AURA })).closest('[data-asistente]')).toHaveClass('bottom-4')
  })
})

describe('AsistenteDentaFlow — panel del consultorio', () => {
  afterEach(() => {
    sessionStorage.clear()
    vi.unstubAllGlobals()
  })

  function apiDelPanel(rol: 'administrador' | 'recepcion' | 'profesional') {
    return simularApi({
      'GET /api/auth/yo': { status: 200, cuerpo: sesionDe(rol).usuario },
      'GET /api/agenda/turnos': { status: 200, cuerpo: TURNOS_HOY },
    })
  }

  it('recepción ve el resumen de hoy por estado y sus accesos, sin horarios y bloqueos', async () => {
    apiDelPanel('recepcion')
    renderizarEn('/panel', sesionDe('recepcion'))
    const { panel } = await abrir()

    expect(within(panel).getByRole('heading', { name: 'Aura · Asistente Virtual de DentaFlow' })).toBeInTheDocument()
    expect(within(panel).getByText(/¡Hola! Soy Aura, tu asistente virtual. Te acompaño como Área de Recepción/)).toBeInTheDocument()
    const resumen = within(panel).getByRole('region', { name: 'Turnos de hoy' })
    expect(await within(resumen).findByText('4 turnos')).toBeInTheDocument()
    expect(within(resumen).getByText('Confirmado').parentElement).toHaveTextContent('2')
    expect(within(resumen).getByText('Pendiente').parentElement).toHaveTextContent('1')

    const accesos = within(panel).getByRole('navigation', { name: 'Accesos directos' })
    expect(within(accesos).getByRole('link', { name: /Cargar turno o sobreturno/ })).toHaveAttribute('href', '/panel/agenda/nuevo-turno')
    expect(within(accesos).getByRole('link', { name: /Lista de espera/ })).toHaveAttribute('href', '/panel/lista-espera')
    expect(within(accesos).getByRole('link', { name: /Guía interactiva/ })).toHaveAttribute('href', '/manual?rol=recepcion&paso=1')
    expect(within(accesos).queryByRole('link', { name: /Horarios y bloqueos/ })).not.toBeInTheDocument()
  })

  it('el administrador además accede a horarios y bloqueos', async () => {
    apiDelPanel('administrador')
    renderizarEn('/panel/agenda', sesionDe('administrador'))
    const { panel } = await abrir()

    const accesos = within(panel).getByRole('navigation', { name: 'Accesos directos' })
    expect(within(accesos).getByRole('link', { name: /Horarios y bloqueos/ })).toHaveAttribute('href', '/panel/horarios')
  })

  it('el profesional solo ve la agenda y la guía', async () => {
    apiDelPanel('profesional')
    renderizarEn('/panel', sesionDe('profesional'))
    const { panel } = await abrir()

    const accesos = within(panel).getByRole('navigation', { name: 'Accesos directos' })
    expect(within(accesos).getAllByRole('link').map((enlace) => enlace.textContent)).toEqual([
      expect.stringMatching(/Mi agenda/),
      expect.stringMatching(/Guía interactiva/),
    ])
  })

  it('un acceso directo navega y cierra el asistente', async () => {
    apiDelPanel('recepcion')
    const { router } = renderizarEn('/panel', sesionDe('recepcion'))
    const { usuario, panel } = await abrir()

    await usuario.click(within(panel).getByRole('link', { name: /Lista de espera/ }))

    expect(router.state.location.pathname).toBe('/panel/lista-espera')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('una pregunta escrita sobre algo que el rol no puede hacer lo explica', async () => {
    apiDelPanel('profesional')
    renderizarEn('/panel', sesionDe('profesional'))
    const { usuario, panel } = await abrir()

    await escribir(usuario, panel, 'quiero cargar un sobreturno')

    expect(within(panel).getByRole('log')).toHaveTextContent(/no está disponible para tu rol: lo hace Administrador del Sistema o Área de Recepción/)
  })

  it('modo operativo: "¿Cuántos turnos hay hoy?" responde con los datos reales del día y el acceso a la agenda', async () => {
    apiDelPanel('recepcion')
    renderizarEn('/panel', sesionDe('recepcion'))
    const { usuario, panel } = await abrir()

    await escribir(usuario, panel, '¿Cuántos turnos hay hoy?')

    const conversacion = within(panel).getByRole('log')
    expect(conversacion).toHaveTextContent('Así viene el día en el consultorio:')
    expect(await within(within(conversacion).getByRole('region', { name: 'Turnos de hoy' })).findByText('4 turnos')).toBeInTheDocument()
    expect(within(conversacion).getByRole('link', { name: 'Ir a Agenda' })).toHaveAttribute('href', '/panel/agenda')
  })

  it('modo operativo: explica paso a paso cómo cargar un sobreturno y agregar a la lista de espera', async () => {
    apiDelPanel('recepcion')
    renderizarEn('/panel', sesionDe('recepcion'))
    const { usuario, panel } = await abrir()
    const conversacion = within(panel).getByRole('log')

    await escribir(usuario, panel, '¿Cómo cargo un sobreturno?')
    expect(conversacion).toHaveTextContent('tocá "Cargar sobreturno"')
    expect(within(conversacion).getByRole('link', { name: 'Ir a Cargar turno o sobreturno' })).toHaveAttribute('href', '/panel/agenda/nuevo-turno')

    await escribir(usuario, panel, '¿Cómo agrego alguien a lista de espera?')
    expect(conversacion).toHaveTextContent('Tocá "Agregar a lista de espera"')
    expect(within(conversacion).getByRole('link', { name: 'Ir a Lista de espera' })).toHaveAttribute('href', '/panel/lista-espera')
  })

  it('modo operativo: el administrador aprende a bloquear un feriado', async () => {
    apiDelPanel('administrador')
    renderizarEn('/panel', sesionDe('administrador'))
    const { usuario, panel } = await abrir()

    await escribir(usuario, panel, '¿Cómo bloqueo un feriado?')

    const conversacion = within(panel).getByRole('log')
    expect(conversacion).toHaveTextContent('"A quién afecta"')
    expect(within(conversacion).getByRole('link', { name: 'Ir a Horarios y bloqueos' })).toHaveAttribute('href', '/panel/horarios')
    expect(within(within(panel).getByRole('group', { name: 'Sugerencias' })).queryByRole('button', { name: '¿Cómo bloqueo un feriado?' })).not.toBeInTheDocument()
  })

  it('las sugerencias del panel dependen del rol', async () => {
    apiDelPanel('profesional')
    renderizarEn('/panel', sesionDe('profesional'))
    const { panel } = await abrir()

    const sugerencias = within(within(panel).getByRole('group', { name: 'Sugerencias' }))
      .getAllByRole('button')
      .map((b) => b.textContent)
    expect(sugerencias).toContain('¿Cuántos turnos hay hoy?')
    expect(sugerencias).not.toContain('¿Cómo cargo un sobreturno?')
    expect(sugerencias).not.toContain('¿Cómo bloqueo un feriado?')
  })

  it.each(['claro', 'oscuro'])('en el panel en modo %s responde por texto libre con Enter', async (tema) => {
    document.documentElement.classList.toggle('dark', tema === 'oscuro')
    try {
      apiDelPanel('administrador')
      renderizarEn('/panel', sesionDe('administrador'))
      const { usuario, panel } = await abrir()

      await escribir(usuario, panel, 'gracias!')
      expect(within(panel).getByRole('log')).toHaveTextContent('¡De nada!')
      expect(within(panel).getByText('En línea')).toBeInTheDocument()
    } finally {
      document.documentElement.classList.remove('dark')
    }
  })
})
