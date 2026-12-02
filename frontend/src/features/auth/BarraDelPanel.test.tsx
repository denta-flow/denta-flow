import { screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderizarEn, sesionDe, simularApi } from '../../test/apiSimulada'
import { apiDeAgenda } from '../../test/datosAgenda'
import { apiDeRecursos } from '../../test/datosRecursos'
import { ADMIN, apiDeUsuarios } from '../../test/datosUsuarios'

/** Texto del subtítulo al que apunta `aria-labelledby`. */
function labelDe(grupo: HTMLElement): string {
  const id = grupo.getAttribute('aria-labelledby') ?? ''
  return document.getElementById(id)?.textContent ?? ''
}

describe('BarraDelPanel (spec "Menú del panel según el rol")', () => {
  afterEach(() => {
    sessionStorage.clear()
    vi.unstubAllGlobals()
  })

  it('un administrador en usuarios ve Panel, Agenda, Pacientes, Ausentismo, Recursos, Horarios y bloqueos, Usuarios, Configuración y Guía interactiva (C-28), con Usuarios como página actual', async () => {
    simularApi(apiDeUsuarios())
    renderizarEn('/panel/usuarios', { ...sesionDe('administrador'), usuario: ADMIN })

    const menu = await screen.findByRole('navigation', { name: 'Secciones del panel' })
    expect(within(menu).getAllByRole('link').map((enlace) => enlace.textContent)).toEqual([
      'Panel',
      'Agenda',
      'Pacientes',
      'Lista de espera',
      'Ausentismo',
      'Recursos',
      'Horarios y bloqueos',
      'Usuarios',
      'Configuración',
      'Guía interactiva',
    ])
    const panel = within(menu).getByRole('link', { name: 'Panel' })
    const usuarios = within(menu).getByRole('link', { name: 'Usuarios' })
    expect(panel).toHaveAttribute('href', '/panel')
    expect(panel).not.toHaveAttribute('aria-current')
    expect(usuarios).toHaveAttribute('href', '/panel/usuarios')
    expect(usuarios).toHaveAttribute('aria-current', 'page')
  })

  it('recepción en el panel ve solo Panel, Agenda, Pacientes, Lista de espera, Ausentismo, Recursos y Guía interactiva, con Panel como página actual', async () => {
    simularApi({ 'GET /api/auth/yo': { status: 200, cuerpo: sesionDe('recepcion').usuario } })
    renderizarEn('/panel', sesionDe('recepcion'))

    const menu = await screen.findByRole('navigation', { name: 'Secciones del panel' })
    expect(within(menu).getAllByRole('link').map((enlace) => enlace.textContent)).toEqual([
      'Panel',
      'Agenda',
      'Pacientes',
      'Lista de espera',
      'Ausentismo',
      'Recursos',
      'Guía interactiva',
    ])
    expect(within(menu).getByRole('link', { name: 'Panel' })).toHaveAttribute('aria-current', 'page')
    expect(within(menu).getByRole('link', { name: 'Recursos' })).not.toHaveAttribute('aria-current')
  })

  it('un profesional en la pestaña Sillones tiene Recursos como página actual (C-05)', async () => {
    simularApi(apiDeRecursos(sesionDe('profesional').usuario))
    renderizarEn('/panel/recursos/sillones', sesionDe('profesional'))

    const menu = await screen.findByRole('navigation', { name: 'Secciones del panel' })
    expect(within(menu).getAllByRole('link').map((enlace) => enlace.textContent)).toEqual([
      'Panel',
      'Agenda',
      'Pacientes',
      'Ausentismo',
      'Recursos',
      'Guía interactiva',
    ])
    expect(within(menu).getByRole('link', { name: 'Recursos' })).toHaveAttribute('aria-current', 'page')
    expect(within(menu).getByRole('link', { name: 'Recursos' })).toHaveAttribute('href', '/panel/recursos')
  })

  it('un profesional en la agenda con filtros en la URL tiene Agenda como página actual (C-11)', async () => {
    simularApi(apiDeAgenda(sesionDe('profesional').usuario, { status: 200, cuerpo: [] }))
    renderizarEn('/panel/agenda?vista=semana&fecha=2026-12-02&sillonId=1', sesionDe('profesional'))

    const menu = await screen.findByRole('navigation', { name: 'Secciones del panel' })
    expect(within(menu).getAllByRole('link').map((enlace) => enlace.textContent)).toEqual([
      'Panel',
      'Agenda',
      'Pacientes',
      'Ausentismo',
      'Recursos',
      'Guía interactiva',
    ])
    const agenda = within(menu).getByRole('link', { name: 'Agenda' })
    expect(agenda).toHaveAttribute('href', '/panel/agenda')
    expect(agenda).toHaveAttribute('aria-current', 'page')
    expect(within(menu).getByRole('link', { name: 'Panel' })).not.toHaveAttribute('aria-current')
  })

  it('un profesional en el panel de ausentismo tiene Ausentismo como página actual y ve Guía interactiva (C-23, C-24, C-28)', async () => {
    simularApi({ 'GET /api/auth/yo': { status: 200, cuerpo: sesionDe('profesional').usuario } })
    renderizarEn('/panel/ausentismo', sesionDe('profesional'))

    const menu = await screen.findByRole('navigation', { name: 'Secciones del panel' })
    expect(within(menu).getAllByRole('link').map((enlace) => enlace.textContent)).toEqual([
      'Panel',
      'Agenda',
      'Pacientes',
      'Ausentismo',
      'Recursos',
      'Guía interactiva',
    ])
    expect(within(menu).getByRole('link', { name: 'Ausentismo' })).toHaveAttribute('aria-current', 'page')
  })

  it.each(['administrador', 'recepcion', 'profesional'] as const)(
    'el rol %s ve el enlace Guía interactiva hacia la ruta pública /manual, sin marcarlo como actual (C-24, C-28)',
    async (rol) => {
      simularApi({ 'GET /api/auth/yo': { status: 200, cuerpo: sesionDe(rol).usuario } })
      renderizarEn('/panel', sesionDe(rol))

      const menu = await screen.findByRole('navigation', { name: 'Secciones del panel' })
      const manual = within(menu).getByRole('link', { name: 'Guía interactiva' })
      expect(manual).toHaveAttribute('href', '/manual')
      expect(manual).not.toHaveAttribute('aria-current')
    },
  )

  it.each([
    ['administrador', [['Gestión diaria', 5], ['Clínica y equipo', 4], ['Ayuda', 1]]],
    ['recepcion', [['Gestión diaria', 5], ['Clínica y equipo', 1], ['Ayuda', 1]]],
    ['profesional', [['Gestión diaria', 4], ['Clínica y equipo', 1], ['Ayuda', 1]]],
  ] as const)('el rol %s ve el menú agrupado con subtítulos y un nombre accesible por grupo (C-28)', async (rol, grupos) => {
    simularApi({ 'GET /api/auth/yo': { status: 200, cuerpo: sesionDe(rol).usuario } })
    renderizarEn('/panel', sesionDe(rol))

    const menu = await screen.findByRole('navigation', { name: 'Secciones del panel' })
    const encontrados = within(menu).getAllByRole('group')
    expect(encontrados.map((grupo) => [grupo.getAttribute('aria-label') ?? labelDe(grupo), within(grupo).getAllByRole('link').length])).toEqual(grupos)
    expect(within(menu).getByRole('group', { name: 'Clínica y equipo' })).toContainElement(
      within(menu).getByRole('link', { name: 'Recursos' }),
    )
    expect(within(menu).getByRole('group', { name: 'Ayuda' })).toContainElement(
      within(menu).getByRole('link', { name: 'Guía interactiva' }),
    )
  })

  it('en el panel no queda un segundo acceso a Usuarios fuera del menú', async () => {
    simularApi({ 'GET /api/auth/yo': { status: 200, cuerpo: ADMIN } })
    renderizarEn('/panel', { ...sesionDe('administrador'), usuario: ADMIN })

    await screen.findByRole('navigation', { name: 'Secciones del panel' })
    expect(screen.getAllByRole('link', { name: 'Usuarios' })).toHaveLength(1)
  })
})
