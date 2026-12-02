/**
 * Capturas del manual (C-24, tareas 4.1 y 4.2). Recorre la SPA real con la API simulada por `page.route` y datos
 * 100 % ficticios (Ley 25.326): no necesita backend ni base, y ninguna captura puede contener datos reales.
 * Guarda los WebP en `public/manual/`.
 *
 * Uso: con la SPA levantada (`npm run dev`), `npm run capturas-manual` (URL por MANUAL_BASE_URL; por defecto
 * http://localhost:5173). Usa el Chrome instalado, como los E2E locales.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const BASE = process.env.MANUAL_BASE_URL ?? 'http://localhost:5173'
const SALIDA = resolve(RAIZ, 'public/manual')
// Martes 1/12/2026 a las 11:15 en el consultorio: hay turnos pasados (asistencia habilitada) y futuros.
const AHORA = new Date('2026-12-01T11:15:00-03:00')
const MOVIL = { width: 390, height: 844 }
const ESCRITORIO = { width: 1280, height: 800 }
const MOVIL_CORTA = { width: 390, height: 420 }
const ESCRITORIO_ALTA = { width: 1280, height: 1000 }
const ESCRITORIO_MEDIA = { width: 1280, height: 900 }
const ESCRITORIO_BAJA = { width: 1280, height: 560 }

// --- Datos ficticios -------------------------------------------------------------------------------------------
const VALERIA = { id: 10, nombre: 'Valeria', apellido: 'Blanco' }
const MARTIN = { id: 11, nombre: 'Martín', apellido: 'Silva' }
const SILLON_1 = { id: 1, nombre: 'Sillón 1' }
const SILLON_2 = { id: 2, nombre: 'Sillón 2' }
const PRESTACIONES = [
  { id: 1, nombre: 'Consulta', duracionMinutos: 30, activa: true },
  { id: 2, nombre: 'Limpieza dental', duracionMinutos: 40, activa: true },
  { id: 3, nombre: 'Extracción', duracionMinutos: 60, activa: true },
  { id: 4, nombre: 'Blanqueamiento', duracionMinutos: 90, activa: false },
]
const PROFESIONALES = [
  { ...VALERIA, matricula: 'MP-0001', email: 'valeria.blanco@example.com', activo: true, prestacionIds: [1, 2, 4] },
  { ...MARTIN, matricula: 'MP-0002', email: 'martin.silva@example.com', activo: true, prestacionIds: [1, 3] },
]
const SILLONES = [
  { ...SILLON_1, activo: true },
  { ...SILLON_2, activo: true },
]
const usuario = (id, email, rol, profesional = null) => ({
  id,
  email,
  rol,
  profesionalId: profesional?.id ?? null,
  profesionalNombre: profesional === null ? null : `${profesional.nombre} ${profesional.apellido}`,
  activo: true,
})
const ADMIN = usuario(1, 'administrador@example.com', 'administrador')
const RECEPCION = usuario(2, 'recepcion@example.com', 'recepcion')
const PROFESIONAL = usuario(3, 'valeria.blanco@example.com', 'profesional', VALERIA)
const USUARIOS = [ADMIN, RECEPCION, PROFESIONAL, { ...usuario(4, 'martin.silva@example.com', 'profesional', MARTIN), activo: false }]

// --- Configuración clínica (C-26) ----------------------------------------------------------------------------------
const HORARIOS_VALERIA = ['LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES'].flatMap((dia, i) => [
  { id: i * 2 + 1, profesionalId: 10, dia, inicio: '09:00', fin: '13:00' },
  { id: i * 2 + 2, profesionalId: 10, dia, inicio: '14:00', fin: '18:00' },
])
const BLOQUEOS = [
  {
    id: 40,
    ambito: 'CONSULTORIO',
    profesionalId: null,
    sillonId: null,
    inicio: '2026-12-24T08:00:00-03:00',
    fin: '2026-12-24T20:00:00-03:00',
    motivo: 'FERIADO',
    detalle: 'Nochebuena',
    modificadoPor: 1,
    modificadoEn: '2026-12-01T12:00:00Z',
  },
]
const parametro = (clave, descripcion, extra) => ({
  clave,
  descripcion,
  unidad: null,
  minimo: null,
  maximo: null,
  longitudMaxima: null,
  provisorio: false,
  actualizadoEn: null,
  actualizadoPor: null,
  ...extra,
})
const PARAMETROS = [
  parametro('anticipacion-minima-horas', 'Anticipación mínima, en horas, para reservar, reprogramar o cancelar un turno', {
    tipo: 'entero', unidad: 'horas', minimo: 0, maximo: 168, valor: '24', provisorio: true,
  }),
  parametro('recordatorio-horas-antes', 'Horas antes del turno en que sale el recordatorio por email', {
    tipo: 'entero', unidad: 'horas', minimo: 1, maximo: 72, valor: '24',
  }),
  parametro('contacto-consultorio', 'Contacto del consultorio que ve el paciente cuando no puede reservar online', {
    tipo: 'texto', longitudMaxima: 300, valor: 'Teléfono 011 15 5555-0000 o consultorio@example.com',
  }),
  parametro('reintento-confirmacion-horas', 'Horas desde el recordatorio hasta el segundo aviso', {
    tipo: 'entero', unidad: 'horas', minimo: 1, maximo: 48, valor: '6',
  }),
]

const enUtc = (fecha, hora) => new Date(`${fecha}T${hora}:00-03:00`).toISOString()
// Los endpoints públicos devuelven la hora con el offset del consultorio, como el backend (OffsetDateTime).
const enArgentina = (fecha, hora) => `${fecha}T${hora}:00-03:00`
const sumarMinutos = (fecha, hora, minutos) => {
  const fin = new Date(new Date(enUtc(fecha, hora)).getTime() + minutos * 60_000 - 3 * 3_600_000)
  return `${fin.toISOString().slice(0, 19)}-03:00`
}
const turno = (id, hora, minutos, datos) => {
  const inicio = new Date(`2026-12-01T${hora}:00-03:00`)
  return {
    id,
    inicio: inicio.toISOString(),
    fin: new Date(inicio.getTime() + minutos * 60_000).toISOString(),
    estado: 'confirmado',
    origen: 'online',
    esSobreturno: false,
    sinConfirmar: false,
    prestacion: { id: 1, nombre: 'Consulta' },
    profesional: VALERIA,
    sillon: SILLON_1,
    ...datos,
  }
}
const TURNOS_DEL_DIA = [
  turno(1, '09:00', 30, { estado: 'asistio', paciente: { nombre: 'Ana', apellido: 'Gómez' } }),
  turno(2, '09:30', 40, {
    estado: 'ausente_con_aviso',
    prestacion: { id: 2, nombre: 'Limpieza dental' },
    paciente: { nombre: 'Lucas', apellido: 'Fernández' },
  }),
  turno(3, '10:00', 60, {
    profesional: MARTIN,
    sillon: SILLON_2,
    prestacion: { id: 3, nombre: 'Extracción' },
    paciente: { nombre: 'Sofía', apellido: 'Martínez' },
  }),
  turno(4, '10:30', 30, {
    estado: 'pendiente',
    esSobreturno: true,
    origen: 'recepcion',
    paciente: { nombre: 'Tomás', apellido: 'Acosta' },
  }),
  turno(5, '11:00', 40, {
    estado: 'pendiente',
    sinConfirmar: true,
    prestacion: { id: 2, nombre: 'Limpieza dental' },
    paciente: { nombre: 'Juan', apellido: 'Pérez' },
  }),
  turno(6, '15:00', 30, {
    profesional: MARTIN,
    sillon: SILLON_2,
    paciente: { nombre: 'María', apellido: 'Rodríguez' },
  }),
]
const TURNOS_DE_LA_SEMANA = [
  ...TURNOS_DEL_DIA,
  ...[
    ['2026-11-30', '09:00', 'Carla', 'Benítez', VALERIA],
    ['2026-11-30', '16:00', 'Pablo', 'Herrera', MARTIN],
    ['2026-12-02', '10:00', 'Lucía', 'Romero', VALERIA],
    ['2026-12-03', '11:30', 'Diego', 'Suárez', MARTIN],
    ['2026-12-04', '09:30', 'Paula', 'Castro', VALERIA],
  ].map(([fecha, hora, nombre, apellido, profesional], i) => ({
    ...turno(20 + i, '09:00', 30, { profesional, paciente: { nombre, apellido } }),
    inicio: enUtc(fecha, hora),
    fin: new Date(new Date(enUtc(fecha, hora)).getTime() + 30 * 60_000).toISOString(),
  })),
]
const resumen = (totalEvaluados, asistidos, ausentesSinAviso, ausentesConAviso) => ({
  totalEvaluados,
  asistidos,
  ausentesSinAviso,
  ausentesConAviso,
  totalAusentes: ausentesSinAviso + ausentesConAviso,
  tasaAusentismo: Math.round(((ausentesSinAviso + ausentesConAviso) / totalEvaluados) * 1000) / 10,
})
const REPORTE = {
  desde: '2026-11-01',
  hasta: '2026-11-30',
  profesionalId: null,
  minimoAusencias: 2,
  general: resumen(80, 66, 9, 5),
  porProfesional: [
    { profesionalId: 10, nombre: 'Valeria', apellido: 'Blanco', ...resumen(44, 38, 4, 2) },
    { profesionalId: 11, nombre: 'Martín', apellido: 'Silva', ...resumen(36, 28, 5, 3) },
  ],
  porFranja: [
    { codigo: 'manana', etiqueta: 'Mañana (antes de las 12:00)', ...resumen(42, 37, 3, 2) },
    { codigo: 'tarde', etiqueta: 'Tarde (12:00 a 17:59)', ...resumen(30, 23, 4, 3) },
    { codigo: 'noche', etiqueta: 'Noche (desde las 18:00)', ...resumen(8, 6, 2, 0) },
  ],
  porDiaSemana: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'].map((etiqueta, i) => ({
    dia: i + 1,
    etiqueta,
    ...resumen(16, 16 - [2, 4, 1, 3, 4][i], [1, 3, 1, 2, 2][i], [1, 1, 0, 1, 2][i]),
  })),
  pacientesReiterados: [{ pacienteId: 7, nombre: 'Lucas', apellido: 'Fernández', ...resumen(4, 1, 2, 1) }],
}
const LISTA_ESPERA = [
  ['activa', 'Carla Benítez', '20.000.004', 2, 'Limpieza dental', VALERIA],
  ['ofrecida', 'Pablo Herrera', '30.000.005', 1, 'Consulta', null],
  ['atendida', 'Lucía Romero', '20.000.006', 3, 'Extracción', MARTIN],
  ['vencida', 'Diego Suárez', '30.000.007', 1, 'Consulta', null],
].map(([estado, pacienteNombre, dni, prestacionId, prestacionNombre, profesional], i) => ({
  id: i + 1,
  pacienteId: 30 + i,
  pacienteNombre,
  pacienteDni: dni.replaceAll('.', ''),
  prestacionId,
  prestacionNombre,
  profesionalId: profesional?.id ?? null,
  profesionalNombre: profesional === null ? null : `${profesional.nombre} ${profesional.apellido}`,
  fechaDesde: '2026-12-01',
  fechaHasta: '2026-12-15',
  horaDesde: i % 2 === 0 ? '09:00' : null,
  horaHasta: i % 2 === 0 ? '13:00' : null,
  estado,
  inicioOfrecido: estado === 'ofrecida' ? enUtc('2026-12-02', '10:00') : null,
  ofrecidaHasta: estado === 'ofrecida' ? enUtc('2026-12-01', '20:00') : null,
  creadoEn: enUtc('2026-11-27', '10:00'),
}))
const HISTORIAL = [
  {
    id: 1,
    ocurridoEn: enUtc('2026-11-26', '18:42'),
    actorTipo: 'paciente',
    actorEmail: null,
    accion: 'creacion',
    valorAnterior: {},
    valorNuevo: { estado: 'pendiente' },
  },
  {
    id: 2,
    ocurridoEn: enUtc('2026-11-28', '09:10'),
    actorTipo: 'paciente',
    actorEmail: null,
    accion: 'reprogramacion',
    valorAnterior: { inicio: enUtc('2026-11-30', '10:00') },
    valorNuevo: { inicio: enUtc('2026-12-01', '09:00') },
  },
  {
    id: 3,
    ocurridoEn: enUtc('2026-11-30', '09:05'),
    actorTipo: 'paciente',
    actorEmail: null,
    accion: 'confirmacion',
    valorAnterior: { estado: 'pendiente' },
    valorNuevo: { estado: 'confirmado' },
  },
  {
    id: 4,
    ocurridoEn: enUtc('2026-12-01', '09:02'),
    actorTipo: 'usuario',
    actorEmail: 'recepcion@example.com',
    accion: 'cambio_estado',
    valorAnterior: { estado: 'confirmado' },
    valorNuevo: { estado: 'asistio' },
  },
]
const huecosDe = (fecha) =>
  ['09:00', '09:40', '10:20', '11:00', '14:00', '14:40', '15:20', '16:00'].map((hora) => ({
    inicio: enArgentina(fecha, hora),
    fin: sumarMinutos(fecha, hora, 40),
    profesionalId: null,
  }))
const TURNO_PUBLICO = {
  situacion: 'VIGENTE',
  inicio: enArgentina('2026-12-02', '10:20'),
  fin: enArgentina('2026-12-02', '11:00'),
  prestacion: 'Limpieza dental',
  profesional: 'Valeria Blanco',
  estado: 'pendiente',
  puedeModificar: true,
}

/** Respuestas de la API simulada según método y ruta; lo no previsto responde 404 y se informa. */
function responder(metodo, url, sesion) {
  const ruta = url.pathname
  const tabla = {
    'GET /api/auth/yo': sesion,
    'GET /api/publico/prestaciones': PRESTACIONES.filter((p) => p.activa).map(({ id, nombre, duracionMinutos }) => ({
      id,
      nombre,
      duracionMinutos,
    })),
    'GET /api/publico/profesionales': [VALERIA, MARTIN],
    'GET /api/publico/huecos': huecosDe(url.searchParams.get('fecha') ?? '2026-12-02'),
    'GET /api/publico/aviso-privacidad': {
      texto:
        'El consultorio usa tu DNI, nombre, teléfono y email solo para gestionar tus turnos y avisarte sobre ellos (Ley 25.326). Podés pedir el acceso, la rectificación o la supresión de tus datos.',
      leyenda: 'Leí y acepto el aviso de privacidad',
    },
    'GET /api/publico/contacto': { contacto: 'Teléfono 011 15 5555-0000 o consultorio@example.com' },
    'GET /api/publico/turnos/tok-demo': TURNO_PUBLICO,
    'GET /api/publico/turnos/tok-demo/huecos': huecosDe(url.searchParams.get('fecha') ?? '2026-12-03'),
    'GET /api/agenda/turnos':
      sesion?.rol === 'profesional'
        ? TURNOS_DEL_DIA.filter((t) => t.profesional.id === VALERIA.id)
        : url.searchParams.get('desde')?.startsWith('2026-11-30') ||
            (url.searchParams.get('hasta') ?? '') > '2026-12-03'
          ? TURNOS_DE_LA_SEMANA
          : TURNOS_DEL_DIA,
    'GET /api/turnos/5/whatsapp': {
      mensaje:
        'Hola Juan, te recordamos tu turno de Limpieza dental con Valeria Blanco el martes 1/12 a las 11:00. Para confirmarlo, entrá en el enlace del email. ¡Te esperamos!',
      enlace: 'https://wa.me/5491155550001?text=Hola%20Juan',
    },
    'GET /api/turnos/1/historial': HISTORIAL,
    'GET /api/profesionales': PROFESIONALES,
    'GET /api/sillones': SILLONES,
    'GET /api/prestaciones': PRESTACIONES,
    'GET /api/usuarios': USUARIOS,
    'GET /api/roles': [
      { codigo: 'administrador', nombre: 'Administrador' },
      { codigo: 'recepcion', nombre: 'Recepción' },
      { codigo: 'profesional', nombre: 'Profesional' },
    ],
    'GET /api/usuarios/profesionales-disponibles': [],
    'GET /api/lista-espera': LISTA_ESPERA,
    'GET /api/profesionales/10/horarios': HORARIOS_VALERIA,
    'GET /api/bloqueos': BLOQUEOS,
    'GET /api/parametros': PARAMETROS,
    'GET /api/publico/reglas-reserva': { anticipacionMinimaHoras: 24, diasMaximosConsulta: 14 },
    'GET /api/reportes/ausentismo': REPORTE,
    'POST /api/pacientes/busqueda': {
      id: 7,
      dni: '20000001',
      nombre: 'Juan',
      apellido: 'Pérez',
      telefono: '1155550001',
      email: 'juan.perez@example.com',
    },
  }
  return tabla[`${metodo} ${ruta}`]
}

async function nuevaPagina(navegador, viewport, sesion = null) {
  const contexto = await navegador.newContext({ viewport, locale: 'es-AR', timezoneId: 'America/Argentina/Buenos_Aires' })
  await contexto.clock.setFixedTime(AHORA)
  if (sesion !== null) {
    const guardada = { token: 'token-demo', venceEn: '2026-12-31T23:59:00Z', usuario: sesion }
    await contexto.addInitScript((valor) => sessionStorage.setItem('dentaflow.sesion', valor), JSON.stringify(guardada))
  }
  await contexto.route('**/api/**', async (ruta) => {
    const pedido = ruta.request()
    const cuerpo = responder(pedido.method(), new URL(pedido.url()), sesion)
    if (cuerpo === undefined) {
      console.warn(`  sin simular: ${pedido.method()} ${pedido.url()}`)
      await ruta.fulfill({ status: 404, json: { detail: 'Sin simular' } })
      return
    }
    await ruta.fulfill({ status: 200, json: cuerpo })
  })
  return contexto.newPage()
}

/** Convierte la captura PNG a WebP con el codificador del propio Chrome (sin dependencias extra). */
async function guardarWebp(navegador, png, nombre) {
  const pagina = await navegador.newPage()
  const datos = await pagina.evaluate(async (base64) => {
    const imagen = new Image()
    imagen.src = `data:image/png;base64,${base64}`
    await imagen.decode()
    const lienzo = document.createElement('canvas')
    lienzo.width = imagen.naturalWidth
    lienzo.height = imagen.naturalHeight
    lienzo.getContext('2d').drawImage(imagen, 0, 0)
    return lienzo.toDataURL('image/webp', 0.82)
  }, png.toString('base64'))
  await pagina.close()
  if (!datos.startsWith('data:image/webp')) {
    throw new Error(`El navegador no codificó WebP para ${nombre}`)
  }
  const archivo = resolve(SALIDA, `${nombre}.webp`)
  await writeFile(archivo, Buffer.from(datos.split(',')[1], 'base64'))
  console.log(`  ✓ public/manual/${nombre}.webp`)
}

async function capturar(navegador, nombre, viewport, sesion, recorrido) {
  const pagina = await nuevaPagina(navegador, viewport, sesion)
  await recorrido(pagina)
  await pagina.waitForTimeout(250)
  await guardarWebp(navegador, await pagina.screenshot(), nombre)
  await pagina.context().close()
}

const titulo = (pagina, nombre) => pagina.getByRole('heading', { name: nombre }).first().waitFor()
const boton = (pagina, nombre) => pagina.getByRole('button', { name: nombre, exact: true }).first()

async function hastaLosDatos(pagina) {
  await pagina.goto(`${BASE}/reservar`)
  await boton(pagina, /Limpieza dental/).click()
  await boton(pagina, /Cualquier profesional/).click()
  await pagina.getByRole('group', { name: 'Días' }).getByRole('button').nth(1).click()
  await pagina.getByRole('group', { name: 'Horarios' }).getByRole('button', { name: '10:20' }).click()
  await titulo(pagina, 'Tus datos')
}

const RECORRIDOS = [
  ['reserva-prestacion', MOVIL_CORTA, null, async (p) => {
    await p.goto(`${BASE}/reservar`)
    await boton(p, /Limpieza dental/).waitFor()
  }],
  ['reserva-datos', MOVIL, null, async (p) => {
    await hastaLosDatos(p)
    await p.getByLabel('Nombre').fill('Juan')
    await p.getByLabel('Apellido').fill('Pérez')
    await p.getByLabel('DNI').fill('20000001')
    await p.getByLabel('Teléfono').fill('011 15 5555-0001')
    await p.getByLabel('Email').fill('juan.perez@example.com')
    await p.getByLabel('Leí y acepto el aviso de privacidad').check()
    await p.getByLabel('Nombre').scrollIntoViewIfNeeded()
    await p.evaluate(() => window.scrollBy(0, -80))
  }],
  ['turno-confirmar', MOVIL_CORTA, null, async (p) => {
    await p.goto(`${BASE}/turno/tok-demo/confirmar`)
    await boton(p, 'Confirmar mi turno').waitFor()
  }],
  ['turno-reprogramar', MOVIL, null, async (p) => {
    await p.goto(`${BASE}/turno/tok-demo/reprogramar`)
    await titulo(p, 'Reprogramá tu turno')
    await p.getByRole('group', { name: 'Días' }).getByRole('button').nth(1).click()
    await p.getByRole('group', { name: 'Horarios' }).getByRole('button').first().waitFor()
  }],
  ['agenda-dia', ESCRITORIO_ALTA, RECEPCION, async (p) => {
    await p.goto(`${BASE}/panel/agenda?vista=dia&fecha=2026-12-01`)
    await p.getByText('Sin confirmar: se reenvió el aviso').waitFor()
  }],
  ['agenda-semana', ESCRITORIO, RECEPCION, async (p) => {
    await p.goto(`${BASE}/panel/agenda?vista=semana&fecha=2026-12-01`)
    await p.getByText('Paula Castro').first().waitFor()
  }],
  ['carga-turno', ESCRITORIO_MEDIA, RECEPCION, async (p) => {
    await p.goto(`${BASE}/panel/agenda/nuevo-turno`)
    await p.getByLabel('DNI').fill('20000001')
    await boton(p, 'Buscar paciente').click()
    await p.getByLabel('Teléfono').waitFor()
    await p.getByLabel('Prestación').selectOption({ label: 'Limpieza dental (40 min)' }).catch(() =>
      p.getByLabel('Prestación').selectOption({ index: 2 }),
    )
    await p.getByLabel('Profesional').selectOption({ index: 1 })
    await p.getByLabel('Sillón').selectOption({ index: 1 })
    await p.getByLabel('Fecha').fill('2026-12-02')
    await p.getByLabel('Hora').fill('10:20')
    await p.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      window.scrollTo(0, 100)
    })
  }],
  ['whatsapp-dialogo', ESCRITORIO, RECEPCION, async (p) => {
    await p.goto(`${BASE}/panel/agenda?vista=dia&fecha=2026-12-01`)
    const tarjeta = p.getByRole('listitem').filter({ hasText: 'Juan Pérez' })
    await tarjeta.getByRole('button', { name: 'WhatsApp' }).click()
    await p.getByRole('link', { name: /Abrir WhatsApp/ }).waitFor()
  }],
  ['lista-espera', ESCRITORIO, RECEPCION, async (p) => {
    await p.goto(`${BASE}/panel/lista-espera`)
    await p.getByText('Carla Benítez').waitFor()
  }],
  ['ausentismo', ESCRITORIO, ADMIN, async (p) => {
    await p.goto(`${BASE}/panel/ausentismo`)
    await titulo(p, 'Por profesional')
  }],
  ['mi-agenda', MOVIL, PROFESIONAL, async (p) => {
    await p.goto(`${BASE}/panel/agenda?vista=dia&fecha=2026-12-01`)
    await p.getByText('Juan Pérez').waitFor()
    await p.getByText('Ana Gómez').scrollIntoViewIfNeeded()
  }],
  ['recursos-prestaciones', ESCRITORIO_BAJA, ADMIN, async (p) => {
    await p.goto(`${BASE}/panel/recursos/prestaciones`)
    await p.getByText('Limpieza dental').first().waitFor()
  }],
  ['usuarios', ESCRITORIO_BAJA, ADMIN, async (p) => {
    await p.goto(`${BASE}/panel/usuarios`)
    await p.getByText('recepcion@example.com').first().waitFor()
  }],
  ['historial-turno', ESCRITORIO, ADMIN, async (p) => {
    await p.goto(`${BASE}/panel/agenda?vista=dia&fecha=2026-12-01`)
    const tarjeta = p.getByRole('listitem').filter({ hasText: 'Ana Gómez' })
    await tarjeta.getByRole('button', { name: 'Ver historial' }).click()
    await p.getByText('recepcion@example.com').first().waitFor()
  }],
  ['horarios-bloqueos', { width: 1280, height: 1100 }, ADMIN, async (p) => {
    await p.goto(`${BASE}/panel/horarios`)
    await p.getByText('09:00').first().waitFor()
    // El botón flotante del asistente taparía "Agregar franja" en la foto.
    await p.addStyleTag({ content: '[data-asistente] { display: none !important; }' })
  }],
  ['configuracion', ESCRITORIO, ADMIN, async (p) => {
    await p.goto(`${BASE}/panel/configuracion`)
    await titulo(p, 'Anticipación mínima')
  }],
]

const soloEstas = process.argv.slice(2)
await mkdir(SALIDA, { recursive: true })
const navegador = await chromium.launch({ channel: process.env.CI === undefined ? 'chrome' : undefined })
let fallas = 0
for (const [nombre, viewport, sesion, recorrido] of RECORRIDOS) {
  if (soloEstas.length > 0 && !soloEstas.includes(nombre)) continue
  console.log(nombre)
  try {
    await capturar(navegador, nombre, viewport, sesion, recorrido)
  } catch (error) {
    fallas++
    console.error(`  ✗ ${nombre}: ${error.message.split('\n')[0]}`)
  }
}
await navegador.close()
process.exitCode = fallas === 0 ? 0 : 1
