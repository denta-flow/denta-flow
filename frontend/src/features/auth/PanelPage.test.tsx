import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderizarEn, sesionDe, simularApi } from '../../test/apiSimulada'
import type { Rol } from './sesion'

/** C-26: accesos rápidos del inicio del panel según el rol (la ruta y el backend vuelven a verificar el permiso). */
describe('PanelPage — accesos rápidos (C-26)', () => {
  afterEach(() => {
    sessionStorage.clear()
    vi.unstubAllGlobals()
  })

  async function abrir(rol: Rol) {
    simularApi({
      'GET /api/auth/yo': { status: 200, cuerpo: sesionDe(rol).usuario },
      'GET /api/agenda/turnos': { status: 200, cuerpo: [] },
    })
    const resultado = renderizarEn('/panel', sesionDe(rol))
    await screen.findByRole('heading', { level: 1, name: 'Panel' })
    return { ...resultado, accesos: screen.getByRole('navigation', { name: 'Accesos rápidos' }) }
  }

  function destinos(accesos: HTMLElement) {
    return within(accesos)
      .getAllByRole('link')
      .map((enlace) => [enlace.querySelector('[data-titulo]')?.textContent, enlace.getAttribute('href')])
  }

  it('el administrador ve horarios y bloqueos, configuración clínica y la guía de su rol', async () => {
    const { accesos } = await abrir('administrador')

    expect(destinos(accesos)).toEqual([
      ['Horarios y bloqueos', '/panel/horarios'],
      ['Configuración clínica', '/panel/configuracion'],
      ['Guía interactiva', '/manual?rol=administrador&paso=1'],
    ])
  })

  it.each(['recepcion', 'profesional'] as const)('%s solo ve la guía interactiva de su rol', async (rol) => {
    const { accesos } = await abrir(rol)

    expect(destinos(accesos)).toEqual([['Guía interactiva', `/manual?rol=${rol}&paso=1`]])
  })

  it('cada tarjeta lleva a su pantalla', async () => {
    const { accesos, router } = await abrir('administrador')

    await userEvent.setup().click(within(accesos).getByRole('link', { name: /Configuración clínica/ }))

    expect(router.state.location.pathname).toBe('/panel/configuracion')
  })
})
