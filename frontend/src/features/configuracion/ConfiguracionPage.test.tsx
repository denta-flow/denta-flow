import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { pedidos, renderizarEn, sesionDe, simularApi } from '../../test/apiSimulada'
import { PARAMETROS, apiDeConfiguracion } from '../../test/datosConfiguracion'
import { sesionAdmin } from '../../test/datosRecursos'

/** Spec configuracion-clinica-ui (C-26): parámetros del consultorio y acceso solo del administrador. */
describe('ConfiguracionPage (C-26)', () => {
  afterEach(() => {
    sessionStorage.clear()
    vi.unstubAllGlobals()
  })

  async function abrir(extra = {}) {
    const fetchSimulado = simularApi(apiDeConfiguracion(extra))
    renderizarEn('/panel/configuracion', sesionAdmin)
    await screen.findByRole('heading', { level: 1, name: 'Configuración clínica' })
    return fetchSimulado
  }

  it('muestra cada parámetro con su descripción, una explicación simple, el valor y la marca de provisorio', async () => {
    await abrir()

    const anticipacion = await screen.findByRole('region', { name: 'Anticipación mínima' })
    expect(anticipacion).toHaveTextContent(PARAMETROS[0].descripcion)
    expect(anticipacion).toHaveTextContent(/turnos con menos de esta cantidad de horas/i)
    expect(within(anticipacion).getByText('Provisorio')).toBeInTheDocument()
    expect(within(anticipacion).getByLabelText('Valor (horas)')).toHaveValue(24)
    expect(within(anticipacion).getByText('Entre 0 y 168 horas')).toBeInTheDocument()

    const contacto = screen.getByRole('region', { name: 'Contacto del consultorio' })
    expect(within(contacto).queryByText('Provisorio')).not.toBeInTheDocument()
    expect(within(contacto).getByLabelText('Texto')).toHaveValue('Llamanos al 011 5555-0000')
  })

  it('explica la ventana de reserva online en lenguaje del consultorio y en solo lectura', async () => {
    await abrir()

    const ventana = await screen.findByRole('region', { name: 'Ventana de reserva online' })
    expect(ventana).toHaveTextContent('14 días corridos')
    expect(ventana).toHaveTextContent(/próximos 14 días corridos/)
    expect(ventana).toHaveTextContent(/soporte del sistema/)
    expect(within(ventana).queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('no muestra claves internas, propiedades ni detalles del servidor (C-26)', async () => {
    const desconocido = { ...PARAMETROS[0], clave: 'parametro-nuevo-interno', descripcion: 'Un ajuste nuevo del consultorio' }
    await abrir({ 'GET /api/parametros': { status: 200, cuerpo: [...PARAMETROS, desconocido] } })
    await screen.findByRole('region', { name: 'Ventana de reserva online' })
    await screen.findByRole('region', { name: 'Un ajuste nuevo del consultorio' })

    const texto = document.body.textContent ?? ''
    expect(texto).not.toMatch(/app\.|dias-maximos|entorno del servidor|application\.ya?ml|\.properties|Spring/i)
    PARAMETROS.concat(desconocido).forEach((parametro) => expect(texto).not.toContain(parametro.clave))
  })

  it('rechaza un entero fuera de rango sin enviar nada', async () => {
    const usuario = userEvent.setup()
    const fetchSimulado = await abrir()

    const anticipacion = await screen.findByRole('region', { name: 'Anticipación mínima' })
    await usuario.clear(within(anticipacion).getByLabelText('Valor (horas)'))
    await usuario.type(within(anticipacion).getByLabelText('Valor (horas)'), '200')
    await usuario.click(within(anticipacion).getByRole('button', { name: 'Guardar' }))

    expect(await within(anticipacion).findByText('Ingresá un número entero entre 0 y 168')).toBeInTheDocument()
    expect(pedidos(fetchSimulado)).not.toContain('PUT /api/parametros/anticipacion-minima-horas')
  })

  it('guarda el valor nuevo, avisa y deja de mostrarlo como provisorio', async () => {
    const usuario = userEvent.setup()
    let parametros = PARAMETROS
    const enviados: unknown[] = []
    await abrir({
      'GET /api/parametros': () => ({ status: 200, cuerpo: parametros }),
      'PUT /api/parametros/anticipacion-minima-horas': (cuerpo: unknown) => {
        enviados.push(cuerpo)
        parametros = parametros.map((p, i) => (i === 0 ? { ...p, valor: '48', provisorio: false } : p))
        return { status: 200, cuerpo: parametros[0] }
      },
    })

    const anticipacion = await screen.findByRole('region', { name: 'Anticipación mínima' })
    await usuario.clear(within(anticipacion).getByLabelText('Valor (horas)'))
    await usuario.type(within(anticipacion).getByLabelText('Valor (horas)'), '48')
    await usuario.click(within(anticipacion).getByRole('button', { name: 'Guardar' }))

    expect(await within(anticipacion).findByRole('status')).toHaveTextContent('Anticipación mínima guardada')
    expect(enviados).toEqual([{ valor: '48' }])
    expect(within(anticipacion).queryByText('Provisorio')).not.toBeInTheDocument()
  })

  it('el menú del administrador ofrece las dos secciones nuevas; el de recepción y el del profesional, no', async () => {
    simularApi(apiDeConfiguracion())
    const { unmount } = renderizarEn('/panel/configuracion', sesionAdmin)
    const menu = await screen.findByRole('navigation', { name: 'Secciones del panel' })
    expect(within(menu).getByRole('link', { name: 'Horarios y bloqueos' })).toHaveAttribute('href', '/panel/horarios')
    expect(within(menu).getByRole('link', { name: 'Configuración' })).toHaveAttribute('href', '/panel/configuracion')
    unmount()
    sessionStorage.clear()

    for (const rol of ['recepcion', 'profesional'] as const) {
      simularApi({ 'GET /api/auth/yo': { status: 200, cuerpo: sesionDe(rol).usuario }, 'GET /api/agenda/turnos': { status: 200, cuerpo: [] } })
      const vista = renderizarEn('/panel', sesionDe(rol))
      const menuDelRol = await screen.findByRole('navigation', { name: 'Secciones del panel' })
      expect(within(menuDelRol).queryByRole('link', { name: 'Horarios y bloqueos' })).not.toBeInTheDocument()
      expect(within(menuDelRol).queryByRole('link', { name: 'Configuración' })).not.toBeInTheDocument()
      vista.unmount()
      sessionStorage.clear()
    }
  })

  it('el profesional no puede usar la pantalla', async () => {
    simularApi({ 'GET /api/auth/yo': { status: 200, cuerpo: sesionDe('profesional').usuario } })
    renderizarEn('/panel/configuracion', sesionDe('profesional'))

    expect(await screen.findByRole('heading', { name: 'No tenés permiso para esta sección' })).toBeInTheDocument()
  })
})
