import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { pedidos, renderizarEn, simularApi } from '../../test/apiSimulada'

/**
 * C-29: mejoras de la pantalla de ingreso (spec autenticacion-personal), recuperación de contraseña
 * (spec recuperacion-contrasena) y solicitud de acceso del personal (spec solicitud-acceso-personal). Datos ficticios.
 */

const CLAVE_EMAIL_RECORDADO = 'dentaflow.email-recordado'
const GENERICO_RECUPERACION =
  'Si el email corresponde a una cuenta activa, te enviamos un enlace para restablecer la contraseña.'
const GENERICO_SOLICITUD = 'Recibimos tu solicitud. Queda pendiente de aprobación por el administrador del consultorio.'

afterEach(() => {
  sessionStorage.clear()
  localStorage.clear()
  vi.unstubAllGlobals()
})

describe('IngresarPage: mostrar contraseña, recordar email, Bloq Mayús y ayudas (C-29)', () => {
  it('el botón del ojo muestra y oculta la contraseña con nombre accesible y aria-pressed', async () => {
    simularApi({})
    renderizarEn('/ingresar')

    const campo = await screen.findByLabelText('Contraseña')
    const mostrar = screen.getByRole('button', { name: 'Mostrar contraseña' })
    expect(mostrar).toHaveAttribute('aria-pressed', 'false')

    await userEvent.click(mostrar)
    expect(campo).toHaveAttribute('type', 'text')
    const ocultar = screen.getByRole('button', { name: 'Ocultar contraseña' })
    expect(ocultar).toHaveAttribute('aria-pressed', 'true')

    await userEvent.click(ocultar)
    expect(campo).toHaveAttribute('type', 'password')
  })

  it('"Recordar mi email" guarda solo el email tras un ingreso correcto y lo precarga la próxima vez', async () => {
    simularApi({
      'POST /api/auth/login': {
        status: 200,
        cuerpo: {
          token: 't',
          venceEn: '2026-12-02T21:00:00Z',
          usuario: { id: 1, email: 'recepcion@example.com', rol: 'recepcion', profesionalId: null, profesionalNombre: null, activo: true },
        },
      },
      'GET /api/auth/yo': {
        status: 200,
        cuerpo: { id: 1, email: 'recepcion@example.com', rol: 'recepcion', profesionalId: null, profesionalNombre: null, activo: true },
      },
    })
    const { router } = renderizarEn('/ingresar')

    await userEvent.type(await screen.findByLabelText('Email'), 'recepcion@example.com')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'contrasena-secreta')
    await userEvent.click(screen.getByRole('checkbox', { name: 'Recordar mi email' }))
    await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/panel'))
    expect(localStorage.getItem(CLAVE_EMAIL_RECORDADO)).toBe('recepcion@example.com')
    expect(JSON.stringify({ ...localStorage })).not.toContain('contrasena-secreta')
  })

  it('con un email recordado lo precarga y deja la casilla marcada; desmarcarla y entrar lo olvida', async () => {
    localStorage.setItem(CLAVE_EMAIL_RECORDADO, 'admin@example.com')
    simularApi({ 'POST /api/auth/login': { status: 401, cuerpo: { detail: 'x' } } })
    renderizarEn('/ingresar')

    expect(await screen.findByLabelText('Email')).toHaveValue('admin@example.com')
    const recordar = screen.getByRole('checkbox', { name: 'Recordar mi email' })
    expect(recordar).toBeChecked()

    await userEvent.click(recordar)
    await userEvent.type(screen.getByLabelText('Contraseña'), 'otra')
    await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }))

    await screen.findByRole('alert')
    expect(localStorage.getItem(CLAVE_EMAIL_RECORDADO)).toBeNull()
  })

  it('avisa con discreción cuando Bloq Mayús está activado', async () => {
    simularApi({})
    renderizarEn('/ingresar')

    const campo = await screen.findByLabelText('Contraseña')
    expect(screen.queryByText('Bloq Mayús está activado')).not.toBeInTheDocument()
    fireEvent.keyUp(campo, { key: 'A', modifierCapsLock: true })
    expect(await screen.findByText('Bloq Mayús está activado')).toBeInTheDocument()
    fireEvent.keyUp(campo, { key: 'a', modifierCapsLock: false })
    expect(screen.queryByText('Bloq Mayús está activado')).not.toBeInTheDocument()
  })

  it('ofrece recuperar la contraseña y registrarse o solicitar acceso', async () => {
    simularApi({})
    renderizarEn('/ingresar')

    expect(await screen.findByRole('link', { name: '¿Olvidaste tu contraseña?' })).toHaveAttribute(
      'href',
      '/recuperar-contrasena',
    )
    expect(screen.getByRole('link', { name: /Registrate o solicitá acceso/ })).toHaveAttribute('href', '/solicitar-acceso')
  })
})

describe('Recuperar y restablecer la contraseña (C-29)', () => {
  it('pide el enlace y muestra siempre el mensaje genérico', async () => {
    const api = simularApi({
      'POST /api/auth/recuperar-contrasena': (cuerpo) => {
        expect(cuerpo).toEqual({ email: 'recepcion@example.com' })
        return { status: 200, cuerpo: { mensaje: GENERICO_RECUPERACION } }
      },
    })
    renderizarEn('/recuperar-contrasena')

    expect(await screen.findByRole('heading', { name: 'Recuperar contraseña' })).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Email'), 'recepcion@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Enviar enlace' }))

    expect(await screen.findByRole('status')).toHaveTextContent(GENERICO_RECUPERACION)
    expect(pedidos(api)).toEqual(['POST /api/auth/recuperar-contrasena'])
    expect(screen.getByRole('link', { name: 'Volver a ingresar' })).toHaveAttribute('href', '/ingresar')
  })

  it('un email inválido no llama a la API y un 429 avisa que espere', async () => {
    const api = simularApi({ 'POST /api/auth/recuperar-contrasena': { status: 429, cuerpo: { detail: 'x' } } })
    renderizarEn('/recuperar-contrasena')

    await userEvent.type(await screen.findByLabelText('Email'), 'sin-arroba')
    await userEvent.click(screen.getByRole('button', { name: 'Enviar enlace' }))
    expect(await screen.findByText('El email no tiene un formato válido')).toBeInTheDocument()
    expect(pedidos(api)).toEqual([])

    await userEvent.clear(screen.getByLabelText('Email'))
    await userEvent.type(screen.getByLabelText('Email'), 'recepcion@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Enviar enlace' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/demasiados pedidos/i)
  })

  it('restablece con el token del enlace, exige que coincidan y lleva a ingresar', async () => {
    const api = simularApi({
      'POST /api/auth/restablecer-contrasena': (cuerpo) => {
        expect(cuerpo).toEqual({ token: 'token-del-enlace', contrasena: 'contrasena-nueva' })
        return { status: 200, cuerpo: { mensaje: 'Listo' } }
      },
    })
    renderizarEn('/restablecer-contrasena?token=token-del-enlace')

    expect(await screen.findByRole('heading', { name: 'Elegí una contraseña nueva' })).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Contraseña nueva'), 'contrasena-nueva')
    await userEvent.type(screen.getByLabelText('Repetí la contraseña'), 'contrasena-otra')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar contraseña' }))
    expect(await screen.findByText('Las contraseñas no coinciden')).toBeInTheDocument()
    expect(pedidos(api)).toEqual([])

    await userEvent.clear(screen.getByLabelText('Repetí la contraseña'))
    await userEvent.type(screen.getByLabelText('Repetí la contraseña'), 'contrasena-nueva')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar contraseña' }))

    expect(await screen.findByRole('status')).toHaveTextContent(/tu contraseña cambió/i)
    expect(screen.getByRole('link', { name: 'Ir a ingresar' })).toHaveAttribute('href', '/ingresar')
  })

  it('un enlace vencido muestra el error y ofrece pedir uno nuevo', async () => {
    simularApi({
      'POST /api/auth/restablecer-contrasena': {
        status: 400,
        cuerpo: { detail: 'El enlace no es válido o venció. Pedí uno nuevo.' },
      },
    })
    renderizarEn('/restablecer-contrasena?token=vencido')

    await userEvent.type(await screen.findByLabelText('Contraseña nueva'), 'contrasena-nueva')
    await userEvent.type(screen.getByLabelText('Repetí la contraseña'), 'contrasena-nueva')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar contraseña' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('El enlace no es válido o venció. Pedí uno nuevo.')
    expect(screen.getByRole('link', { name: 'Pedir un enlace nuevo' })).toHaveAttribute('href', '/recuperar-contrasena')
  })

  it('sin token avisa que el enlace no es válido y no muestra el formulario', async () => {
    simularApi({})
    renderizarEn('/restablecer-contrasena')

    expect(await screen.findByText(/el enlace no es válido/i)).toBeInTheDocument()
    expect(screen.queryByLabelText('Contraseña nueva')).not.toBeInTheDocument()
  })
})

describe('Solicitar acceso (C-29)', () => {
  it('destaca que el paciente no necesita cuenta y lleva a reservar', async () => {
    simularApi({})
    renderizarEn('/solicitar-acceso')

    expect(await screen.findByText(/Si sos paciente no necesitás crear cuenta/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Reservar turno online/ })).toHaveAttribute('href', '/reservar')
  })

  it('envía la solicitud del personal y avisa que queda pendiente de activación', async () => {
    const api = simularApi({
      'POST /api/auth/solicitar-acceso': (cuerpo) => {
        expect(cuerpo).toEqual({
          nombre: 'Ana Pereyra',
          email: 'ana@example.com',
          contrasena: 'contrasena-de-ana',
          rol: 'profesional',
        })
        return { status: 202, cuerpo: { mensaje: GENERICO_SOLICITUD } }
      },
    })
    renderizarEn('/solicitar-acceso')

    await userEvent.type(await screen.findByLabelText('Nombre y apellido'), 'Ana Pereyra')
    await userEvent.type(screen.getByLabelText('Email'), 'ana@example.com')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'contrasena-de-ana')
    await userEvent.type(screen.getByLabelText('Repetí la contraseña'), 'contrasena-de-ana')
    await userEvent.selectOptions(screen.getByLabelText('Rol que necesitás'), 'profesional')
    await userEvent.click(screen.getByRole('button', { name: 'Enviar solicitud' }))

    expect(await screen.findByRole('status')).toHaveTextContent(GENERICO_SOLICITUD)
    expect(screen.getByRole('status')).toHaveTextContent(/administrador/)
    expect(pedidos(api)).toEqual(['POST /api/auth/solicitar-acceso'])
    expect(screen.queryByRole('button', { name: 'Enviar solicitud' })).not.toBeInTheDocument()
  })

  it('valida los campos antes de enviar', async () => {
    const api = simularApi({})
    renderizarEn('/solicitar-acceso')

    await userEvent.type(await screen.findByLabelText('Contraseña'), 'corta')
    await userEvent.click(screen.getByRole('button', { name: 'Enviar solicitud' }))

    expect(await screen.findByText('Ingresá tu nombre')).toBeInTheDocument()
    expect(screen.getByText('La contraseña debe tener al menos 8 caracteres')).toBeInTheDocument()
    expect(pedidos(api)).toEqual([])
    expect(screen.getByRole('link', { name: 'Volver a ingresar' })).toHaveAttribute('href', '/ingresar')
  })
})
