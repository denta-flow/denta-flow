/**
 * Capturas del manual (C-24, design D4). Se generan con `npm run capturas-manual` sobre la SPA real con la API
 * simulada y datos ficticios (Ley 25.326), y se guardan en `public/manual/` como WebP. El texto alternativo
 * describe la pantalla para quien no la ve; los pasos del manual se entienden igual sin la imagen.
 */
export interface Captura {
  src: string
  alt: string
  ancho: number
  alto: number
  /** `movil` se muestra angosta (como en el celular); `escritorio`, a todo el ancho del texto. */
  formato: 'movil' | 'escritorio'
}

const MOVIL = { ancho: 390, alto: 844, formato: 'movil' } as const
const ESCRITORIO = { ancho: 1280, alto: 800, formato: 'escritorio' } as const
const MOVIL_CORTA = { ...MOVIL, alto: 420 } as const
const ESCRITORIO_ALTA = { ...ESCRITORIO, alto: 1000 } as const
const ESCRITORIO_MEDIA = { ...ESCRITORIO, alto: 900 } as const
const ESCRITORIO_BAJA = { ...ESCRITORIO, alto: 560 } as const

export const CAPTURAS = {
  reservaPrestacion: {
    src: '/manual/reserva-prestacion.webp',
    alt: 'Pantalla "Reservá tu turno" en un celular: primer paso, con la lista de prestaciones del consultorio y su duración.',
    ...MOVIL_CORTA,
  },
  reservaDatos: {
    src: '/manual/reserva-datos.webp',
    alt: 'Paso "Tus datos" de la reserva en un celular: campos de nombre, apellido, DNI, teléfono y email, y la casilla del aviso de privacidad.',
    ...MOVIL,
  },
  turnoConfirmar: {
    src: '/manual/turno-confirmar.webp',
    alt: 'Pantalla "Confirmá tu turno" en un celular: resumen del turno con fecha, hora, prestación y profesional, y el botón "Confirmar mi turno".',
    ...MOVIL_CORTA,
  },
  turnoReprogramar: {
    src: '/manual/turno-reprogramar.webp',
    alt: 'Pantalla "Reprogramá tu turno" en un celular: el turno actual arriba y la elección de un nuevo día y horario.',
    ...MOVIL,
  },
  agendaDia: {
    src: '/manual/agenda-dia.webp',
    alt: 'Agenda del panel en vista Día: turnos ficticios con su estado, un sobreturno, la alerta "Sin confirmar: se reenvió el aviso" y los botones de asistencia y WhatsApp.',
    ...ESCRITORIO_ALTA,
  },
  agendaSemana: {
    src: '/manual/agenda-semana.webp',
    alt: 'Agenda del panel en vista Semana: una columna por día con los turnos ficticios y los filtros por profesional, sillón y estado.',
    ...ESCRITORIO,
  },
  cargaTurno: {
    src: '/manual/carga-turno.webp',
    alt: 'Formulario "Nuevo turno": búsqueda del paciente por DNI, elección de prestación, profesional, sillón, fecha y hora, y los botones "Cargar turno" y "Cargar sobreturno".',
    ...ESCRITORIO_MEDIA,
  },
  whatsapp: {
    src: '/manual/whatsapp-dialogo.webp',
    alt: 'Ventana de WhatsApp de un turno: vista previa del mensaje de recordatorio prellenado y el botón "Abrir WhatsApp".',
    ...ESCRITORIO,
  },
  listaEspera: {
    src: '/manual/lista-espera.webp',
    alt: 'Pantalla "Lista de espera": formulario para agregar un paciente y la lista con los estados Activa, Ofrecida, Atendida y Vencida.',
    ...ESCRITORIO,
  },
  ausentismo: {
    src: '/manual/ausentismo.webp',
    alt: 'Panel de ausentismo: filtros de período y profesional, la tasa general con los turnos evaluados y las tasas por franja horaria y por día de la semana, con barras y porcentajes.',
    ...ESCRITORIO,
  },
  miAgenda: {
    src: '/manual/mi-agenda.webp',
    alt: 'Vista "Mi agenda" de un profesional en un celular: solo sus turnos del día con los botones de asistencia.',
    ...MOVIL,
  },
  recursos: {
    src: '/manual/recursos-prestaciones.webp',
    alt: 'Sección Recursos, pestaña Prestaciones: tabla con el nombre, la duración en minutos y el estado de cada prestación, y el botón "Nueva prestación".',
    ...ESCRITORIO_BAJA,
  },
  usuarios: {
    src: '/manual/usuarios.webp',
    alt: 'Pantalla "Usuarios": tabla de usuarios ficticios con su email, rol y estado, y las acciones Cambiar rol, Desactivar y Blanquear contraseña.',
    ...ESCRITORIO_BAJA,
  },
  historial: {
    src: '/manual/historial-turno.webp',
    alt: 'Ventana "Historial de cambios" de un turno: creación, reprogramación, confirmación y registro de asistencia, cada uno con la fecha y hora, quién lo hizo y el valor anterior y nuevo.',
    ...ESCRITORIO,
  },
  horariosBloqueos: {
    src: '/manual/horarios-bloqueos.webp',
    alt: 'Pantalla "Horarios y bloqueos": el selector de profesional, el resumen de la semana con las horas de atención, el horario con las franjas de cada día y el formulario para registrar un bloqueo con su ámbito, fechas y motivo.',
    ...ESCRITORIO,
    alto: 1100,
  },
  configuracion: {
    src: '/manual/configuracion.webp',
    alt: 'Pantalla "Configuración clínica": tarjetas de los parámetros del consultorio, como la anticipación mínima en horas, con su explicación, la marca Provisorio y el botón Guardar.',
    ...ESCRITORIO,
  },
} as const satisfies Record<string, Captura>
