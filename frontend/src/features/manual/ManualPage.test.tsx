import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderizarEn, sesionDe, simularApi } from '../../test/apiSimulada'
import { GUIAS } from './guias'

/**
 * Spec manual-publico modificada por C-26: guía interactiva por rol (simulador) con progreso, captura real con puntos
 * de atención, cambio de rol en cualquier momento y estado en la URL; sigue pública, ficticia y accesible.
 */
describe('ManualPage — guía interactiva (C-26)', () => {
  afterEach(() => {
    sessionStorage.clear()
    vi.unstubAllGlobals()
  })

  async function abrir(ruta = '/manual') {
    const fetchSimulado = simularApi({})
    const resultado = renderizarEn(ruta)
    await screen.findByRole('heading', { level: 1, name: 'DentaFlow — Manual de Uso' })
    return { ...resultado, fetchSimulado }
  }

  function tarjetas() {
    return within(screen.getByRole('group', { name: 'Elegí tu rol' })).getAllByRole('button')
  }

  it('sin rol muestra solo el selector con las cuatro tarjetas y ningún recorrido', async () => {
    const { fetchSimulado } = await abrir()

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(tarjetas().map((tarjeta) => tarjeta.querySelector('[data-nombre-rol]')?.textContent)).toEqual([
      'Paciente',
      'Área de Recepción',
      'Profesional',
      'Administrador del Sistema',
    ])
    tarjetas().forEach((tarjeta) => expect(tarjeta).toHaveAttribute('aria-pressed', 'false'))
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
    expect(fetchSimulado).not.toHaveBeenCalled()
  })

  it('al elegir un rol muestra el paso 1 con progreso, captura, puntos de atención y la acción a realizar', async () => {
    const usuario = userEvent.setup()
    const { router } = await abrir()

    await usuario.click(tarjetas()[1])

    expect(tarjetas()[1]).toHaveAttribute('aria-pressed', 'true')
    const recorrido = screen.getByRole('region', { name: 'Recorrido: Área de Recepción' })
    const progreso = within(recorrido).getByRole('progressbar', { name: 'Progreso de la guía' })
    const total = GUIAS.recepcion.pasos.length
    expect(progreso).toHaveAttribute('aria-valuenow', '1')
    expect(progreso).toHaveAttribute('aria-valuemax', String(total))
    expect(within(recorrido).getByText(`Paso 1 de ${total}`)).toBeInTheDocument()
    expect(within(recorrido).getByRole('heading', { level: 3, name: GUIAS.recepcion.pasos[0].titulo })).toBeInTheDocument()
    expect(within(recorrido).getByRole('img')).toHaveAttribute('alt', expect.stringMatching(/.{30,}/))
    expect(within(recorrido).getByText('Qué hacer')).toBeInTheDocument()

    const puntos = within(recorrido).getByRole('list', { name: 'Puntos de atención' })
    expect(within(puntos).getAllByRole('listitem').length).toBeGreaterThan(0)
    expect(router.state.location.search).toBe('?rol=recepcion&paso=1')
  })

  it('avanza y retrocede con Siguiente y Anterior, y en el último paso ofrece "Finalizar recorrido"', async () => {
    const usuario = userEvent.setup()
    const { router } = await abrir('/manual?rol=profesional&paso=1')
    const recorrido = await screen.findByRole('region', { name: 'Recorrido: Profesional' })
    const total = GUIAS.profesional.pasos.length

    expect(within(recorrido).getByRole('button', { name: 'Anterior' })).toBeDisabled()
    for (let paso = 2; paso <= total; paso++) {
      await usuario.click(within(recorrido).getByRole('button', { name: 'Siguiente' }))
      expect(within(recorrido).getByRole('progressbar')).toHaveAttribute('aria-valuenow', String(paso))
    }
    expect(within(recorrido).queryByRole('button', { name: 'Siguiente' })).not.toBeInTheDocument()
    expect(within(recorrido).getByRole('button', { name: 'Finalizar recorrido' })).toBeEnabled()
    expect(router.state.location.search).toBe(`?rol=profesional&paso=${total}`)

    await usuario.click(within(recorrido).getByRole('button', { name: 'Anterior' }))
    expect(within(recorrido).getByText(`Paso ${total - 1} de ${total}`)).toBeInTheDocument()
  })

  it('cambiar de rol en el medio del recorrido vuelve al paso 1 del rol nuevo', async () => {
    const usuario = userEvent.setup()
    const { router } = await abrir('/manual?rol=paciente&paso=2')
    await screen.findByRole('region', { name: 'Recorrido: Paciente' })

    await usuario.click(tarjetas()[3])

    const recorrido = screen.getByRole('region', { name: 'Recorrido: Administrador del Sistema' })
    expect(within(recorrido).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1')
    expect(router.state.location.search).toBe('?rol=administrador&paso=1')
  })

  it('cada punto de atención es un botón numerado que muestra su explicación', async () => {
    const usuario = userEvent.setup()
    await abrir('/manual?rol=paciente&paso=1')
    const recorrido = await screen.findByRole('region', { name: 'Recorrido: Paciente' })
    const primero = GUIAS.paciente.pasos[0].puntos[0]

    const boton = within(recorrido).getByRole('button', { name: `Punto 1: ${primero.texto}` })
    expect(boton).toHaveAttribute('aria-expanded', 'false')
    await usuario.click(boton)
    expect(boton).toHaveAttribute('aria-expanded', 'true')
    expect(within(recorrido).getByRole('status')).toHaveTextContent(primero.texto)
  })

  it('avisa sobre la captura que los números son interactivos', async () => {
    await abrir('/manual?rol=recepcion&paso=1')
    const recorrido = await screen.findByRole('region', { name: 'Recorrido: Área de Recepción' })

    expect(within(recorrido).getByText(/Tocá los números pulsantes sobre la pantalla/)).toBeInTheDocument()
  })

  it('un número abre un mensaje flotante con su explicación, recorre los puntos y se cierra con Escape', async () => {
    const usuario = userEvent.setup()
    await abrir('/manual?rol=recepcion&paso=1')
    const recorrido = await screen.findByRole('region', { name: 'Recorrido: Área de Recepción' })
    const puntos = GUIAS.recepcion.pasos[0].puntos
    const lista = within(recorrido).getByRole('list', { name: 'Puntos de atención' })

    await usuario.click(within(recorrido).getByRole('button', { name: `Punto 1: ${puntos[0].texto}` }))
    let mensaje = within(recorrido).getByRole('dialog', { name: `Punto 1 de ${puntos.length}` })
    expect(mensaje).toHaveTextContent(puntos[0].texto)
    expect(within(lista).getAllByRole('listitem')[0]).toHaveAttribute('aria-current', 'true')

    await usuario.click(within(mensaje).getByRole('button', { name: 'Siguiente punto' }))
    mensaje = within(recorrido).getByRole('dialog', { name: `Punto 2 de ${puntos.length}` })
    expect(mensaje).toHaveTextContent(puntos[1].texto)
    expect(within(lista).getAllByRole('listitem')[1]).toHaveAttribute('aria-current', 'true')

    await usuario.keyboard('{Escape}')
    expect(within(recorrido).queryByRole('dialog')).not.toBeInTheDocument()
    expect(within(recorrido).getByRole('button', { name: `Punto 2: ${puntos[1].texto}` })).toHaveFocus()
  })

  it('en el último punto el mensaje ofrece "Cerrar", y la lista de la derecha también abre cada punto', async () => {
    const usuario = userEvent.setup()
    await abrir('/manual?rol=recepcion&paso=1')
    const recorrido = await screen.findByRole('region', { name: 'Recorrido: Área de Recepción' })
    const ultimo = GUIAS.recepcion.pasos[0].puntos.length

    await usuario.click(within(recorrido).getByRole('button', { name: `Mostrar el punto ${ultimo} en la pantalla` }))
    const mensaje = within(recorrido).getByRole('dialog', { name: `Punto ${ultimo} de ${ultimo}` })
    expect(within(mensaje).queryByRole('button', { name: 'Siguiente punto' })).not.toBeInTheDocument()

    await usuario.click(within(mensaje).getByRole('button', { name: 'Cerrar' }))
    expect(within(recorrido).queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('al finalizar muestra el cierre con elegir otro rol, repetir y probar la sección', async () => {
    const usuario = userEvent.setup()
    const total = GUIAS.paciente.pasos.length
    const { router } = await abrir(`/manual?rol=paciente&paso=${total}`)
    const recorrido = await screen.findByRole('region', { name: 'Recorrido: Paciente' })

    await usuario.click(within(recorrido).getByRole('button', { name: 'Finalizar recorrido' }))

    expect(within(recorrido).getByRole('heading', { name: '¡Recorrido completado!' })).toHaveFocus()
    expect(within(recorrido).getByRole('progressbar')).toHaveAttribute('aria-valuetext', 'Recorrido completado')
    expect(within(recorrido).getByRole('link', { name: 'Ir a probar esta sección' })).toHaveAttribute('href', '/reservar')

    await usuario.click(within(recorrido).getByRole('button', { name: 'Repetir recorrido' }))
    expect(router.state.location.search).toBe('?rol=paciente&paso=1')
    expect(within(recorrido).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1')
  })

  it.each([
    ['recepcion', '/panel/agenda'],
    ['profesional', '/panel/agenda'],
    ['administrador', '/panel/horarios'],
  ] as const)('el cierre de %s lleva a %s', async (rol, destino) => {
    const usuario = userEvent.setup()
    await abrir(`/manual?rol=${rol}&paso=${GUIAS[rol].pasos.length}`)

    await usuario.click(await screen.findByRole('button', { name: 'Finalizar recorrido' }))

    expect(screen.getByRole('link', { name: 'Ir a probar esta sección' })).toHaveAttribute('href', destino)
  })

  it('"Elegir otro rol" cierra el recorrido y deja el foco en las tarjetas de rol', async () => {
    const usuario = userEvent.setup()
    const { router } = await abrir(`/manual?rol=recepcion&paso=${GUIAS.recepcion.pasos.length}`)

    await usuario.click(await screen.findByRole('button', { name: 'Finalizar recorrido' }))
    await usuario.click(screen.getByRole('button', { name: 'Elegir otro rol' }))

    expect(router.state.location.search).toBe('')
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
    expect(tarjetas()[0]).toHaveFocus()
  })

  it('un rol o un paso inválido en la URL no rompe la guía', async () => {
    await abrir('/manual?rol=desconocido&paso=99')
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()

    sessionStorage.clear()
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
    await abrir('/manual?rol=paciente&paso=99')
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1')
  })

  it('cubre lo que pide la spec para cada rol', () => {
    const titulos = (rol: keyof typeof GUIAS) => GUIAS[rol].pasos.map((paso) => paso.titulo).join(' | ')
    expect(titulos('paciente')).toMatch(/reserv/i)
    expect(titulos('paciente')).toMatch(/confirm/i)
    expect(titulos('paciente')).toMatch(/cancel|reprogram/i)
    expect(titulos('paciente')).toMatch(/datos/i)
    expect(titulos('recepcion')).toMatch(/agenda/i)
    expect(titulos('recepcion')).toMatch(/sobreturno/i)
    expect(titulos('recepcion')).toMatch(/asistencia/i)
    expect(titulos('recepcion')).toMatch(/lista de espera/i)
    expect(titulos('recepcion')).toMatch(/whatsapp/i)
    expect(titulos('profesional')).toMatch(/agenda/i)
    expect(titulos('profesional')).toMatch(/asistencia/i)
    expect(titulos('administrador')).toMatch(/recursos/i)
    expect(titulos('administrador')).toMatch(/horarios/i)
    expect(titulos('administrador')).toMatch(/usuarios/i)
    expect(titulos('administrador')).toMatch(/auditor/i)
    expect(titulos('administrador')).toMatch(/parámetros|configuración/i)
  })

  it('los ejemplos usan solo datos ficticios: emails de example.com, DNI 20.000.xxx y teléfonos 5555 (Ley 25.326)', () => {
    const texto = JSON.stringify(GUIAS)
    const emails = texto.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []
    expect(emails.length).toBeGreaterThan(0)
    emails.forEach((email) => expect(email).toMatch(/@example\.com$/))
    const dnis = texto.match(/DNI \d{1,2}\.\d{3}\.\d{3}/g) ?? []
    expect(dnis.length).toBeGreaterThan(0)
    dnis.forEach((dni) => expect(dni).toMatch(/DNI (20|30)\.000\.\d{3}/))
    const telefonos = texto.match(/\b\d{2,4}[ -]?15[ -]?\d{4}-\d{4}\b/g) ?? []
    telefonos.forEach((telefono) => expect(telefono).toMatch(/5555-\d{4}$/))
  })

  it('la jerarquía de encabezados no saltea niveles con un recorrido abierto', async () => {
    await abrir('/manual?rol=recepcion&paso=1')
    await screen.findByRole('progressbar')

    const niveles = screen.getAllByRole('heading').map((encabezado) => Number(encabezado.tagName.slice(1)))
    expect(niveles[0]).toBe(1)
    niveles.slice(1).forEach((nivel, i) => expect(nivel - niveles[i]).toBeLessThanOrEqual(1))
  })

  it('con Tab se llega al logo, al retorno, al tema y a las cuatro tarjetas, con foco visible', async () => {
    await abrir()
    const usuario = userEvent.setup()
    const esperados = [
      screen.getByRole('link', { name: 'DentaFlow' }),
      screen.getByRole('link', { name: 'Volver al inicio' }),
      screen.getByRole('button', { name: 'Cambiar a modo oscuro' }),
      ...tarjetas(),
    ]

    for (const esperado of esperados) {
      await usuario.tab()
      expect(esperado).toHaveFocus()
      expect(esperado.className).toMatch(/focus-visible:ring-2/)
    }
  })

  it('con sesión iniciada ofrece volver al panel', async () => {
    simularApi({ 'GET /api/auth/yo': { status: 200, cuerpo: sesionDe('recepcion').usuario } })
    renderizarEn('/manual', sesionDe('recepcion'))

    expect(await screen.findByRole('link', { name: 'Volver al panel' })).toHaveAttribute('href', '/panel')
  })
})
