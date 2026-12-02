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

  it('avanza y retrocede con Siguiente y Anterior, deshabilitados en los extremos, y refleja el paso en la URL', async () => {
    const usuario = userEvent.setup()
    const { router } = await abrir('/manual?rol=profesional&paso=1')
    const recorrido = await screen.findByRole('region', { name: 'Recorrido: Profesional' })
    const total = GUIAS.profesional.pasos.length

    expect(within(recorrido).getByRole('button', { name: 'Anterior' })).toBeDisabled()
    for (let paso = 2; paso <= total; paso++) {
      await usuario.click(within(recorrido).getByRole('button', { name: 'Siguiente' }))
      expect(within(recorrido).getByRole('progressbar')).toHaveAttribute('aria-valuenow', String(paso))
    }
    expect(within(recorrido).getByRole('button', { name: 'Siguiente' })).toBeDisabled()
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
