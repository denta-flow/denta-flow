import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderizarEn, sesionDe, simularApi } from '../../test/apiSimulada'

/** Spec manual-publico: "Ruta pública del manual", "Estructura por actor", "Privacidad" y "Accesibilidad". */
describe('ManualPage (C-24, US-034)', () => {
  afterEach(() => {
    sessionStorage.clear()
    vi.unstubAllGlobals()
  })

  async function abrirManual() {
    simularApi({})
    const resultado = renderizarEn('/manual')
    await screen.findByRole('heading', { level: 1, name: 'DentaFlow — Manual de Uso' })
    return resultado
  }

  it('presenta un único h1, la introducción y el índice accesible con las cuatro anclas por actor', async () => {
    await abrirManual()

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByText(/sistema de turnos online del consultorio/i)).toBeInTheDocument()
    const indice = screen.getByRole('navigation', { name: 'Índice del manual' })
    const anclas = within(indice).getAllByRole('link')
    expect(anclas.map((ancla) => [ancla.textContent, ancla.getAttribute('href')])).toEqual([
      ['Paciente', '#paciente'],
      ['Recepción', '#recepcion'],
      ['Profesional', '#profesional'],
      ['Administrador', '#administrador'],
    ])
  })

  it('cada ancla del índice apunta a una sección con su h2 y la sección ofrece volver al índice', async () => {
    await abrirManual()

    for (const [id, titulo] of [
      ['paciente', 'Paciente'],
      ['recepcion', 'Recepción'],
      ['profesional', 'Profesional'],
      ['administrador', 'Administrador'],
    ]) {
      const seccion = screen.getByRole('region', { name: titulo })
      expect(seccion).toHaveAttribute('id', id)
      expect(within(seccion).getByRole('heading', { level: 2, name: titulo })).toBeInTheDocument()
      expect(within(seccion).getByRole('link', { name: 'Volver al índice' })).toHaveAttribute('href', '#indice')
    }
    expect(document.getElementById('indice')).toBe(screen.getByRole('navigation', { name: 'Índice del manual' }))
  })

  it('la jerarquía de encabezados no saltea niveles (h1 → h2 → h3)', async () => {
    await abrirManual()

    const niveles = screen.getAllByRole('heading').map((encabezado) => Number(encabezado.tagName.slice(1)))
    expect(niveles[0]).toBe(1)
    niveles.slice(1).forEach((nivel, i) => {
      expect(nivel - niveles[i]).toBeLessThanOrEqual(1)
    })
  })

  it('todas las capturas tienen un texto alternativo descriptivo, carga diferida y dimensiones declaradas', async () => {
    await abrirManual()

    const imagenes = screen.getAllByRole('img')
    expect(imagenes.length).toBeGreaterThanOrEqual(8)
    for (const imagen of imagenes) {
      expect(imagen.getAttribute('alt')?.length ?? 0).toBeGreaterThan(30)
      expect(imagen).toHaveAttribute('src', expect.stringMatching(/^\/manual\/[a-z0-9-]+\.webp$/))
      expect(imagen).toHaveAttribute('loading', 'lazy')
      expect(imagen).toHaveAttribute('width')
      expect(imagen).toHaveAttribute('height')
    }
  })

  it('los ejemplos usan solo datos ficticios: emails de example.com y teléfonos 5555 (Ley 25.326)', async () => {
    await abrirManual()

    const texto = document.body.textContent ?? ''
    const emails = texto.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []
    expect(emails.length).toBeGreaterThan(0)
    emails.forEach((email) => expect(email).toMatch(/@example\.com$/))
    const telefonos = texto.match(/\b\d{2,4}[ -]?15[ -]?\d{4}-\d{4}\b/g) ?? []
    telefonos.forEach((telefono) => expect(telefono).toMatch(/5555-\d{4}$/))
    const dnis = texto.match(/DNI \d{1,2}\.\d{3}\.\d{3}/g) ?? []
    expect(dnis.length).toBeGreaterThan(0)
    dnis.forEach((dni) => expect(dni).toMatch(/DNI (20|30)\.000\.\d{3}/))
  })

  it('sin sesión ofrece volver a la portada; con sesión, volver al panel', async () => {
    await abrirManual()
    expect(screen.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute('href', '/')
    expect(screen.queryByRole('link', { name: 'Volver al panel' })).not.toBeInTheDocument()
  })

  it('con sesión iniciada ofrece volver al panel', async () => {
    simularApi({ 'GET /api/auth/yo': { status: 200, cuerpo: sesionDe('recepcion').usuario } })
    renderizarEn('/manual', sesionDe('recepcion'))

    expect(await screen.findByRole('link', { name: 'Volver al panel' })).toHaveAttribute('href', '/panel')
  })

  it('con Tab se recorren, en orden, el logo, el retorno, el selector de tema (C-25) y las cuatro anclas del índice, todas con foco visible', async () => {
    await abrirManual()
    const usuario = userEvent.setup()
    const indice = screen.getByRole('navigation', { name: 'Índice del manual' })
    const esperados = [
      screen.getByRole('link', { name: 'DentaFlow' }),
      screen.getByRole('link', { name: 'Volver al inicio' }),
      screen.getByRole('button', { name: 'Cambiar a modo oscuro' }),
      ...within(indice).getAllByRole('link'),
    ]

    for (const esperado of esperados) {
      await usuario.tab()
      expect(esperado).toHaveFocus()
      expect(esperado.className).toMatch(/focus-visible:ring-2/)
    }
    await usuario.tab({ shift: true })
    expect(esperados[esperados.length - 2]).toHaveFocus()
  })

  it('todos los enlaces del manual muestran el foco visible', async () => {
    await abrirManual()

    for (const enlace of screen.getAllByRole('link')) {
      expect(enlace.className).toMatch(/focus-visible:ring-2/)
    }
  })
})
