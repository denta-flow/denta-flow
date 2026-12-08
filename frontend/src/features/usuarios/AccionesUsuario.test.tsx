import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { pedidos, renderizarEn, sesionDe, simularApi } from '../../test/apiSimulada'
import { ADMIN, LAURA, RECEPCION, apiDeUsuarios } from '../../test/datosUsuarios'

const sesionAdmin = { ...sesionDe('administrador'), usuario: ADMIN }

describe('Acciones sobre un usuario (spec "Modificación y baja desde la pantalla")', () => {
  afterEach(() => {
    sessionStorage.clear()
    vi.unstubAllGlobals()
  })

  it('"Reenviar verificación" aparece solo en usuarios pendientes ajenos, llama a la API e informa el envío (C-32)', async () => {
    const api = simularApi({
      ...apiDeUsuarios([{ ...ADMIN, emailVerificado: false }, { ...RECEPCION, emailVerificado: false }, LAURA]),
      'POST /api/usuarios/2/reenviar-verificacion': { status: 202 },
    })
    renderizarEn('/panel/usuarios', sesionAdmin)

    const tabla = await screen.findByRole('table', { name: 'Usuarios del consultorio' })
    const [propia, recepcion, laura] = within(tabla).getAllByRole('row').slice(1)
    expect(within(propia).queryByRole('button', { name: /Reenviar verificación/ })).not.toBeInTheDocument()
    expect(within(laura).queryByRole('button', { name: /Reenviar verificación/ })).not.toBeInTheDocument()

    await userEvent.click(within(recepcion).getByRole('button', { name: 'Reenviar verificación a recepcion@example.com' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Enviamos un nuevo correo de verificación')
    expect(pedidos(api)).toContain('POST /api/usuarios/2/reenviar-verificacion')
  })

  it('"Cambiar email" valida el formato sin llamar a la API y ante un 409 muestra el error junto al campo (C-32)', async () => {
    const api = simularApi({
      ...apiDeUsuarios(),
      'PUT /api/usuarios/2/email': { status: 409, cuerpo: { detail: 'El email ya está en uso' } },
    })
    renderizarEn('/panel/usuarios', sesionAdmin)

    await userEvent.click(await screen.findByRole('button', { name: 'Cambiar email de recepcion@example.com' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Cambiar email de recepcion@example.com' })
    const campo = within(dialogo).getByLabelText('Email nuevo')
    await userEvent.clear(campo)
    await userEvent.type(campo, 'sin-arroba')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Guardar email' }))
    expect(await within(dialogo).findByText('Ingresá un email válido')).toBeInTheDocument()
    expect(pedidos(api)).not.toContain('PUT /api/usuarios/2/email')

    await userEvent.clear(campo)
    await userEvent.type(campo, 'ocupado@example.com')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Guardar email' }))

    expect(await within(dialogo).findByText('El email ya está en uso')).toBeInTheDocument()
    expect(campo).toHaveAttribute('aria-invalid', 'true')
    expect(campo).toHaveValue('ocupado@example.com')
  })

  it('"Cambiar email" guarda, avisa que queda pendiente y actualiza el listado (C-32)', async () => {
    let cambiado = false
    simularApi({
      ...apiDeUsuarios(),
      'GET /api/usuarios': () => ({
        status: 200,
        cuerpo: [ADMIN, cambiado ? { ...RECEPCION, email: 'nueva@example.com', emailVerificado: false } : RECEPCION, LAURA],
      }),
      'PUT /api/usuarios/2/email': (cuerpo) => {
        expect(cuerpo).toEqual({ email: 'nueva@example.com' })
        cambiado = true
        return { status: 200, cuerpo: { ...RECEPCION, email: 'nueva@example.com', emailVerificado: false } }
      },
    })
    renderizarEn('/panel/usuarios', sesionAdmin)

    await userEvent.click(await screen.findByRole('button', { name: 'Cambiar email de recepcion@example.com' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Cambiar email de recepcion@example.com' })
    const campo = within(dialogo).getByLabelText('Email nuevo')
    await userEvent.clear(campo)
    await userEvent.type(campo, 'nueva@example.com')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Guardar email' }))

    expect(await screen.findByText('nueva@example.com')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(/pendiente de verificación/i)
    expect(screen.getByText('Pendiente de verificación')).toBeInTheDocument()
  })

  it('en la propia fila no ofrece cambiar el email ni reenviar la verificación (C-32)', async () => {
    simularApi(apiDeUsuarios([{ ...ADMIN, emailVerificado: false }, RECEPCION]))
    renderizarEn('/panel/usuarios', sesionAdmin)

    const tabla = await screen.findByRole('table', { name: 'Usuarios del consultorio' })
    const propia = within(tabla).getAllByRole('row')[1]
    expect(within(propia).queryAllByRole('button')).toHaveLength(0)
    expect(screen.getByRole('button', { name: 'Cambiar email de recepcion@example.com' })).toBeInTheDocument()
  })

  it('cambiar rol ofrece los profesionales disponibles más el vinculado actual y actualiza la fila', async () => {
    const lauraActiva = { ...LAURA, activo: true }
    let cambiado = false
    simularApi({
      ...apiDeUsuarios(),
      'GET /api/usuarios': () => ({
        status: 200,
        cuerpo: [ADMIN, cambiado ? { ...RECEPCION, rol: 'profesional', profesionalId: 11, profesionalNombre: 'Martín Prueba' } : RECEPCION, lauraActiva],
      }),
      'PUT /api/usuarios/2/rol': (cuerpo) => {
        expect(cuerpo).toEqual({ rol: 'profesional', profesionalId: 11 })
        cambiado = true
        return { status: 200, cuerpo: {} }
      },
    })
    renderizarEn('/panel/usuarios', sesionAdmin)

    await userEvent.click(await screen.findByRole('button', { name: 'Cambiar rol de laura@example.com' }))
    let dialogo = await screen.findByRole('dialog', { name: 'Cambiar rol de laura@example.com' })
    const opcionesDeLaura = within(within(dialogo).getByLabelText('Profesional')).getAllByRole('option')
    expect(opcionesDeLaura.map((o) => o.textContent)).toEqual(expect.arrayContaining(['Laura Ejemplo', 'Martín Prueba']))
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar' }))

    await userEvent.click(screen.getByRole('button', { name: 'Cambiar rol de recepcion@example.com' }))
    dialogo = await screen.findByRole('dialog', { name: 'Cambiar rol de recepcion@example.com' })
    await userEvent.selectOptions(within(dialogo).getByLabelText('Rol'), 'profesional')
    await userEvent.selectOptions(within(dialogo).getByLabelText('Profesional'), '11')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText('Martín Prueba')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Rol actualizado')
  })

  it('desactivar pide confirmación nombrando el email y al confirmar ofrece reactivar', async () => {
    let desactivado = false
    simularApi({
      ...apiDeUsuarios(),
      'GET /api/usuarios': () => ({ status: 200, cuerpo: [ADMIN, { ...RECEPCION, activo: !desactivado }] }),
      'POST /api/usuarios/2/desactivar': () => {
        desactivado = true
        return { status: 200, cuerpo: {} }
      },
    })
    renderizarEn('/panel/usuarios', sesionAdmin)

    await userEvent.click(await screen.findByRole('button', { name: 'Desactivar a recepcion@example.com' }))
    const dialogo = await screen.findByRole('dialog', { name: '¿Desactivar a recepcion@example.com?' })
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Desactivar' }))

    expect(await screen.findByRole('button', { name: 'Reactivar a recepcion@example.com' })).toBeInTheDocument()
    expect(screen.getByText('Inactivo')).toBeInTheDocument()
  })

  it('cancelar la desactivación no llama a la API', async () => {
    const api = simularApi(apiDeUsuarios())
    renderizarEn('/panel/usuarios', sesionAdmin)

    await userEvent.click(await screen.findByRole('button', { name: 'Desactivar a recepcion@example.com' }))
    const dialogo = await screen.findByRole('dialog', { name: '¿Desactivar a recepcion@example.com?' })
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(pedidos(api)).not.toContain('POST /api/usuarios/2/desactivar')
  })

  it('reactivar llama a la API sin pedir confirmación', async () => {
    const api = simularApi({ ...apiDeUsuarios(), 'POST /api/usuarios/3/activar': { status: 200, cuerpo: {} } })
    renderizarEn('/panel/usuarios', sesionAdmin)

    await userEvent.click(await screen.findByRole('button', { name: 'Reactivar a laura@example.com' }))

    await vi.waitFor(() => expect(pedidos(api)).toContain('POST /api/usuarios/3/activar'))
  })

  it('blanquear valida largo y confirmación, y al terminar lo anuncia sin mostrar la contraseña', async () => {
    const api = simularApi({ ...apiDeUsuarios(), 'PUT /api/usuarios/2/contrasena': { status: 204 } })
    renderizarEn('/panel/usuarios', sesionAdmin)

    await userEvent.click(await screen.findByRole('button', { name: 'Blanquear contraseña de recepcion@example.com' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Blanquear contraseña de recepcion@example.com' })
    await userEvent.type(within(dialogo).getByLabelText('Contraseña nueva'), 'corta')
    await userEvent.type(within(dialogo).getByLabelText('Repetí la contraseña'), 'otra')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Cambiar contraseña' }))

    expect(await within(dialogo).findByText('La contraseña debe tener al menos 8 caracteres')).toBeInTheDocument()
    expect(within(dialogo).getByText('Las contraseñas no coinciden')).toBeInTheDocument()
    expect(pedidos(api)).not.toContain('PUT /api/usuarios/2/contrasena')

    await userEvent.clear(within(dialogo).getByLabelText('Contraseña nueva'))
    await userEvent.type(within(dialogo).getByLabelText('Contraseña nueva'), 'contrasena-nueva')
    await userEvent.clear(within(dialogo).getByLabelText('Repetí la contraseña'))
    await userEvent.type(within(dialogo).getByLabelText('Repetí la contraseña'), 'contrasena-nueva')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Cambiar contraseña' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Contraseña cambiada')
    expect(screen.queryByText('contrasena-nueva')).not.toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
