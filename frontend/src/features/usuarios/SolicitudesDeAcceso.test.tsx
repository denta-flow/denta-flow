import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderizarEn, sesionDe, simularApi } from '../../test/apiSimulada'
import { ADMIN, apiDeUsuarios } from '../../test/datosUsuarios'

/** C-29, spec solicitud-acceso-personal: el administrador ve y resuelve las solicitudes pendientes. Datos ficticios. */

const sesionAdmin = { ...sesionDe('administrador'), usuario: ADMIN }

const ANA = { id: 7, nombre: 'Ana Pereyra', email: 'ana@example.com', rolSolicitado: 'recepcion', creadaEn: '2026-12-01T13:00:00Z' }
const BRUNO = { id: 8, nombre: 'Bruno Díaz', email: 'bruno@example.com', rolSolicitado: 'profesional', creadaEn: '2026-12-01T14:00:00Z' }

afterEach(() => {
  sessionStorage.clear()
  vi.unstubAllGlobals()
})

describe('Solicitudes de acceso en /panel/usuarios (C-29)', () => {
  it('sin solicitudes pendientes no muestra la sección', async () => {
    simularApi({ ...apiDeUsuarios(), 'GET /api/usuarios/solicitudes': { status: 200, cuerpo: [] } })
    renderizarEn('/panel/usuarios', sesionAdmin)

    await screen.findByRole('table', { name: 'Usuarios del consultorio' })
    expect(screen.queryByRole('region', { name: /Solicitudes de acceso/ })).not.toBeInTheDocument()
  })

  it('lista las pendientes con nombre, email y rol pedido, y aprueba como recepción', async () => {
    let aprobada: unknown = null
    let pendientes = [ANA, BRUNO]
    simularApi({
      ...apiDeUsuarios(),
      'GET /api/usuarios/solicitudes': () => ({ status: 200, cuerpo: pendientes }),
      'POST /api/usuarios/solicitudes/7/aprobar': (cuerpo) => {
        aprobada = cuerpo
        pendientes = [BRUNO]
        return {
          status: 200,
          cuerpo: { id: 20, email: 'ana@example.com', rol: 'recepcion', profesionalId: null, profesionalNombre: null, activo: true },
        }
      },
    })
    renderizarEn('/panel/usuarios', sesionAdmin)

    const region = await screen.findByRole('region', { name: 'Solicitudes de acceso pendientes (2)' })
    expect(within(region).getByText('Ana Pereyra')).toBeInTheDocument()
    expect(within(region).getByText('ana@example.com')).toBeInTheDocument()
    expect(within(region).getAllByText('Recepción').length).toBeGreaterThan(0)

    await userEvent.click(within(region).getByRole('button', { name: 'Aprobar la solicitud de Ana Pereyra' }))

    expect(aprobada).toEqual({ rol: 'recepcion', profesionalId: null })
    expect(await screen.findByRole('region', { name: 'Solicitudes de acceso pendientes (1)' })).toBeInTheDocument()
  })

  it('aprobar como profesional pide elegir el profesional a vincular', async () => {
    let aprobada: unknown = null
    simularApi({
      ...apiDeUsuarios(),
      'GET /api/usuarios/solicitudes': { status: 200, cuerpo: [BRUNO] },
      'POST /api/usuarios/solicitudes/8/aprobar': (cuerpo) => {
        aprobada = cuerpo
        return {
          status: 200,
          cuerpo: { id: 21, email: 'bruno@example.com', rol: 'profesional', profesionalId: 11, profesionalNombre: 'Martín Prueba', activo: true },
        }
      },
    })
    renderizarEn('/panel/usuarios', sesionAdmin)

    const region = await screen.findByRole('region', { name: /Solicitudes de acceso pendientes/ })
    await userEvent.click(within(region).getByRole('button', { name: 'Aprobar la solicitud de Bruno Díaz' }))

    const dialogo = await screen.findByRole('dialog', { name: 'Aprobar a Bruno Díaz' })
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Aprobar y crear usuario' }))
    expect(await within(dialogo).findByText('Elegí el profesional a vincular')).toBeInTheDocument()
    expect(aprobada).toBeNull()

    await userEvent.selectOptions(within(dialogo).getByLabelText('Profesional'), '11')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Aprobar y crear usuario' }))

    await vi.waitFor(() => expect(aprobada).toEqual({ rol: 'profesional', profesionalId: 11 }))
  })

  it('rechaza una solicitud con un diálogo de confirmación', async () => {
    let rechazada = false
    simularApi({
      ...apiDeUsuarios(),
      'GET /api/usuarios/solicitudes': () => ({ status: 200, cuerpo: rechazada ? [] : [ANA] }),
      'POST /api/usuarios/solicitudes/7/rechazar': () => {
        rechazada = true
        return { status: 204 }
      },
    })
    renderizarEn('/panel/usuarios', sesionAdmin)

    const region = await screen.findByRole('region', { name: /Solicitudes de acceso pendientes/ })
    await userEvent.click(within(region).getByRole('button', { name: 'Rechazar la solicitud de Ana Pereyra' }))
    expect(rechazada).toBe(false)
    const dialogo = await screen.findByRole('dialog', { name: '¿Rechazar la solicitud de Ana Pereyra?' })
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Rechazar solicitud' }))

    await vi.waitFor(() => expect(rechazada).toBe(true))
    await vi.waitFor(() =>
      expect(screen.queryByRole('region', { name: /Solicitudes de acceso pendientes/ })).not.toBeInTheDocument(),
    )
  })
})
