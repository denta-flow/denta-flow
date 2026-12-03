import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderizarEn, sesionDe, simularApi, type Manejador } from '../../test/apiSimulada'

/**
 * Spec panel-pacientes (C-27): búsqueda mientras se escribe, contador y paginación, ficha con resumen e historial,
 * acciones por rol con el paciente precargado por id y edición del contacto. Datos ficticios.
 */

const ANA = {
  id: 42,
  dni: '30111222',
  nombre: 'Ana',
  apellido: 'Gómez',
  telefono: '1155550000',
  email: 'ana@example.com',
  turnos: 3,
  ausencias: 1,
}
const LUIS = { ...ANA, id: 43, dni: '30111333', nombre: 'Luis', apellido: 'Pérez', email: 'luis@example.com', turnos: 0, ausencias: 0 }

interface Consulta {
  texto?: string
  pagina?: number
  tamano?: number
  filtro?: string
}

const INDICADORES = { total: 25, conTurnos: 18, conAusencias: 4 }

function apiDePacientes(extra: Record<string, Manejador> = {}) {
  const consultas: Consulta[] = []
  const simulado = simularApi({
    'POST /api/pacientes/consulta': (cuerpo) => {
      const pedido = cuerpo as Consulta
      consultas.push(pedido)
      const texto = (pedido.texto ?? '').toLowerCase()
      const todos = [ANA, LUIS]
        .filter((p) => texto === '' || `${p.nombre} ${p.apellido}`.toLowerCase().includes(texto))
        .filter((p) => pedido.filtro !== 'con_ausencias' || p.ausencias > 0)
        .filter((p) => pedido.filtro !== 'con_turnos' || p.turnos > 0)
      const total = texto === '' && (pedido.filtro ?? 'todos') === 'todos' ? 25 : todos.length
      return {
        status: 200,
        cuerpo: { pacientes: todos, total, pagina: pedido.pagina ?? 0, tamano: 10, indicadores: INDICADORES },
      }
    },
    'GET /api/pacientes/42': {
      status: 200,
      cuerpo: { ...ANA, resumen: { asistidos: 1, pendientes: 1, cancelados: 0, ausencias: 1, total: 3 } },
    },
    'GET /api/pacientes/42/turnos': {
      status: 200,
      cuerpo: [
        {
          id: 9,
          inicio: '2026-12-05T13:00:00Z',
          fin: '2026-12-05T13:30:00Z',
          estado: 'confirmado',
          esSobreturno: false,
          prestacion: { id: 2, nombre: 'Limpieza Dental y Profilaxis' },
          profesional: { id: 10, nombre: 'Laura', apellido: 'Méndez' },
          sillon: { id: 1, nombre: 'Sillón 1' },
        },
        {
          id: 8,
          inicio: '2026-11-10T13:00:00Z',
          fin: '2026-11-10T13:30:00Z',
          estado: 'ausente',
          esSobreturno: false,
          prestacion: { id: 1, nombre: 'Consulta y Diagnóstico' },
          profesional: { id: 10, nombre: 'Laura', apellido: 'Méndez' },
          sillon: { id: 1, nombre: 'Sillón 1' },
        },
      ],
    },
    ...extra,
  })
  return { simulado, consultas }
}

async function filaDe(nombre: RegExp) {
  const tabla = await screen.findByRole('table', { name: 'Pacientes del consultorio' })
  const fila = within(tabla)
    .getAllByRole('row')
    .find((f) => nombre.test(f.textContent ?? ''))
  if (fila === undefined) throw new Error('fila no encontrada')
  return fila
}

describe('PacientesPage (spec panel-pacientes)', () => {
  afterEach(() => {
    sessionStorage.clear()
    vi.unstubAllGlobals()
  })

  it('lista pacientes con DNI, contacto, turnos y ausencias, y el contador total', async () => {
    apiDePacientes()
    renderizarEn('/panel/pacientes', sesionDe('recepcion'))

    expect(await screen.findByRole('heading', { name: 'Pacientes', level: 1 })).toBeInTheDocument()
    const fila = await filaDe(/Gómez/)
    expect(within(fila).getByText('30111222')).toBeInTheDocument()
    expect(within(fila).getByText('ana@example.com')).toBeInTheDocument()
    expect(within(fila).getByText('1155550000')).toBeInTheDocument()
    expect(within(fila).getByText('3')).toBeInTheDocument()
    expect(screen.getByText('25 pacientes')).toBeInTheDocument()
  })

  it('busca mientras se escribe, con el texto en el cuerpo del POST y nunca en la URL', async () => {
    const { simulado, consultas } = apiDePacientes()
    const usuario = userEvent.setup()
    renderizarEn('/panel/pacientes', sesionDe('recepcion'))
    await filaDe(/Gómez/)

    await usuario.type(screen.getByRole('searchbox', { name: 'Buscar por nombre, apellido, DNI o email' }), 'ana')

    await waitFor(() => expect(consultas.at(-1)?.texto).toBe('ana'))
    expect(await screen.findByText('1 paciente')).toBeInTheDocument()
    expect(within(screen.getByRole('table', { name: 'Pacientes del consultorio' })).queryByText(/Pérez/)).toBeNull()
    for (const [url] of simulado.mock.calls) {
      expect(String(url)).not.toContain('ana')
    }
  })

  it('pagina con anterior y siguiente', async () => {
    const { consultas } = apiDePacientes()
    renderizarEn('/panel/pacientes', sesionDe('administrador'))
    await filaDe(/Gómez/)

    expect(screen.getByText('Página 1 de 3')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Página anterior' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Página siguiente' }))

    await waitFor(() => expect(consultas.at(-1)?.pagina).toBe(1))
    expect(await screen.findByText('Página 2 de 3')).toBeInTheDocument()
  })

  it('"Ver ficha e historial" abre el panel con el contacto, el resumen y la cronología', async () => {
    apiDePacientes()
    renderizarEn('/panel/pacientes', sesionDe('recepcion'))

    fireEvent.click(within(await filaDe(/Gómez/)).getByRole('button', { name: 'Ver ficha e historial de Ana Gómez' }))

    const ficha = await screen.findByRole('dialog', { name: 'Ana Gómez' })
    expect(await within(ficha).findByText('ana@example.com')).toBeInTheDocument()
    const resumen = within(ficha).getByRole('list', { name: 'Resumen de asistencia' })
    expect(within(resumen).getByText('Asistidos').parentElement).toHaveTextContent('1')
    expect(within(resumen).getByText('Ausencias').parentElement).toHaveTextContent('1')
    const cronologia = await within(ficha).findByRole('list', { name: 'Cronología de turnos' })
    const turnos = within(cronologia).getAllByRole('listitem')
    expect(turnos).toHaveLength(2)
    expect(turnos[0]).toHaveTextContent('Limpieza Dental y Profilaxis')
    expect(turnos[0]).toHaveTextContent('Confirmado')
    expect(turnos[0]).toHaveTextContent('10:00')
    expect(turnos[1]).toHaveTextContent('Ausente')
  })

  it('recepción tiene "Agendar turno" y "A lista de espera" con el id del paciente, sin el DNI en la URL', async () => {
    apiDePacientes()
    renderizarEn('/panel/pacientes', sesionDe('recepcion'))

    const fila = await filaDe(/Gómez/)
    const agendar = within(fila).getByRole('link', { name: 'Agendar turno para Ana Gómez' })
    const espera = within(fila).getByRole('link', { name: 'A lista de espera — Ana Gómez' })
    expect(agendar).toHaveAttribute('href', '/panel/agenda/nuevo-turno?paciente=42')
    expect(espera).toHaveAttribute('href', '/panel/lista-espera?paciente=42')
    expect(agendar.getAttribute('href')).not.toContain('30111222')
  })

  it('el profesional solo ve la ficha: sin agendar, lista de espera ni edición', async () => {
    apiDePacientes()
    renderizarEn('/panel/pacientes', sesionDe('profesional'))

    const fila = await filaDe(/Gómez/)
    expect(within(fila).getByRole('button', { name: 'Ver ficha e historial de Ana Gómez' })).toBeInTheDocument()
    expect(within(fila).queryByRole('link')).toBeNull()

    fireEvent.click(within(fila).getByRole('button', { name: 'Ver ficha e historial de Ana Gómez' }))
    const ficha = await screen.findByRole('dialog', { name: 'Ana Gómez' })
    expect(await within(ficha).findByText('ana@example.com')).toBeInTheDocument()
    expect(within(ficha).queryByRole('button', { name: 'Editar contacto' })).toBeNull()
  })

  it('recepción edita el contacto con validación y guarda con PUT', async () => {
    let enviado: unknown = null
    apiDePacientes({
      'PUT /api/pacientes/42': (cuerpo) => {
        enviado = cuerpo
        return { status: 200, cuerpo: { ...ANA, telefono: '1166667777' } }
      },
    })
    const usuario = userEvent.setup()
    renderizarEn('/panel/pacientes', sesionDe('recepcion'))

    fireEvent.click(within(await filaDe(/Gómez/)).getByRole('button', { name: 'Ver ficha e historial de Ana Gómez' }))
    const ficha = await screen.findByRole('dialog', { name: 'Ana Gómez' })
    await usuario.click(await within(ficha).findByRole('button', { name: 'Editar contacto' }))

    const email = within(ficha).getByLabelText('Email')
    await usuario.clear(email)
    await usuario.type(email, 'ana@')
    await usuario.click(within(ficha).getByRole('button', { name: 'Guardar contacto' }))
    expect(await within(ficha).findByText('Ingresá un email válido')).toBeInTheDocument()
    expect(enviado).toBeNull()

    await usuario.clear(email)
    await usuario.type(email, 'ana@example.com')
    const telefono = within(ficha).getByLabelText('Teléfono')
    await usuario.clear(telefono)
    await usuario.type(telefono, '1166667777')
    await usuario.click(within(ficha).getByRole('button', { name: 'Guardar contacto' }))

    await waitFor(() =>
      expect(enviado).toEqual({ nombre: 'Ana', apellido: 'Gómez', telefono: '1166667777', email: 'ana@example.com' }),
    )
    expect(await within(ficha).findByText('Contacto actualizado')).toBeInTheDocument()
  })

  it('la sección figura en el menú para los tres roles', async () => {
    for (const rol of ['administrador', 'recepcion', 'profesional'] as const) {
      apiDePacientes()
      const { unmount } = renderizarEn('/panel/pacientes', sesionDe(rol))
      expect(await screen.findByRole('link', { name: 'Pacientes' })).toHaveAttribute('href', '/panel/pacientes')
      unmount()
      sessionStorage.clear()
    }
  })

  it('sin sesión lleva al ingreso', async () => {
    apiDePacientes()
    const { router } = renderizarEn('/panel/pacientes')
    await waitFor(() => expect(router.state.location.pathname).toBe('/ingresar'))
  })

  describe('C-29: renovación visual, indicadores, filtros y alta', () => {
    it('muestra las tarjetas de indicadores con el alcance del rol', async () => {
      apiDePacientes()
      renderizarEn('/panel/pacientes', sesionDe('recepcion'))

      const indicadores = await screen.findByRole('region', { name: 'Indicadores de pacientes' })
      expect(within(indicadores).getByText('Total de pacientes').nextSibling).toHaveTextContent('25')
      expect(within(indicadores).getByText('Con turnos registrados').nextSibling).toHaveTextContent('18')
      expect(within(indicadores).getByText('Con ausencias').nextSibling).toHaveTextContent('4')
    })

    it('los chips filtran en el backend, marcan el seleccionado y vuelven a la primera página', async () => {
      const { consultas } = apiDePacientes()
      renderizarEn('/panel/pacientes', sesionDe('recepcion'))

      const grupo = await screen.findByRole('group', { name: 'Filtrar pacientes' })
      expect(within(grupo).getByRole('button', { name: 'Todos' })).toHaveAttribute('aria-pressed', 'true')
      await userEvent.click(await screen.findByRole('button', { name: 'Página siguiente' }))
      await waitFor(() => expect(consultas.at(-1)?.pagina).toBe(1))

      await userEvent.click(within(grupo).getByRole('button', { name: 'Con ausencias' }))

      await waitFor(() => expect(consultas.at(-1)).toMatchObject({ filtro: 'con_ausencias', pagina: 0 }))
      expect(within(grupo).getByRole('button', { name: 'Con ausencias' })).toHaveAttribute('aria-pressed', 'true')
      expect(within(grupo).getByRole('button', { name: 'Todos' })).toHaveAttribute('aria-pressed', 'false')
      await waitFor(() => expect(screen.queryByText('Luis Pérez')).not.toBeInTheDocument())
    })

    it('cada fila tiene avatar decorativo con iniciales y contacto con íconos', async () => {
      apiDePacientes()
      renderizarEn('/panel/pacientes', sesionDe('recepcion'))

      const fila = await filaDe(/Ana Gómez/)
      const avatar = within(fila).getByText('AG')
      expect(avatar).toHaveAttribute('aria-hidden', 'true')
      const email = within(fila).getByText('ana@example.com')
      expect(email.className).not.toContain('break-all')
      expect(email.className).toContain('truncate')
      expect(email).toHaveAttribute('title', 'ana@example.com')
      expect(within(fila).getByText('Ana Gómez').className).toContain('md:truncate')
      expect(within(fila).getByText('Ana Gómez')).toHaveAttribute('title', 'Ana Gómez')
      expect(within(fila).getByText('1155550000')).toBeInTheDocument()
    })

    it('las acciones son compactas, con color propio, en una sola fila en escritorio, y el administrador ve las cuatro', async () => {
      apiDePacientes()
      renderizarEn('/panel/pacientes', sesionDe('administrador'))

      const fila = await filaDe(/Ana Gómez/)
      const historia = within(fila).getByRole('button', { name: 'Historia clínica de Ana Gómez' })
      expect(historia.className).toContain('bg-indigo-50')
      expect(historia.className).toContain('hover:bg-indigo-600')
      expect(within(fila).getByRole('button', { name: 'Ver ficha e historial de Ana Gómez' }).className).toContain(
        'bg-slate-100',
      )
      expect(within(fila).getByRole('link', { name: 'Agendar turno para Ana Gómez' }).className).toContain('bg-teal-50')
      expect(within(fila).getByRole('link', { name: 'A lista de espera — Ana Gómez' }).className).toContain('bg-amber-50')
      const acciones = historia.parentElement
      expect(acciones?.className).toContain('md:flex-nowrap')
      for (const accion of Array.from(acciones?.querySelectorAll("button, a") ?? [])) {
        expect(accion.className).toContain('whitespace-nowrap')
        expect(accion.className).toContain('text-xs')
      }
      expect(historia).toHaveTextContent('Historia clínica')
      expect(within(fila).getByRole('button', { name: 'Ver ficha e historial de Ana Gómez' })).toHaveTextContent(/^Ficha$/)
      expect(within(fila).getByRole('link', { name: 'Agendar turno para Ana Gómez' })).toHaveTextContent(/^Turno$/)
      expect(within(fila).getByRole('link', { name: 'A lista de espera — Ana Gómez' })).toHaveTextContent(/^Lista de espera$/)
    })

    it('recepción no ve Historia clínica y el profesional no ve "Nuevo paciente"', async () => {
      apiDePacientes()
      renderizarEn('/panel/pacientes', sesionDe('recepcion'))
      const fila = await filaDe(/Ana Gómez/)
      expect(within(fila).queryByRole('button', { name: /Historia clínica/ })).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Nuevo paciente' })).toBeInTheDocument()
    })

    it('el profesional no tiene el alta de pacientes', async () => {
      apiDePacientes()
      renderizarEn('/panel/pacientes', sesionDe('profesional'))
      await filaDe(/Ana Gómez/)
      expect(screen.queryByRole('button', { name: 'Nuevo paciente' })).not.toBeInTheDocument()
    })

    it('"Nuevo paciente" valida, da de alta con POST y refresca la lista', async () => {
      let alta: unknown = null
      const { consultas } = apiDePacientes({
        'POST /api/pacientes': (cuerpo) => {
          alta = cuerpo
          return {
            status: 201,
            cuerpo: { id: 50, dni: '30111444', nombre: 'Lía', apellido: 'Paz', telefono: '1155550199', email: 'lia@example.com', turnos: 0, ausencias: 0 },
          }
        },
      })
      renderizarEn('/panel/pacientes', sesionDe('recepcion'))
      await filaDe(/Ana Gómez/)
      const antes = consultas.length

      await userEvent.click(screen.getByRole('button', { name: 'Nuevo paciente' }))
      const dialogo = await screen.findByRole('dialog', { name: 'Nuevo paciente' })
      await userEvent.type(within(dialogo).getByLabelText('DNI'), '12')
      await userEvent.click(within(dialogo).getByRole('button', { name: 'Dar de alta' }))
      expect(await within(dialogo).findByText('El DNI debe tener 7 u 8 dígitos')).toBeInTheDocument()
      expect(alta).toBeNull()

      await userEvent.clear(within(dialogo).getByLabelText('DNI'))
      await userEvent.type(within(dialogo).getByLabelText('DNI'), '30.111.444')
      await userEvent.type(within(dialogo).getByLabelText('Nombre'), 'Lía')
      await userEvent.type(within(dialogo).getByLabelText('Apellido'), 'Paz')
      await userEvent.type(within(dialogo).getByLabelText('Teléfono'), '1155550199')
      await userEvent.type(within(dialogo).getByLabelText('Email'), 'lia@example.com')
      await userEvent.click(within(dialogo).getByRole('button', { name: 'Dar de alta' }))

      await waitFor(() =>
        expect(alta).toEqual({ dni: '30111444', nombre: 'Lía', apellido: 'Paz', telefono: '1155550199', email: 'lia@example.com' }),
      )
      await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Nuevo paciente' })).not.toBeInTheDocument())
      expect(await screen.findByRole('status')).toHaveTextContent('Paciente Lía Paz dado de alta')
      await waitFor(() => expect(consultas.length).toBeGreaterThan(antes))
    })

    it('un DNI ya registrado muestra el 409 junto al DNI', async () => {
      apiDePacientes({
        'POST /api/pacientes': { status: 409, cuerpo: { detail: 'Ya hay un paciente con ese DNI' } },
      })
      renderizarEn('/panel/pacientes', sesionDe('administrador'))
      await filaDe(/Ana Gómez/)

      await userEvent.click(screen.getByRole('button', { name: 'Nuevo paciente' }))
      const dialogo = await screen.findByRole('dialog', { name: 'Nuevo paciente' })
      await userEvent.type(within(dialogo).getByLabelText('DNI'), '30111222')
      await userEvent.type(within(dialogo).getByLabelText('Nombre'), 'Ana')
      await userEvent.type(within(dialogo).getByLabelText('Apellido'), 'Gómez')
      await userEvent.type(within(dialogo).getByLabelText('Teléfono'), '1155550000')
      await userEvent.type(within(dialogo).getByLabelText('Email'), 'ana2@example.com')
      await userEvent.click(within(dialogo).getByRole('button', { name: 'Dar de alta' }))

      expect(await within(dialogo).findByText('Ya hay un paciente con ese DNI')).toBeInTheDocument()
      expect(within(dialogo).getByLabelText('DNI')).toHaveAttribute('aria-invalid', 'true')
    })
  })
})
