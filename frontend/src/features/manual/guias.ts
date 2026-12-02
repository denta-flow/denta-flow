import { CAPTURAS, type Captura } from './capturas'

/**
 * Contenido de la guía interactiva por rol (C-26, design D6; spec manual-publico). Cada paso tiene la captura real de
 * la pantalla (C-24, regeneradas con `npm run capturas-manual`) o una maqueta esquemática cuando la pantalla no tiene
 * captura, y sus puntos de atención. Todos los nombres, DNI, teléfonos y emails son ficticios (Ley 25.326).
 */

export type RolDeGuia = 'paciente' | 'recepcion' | 'profesional' | 'administrador'

export const ROLES_DE_GUIA: RolDeGuia[] = ['paciente', 'recepcion', 'profesional', 'administrador']

/** Punto de atención sobre la captura: posición en porcentaje del ancho y del alto. */
export interface PuntoDeAtencion {
  x: number
  y: number
  texto: string
}

export interface PasoDeGuia {
  titulo: string
  /** Para qué sirve la pantalla. */
  explicacion: string
  /** Qué hacer en este paso, en orden. */
  acciones: string[]
  captura?: Captura
  /** Sin captura: maqueta con el nombre de la pantalla; cada punto se dibuja como un bloque, en orden. */
  maqueta?: string
  puntos: PuntoDeAtencion[]
  nota?: string
}

export interface GuiaDeRol {
  nombre: string
  descripcion: string
  /** Pantalla real para practicar al terminar el recorrido. */
  destino: { ruta: string; texto: string }
  pasos: PasoDeGuia[]
}

export const GUIAS: Record<RolDeGuia, GuiaDeRol> = {
  paciente: {
    nombre: 'Paciente',
    descripcion: 'Reservar, confirmar, cancelar o reprogramar tu turno, sin crear una cuenta.',
    destino: { ruta: '/reservar', texto: 'la reserva online' },
    pasos: [
      {
        titulo: 'Reservá tu turno: elegí la prestación',
        explicacion: 'Desde la portada tocá "Reservar un turno". El primer paso muestra las prestaciones del consultorio con cuánto dura cada una.',
        acciones: ['Tocá la prestación que necesitás, por ejemplo "Limpieza Dental y Profilaxis".'],
        captura: CAPTURAS.reservaPrestacion,
        puntos: [
          { x: 40, y: 24, texto: 'La barra de progreso te muestra en qué paso de la reserva estás.' },
          { x: 50, y: 80, texto: 'Cada prestación indica su duración. Tocala para seguir.' },
        ],
      },
      {
        titulo: 'Elegí profesional, día y horario',
        explicacion: 'Solo aparecen los horarios que están libres de verdad, según el horario de atención y los bloqueos del consultorio.',
        acciones: [
          'Elegí un profesional o "Cualquier profesional" para ver más horarios.',
          'Tocá el día y después el horario que te queda cómodo.',
        ],
        maqueta: 'Reservá tu turno · Profesional y horario',
        puntos: [
          { x: 0, y: 0, texto: 'Profesional, o "Cualquier profesional" para ver todos los horarios.' },
          { x: 0, y: 0, texto: 'Días con horarios disponibles en las próximas dos semanas.' },
          { x: 0, y: 0, texto: 'Horarios libres del día elegido, agrupados por mañana y tarde.' },
        ],
      },
      {
        titulo: 'Completá tus datos y aceptá el aviso de privacidad',
        explicacion:
          'Reservás solo con tus datos de contacto, por ejemplo Juan Pérez, DNI 20.000.001, 011 15 5555-0001, juan.perez@example.com. El turno queda pendiente hasta que lo confirmes.',
        acciones: [
          'Completá nombre, apellido, DNI, teléfono y email.',
          'Leé el aviso y marcá "Leí y acepto el aviso de privacidad".',
          'Tocá "Reservar turno": te llega un email con los datos y los enlaces del turno.',
        ],
        captura: CAPTURAS.reservaDatos,
        puntos: [
          { x: 60, y: 55, texto: 'Si un dato tiene un error, el formulario te explica cómo corregirlo.' },
          { x: 10, y: 93, texto: 'Tus datos se usan solo para gestionar tus turnos (Ley 25.326).' },
        ],
      },
      {
        titulo: 'Confirmá tu turno desde el email',
        explicacion: 'Unas horas antes del turno te llega un recordatorio. Con un solo toque el consultorio sabe que vas.',
        acciones: ['Abrí el enlace de confirmación del email.', 'Revisá el resumen y tocá "Confirmar mi turno".'],
        captura: CAPTURAS.turnoConfirmar,
        puntos: [
          { x: 50, y: 52, texto: 'Resumen del turno: fecha, hora, prestación y profesional.' },
          { x: 50, y: 73, texto: 'Un toque y el turno queda confirmado.' },
        ],
        nota: 'Si no confirmás, te reenviamos el aviso una sola vez y recepción puede escribirte por WhatsApp.',
      },
      {
        titulo: 'Cancelá o reprogramá tu turno',
        explicacion: 'Desde los enlaces del email podés cancelar o elegir otro día, mientras falte más que la anticipación mínima del consultorio (por defecto, 24 horas).',
        acciones: [
          'Abrí el enlace de cancelar o de reprogramar del email.',
          'Para reprogramar, elegí un nuevo día y horario y tocá "Confirmar nuevo horario".',
        ],
        captura: CAPTURAS.turnoReprogramar,
        puntos: [
          { x: 70, y: 25, texto: 'Tu turno actual, para que sepas qué estás cambiando.' },
          { x: 50, y: 50, texto: 'Elegí el día y el nuevo horario libre.' },
        ],
        nota: 'Pasado el plazo, la pantalla te avisa y tenés que comunicarte con el consultorio.',
      },
    ],
  },
  recepcion: {
    nombre: 'Área de Recepción',
    descripcion: 'Agenda del día, carga de turnos y sobreturnos, asistencia, WhatsApp y lista de espera.',
    destino: { ruta: '/panel/agenda', texto: 'la agenda del consultorio' },
    pasos: [
      {
        titulo: 'Consultá la agenda del día',
        explicacion: 'La agenda muestra cada turno con su hora, paciente, prestación, profesional, sillón y estado.',
        acciones: ['Abrí "Agenda" en el menú.', 'Movete con "Día anterior", "Hoy" y "Día siguiente".'],
        captura: CAPTURAS.agendaDia,
        puntos: [
          { x: 93, y: 13, texto: '"Nuevo turno" abre la carga manual de turnos y sobreturnos.' },
          { x: 30, y: 29, texto: 'Filtros por profesional, sillón y estado.' },
          { x: 56, y: 52, texto: 'Cada tarjeta lleva un color y una etiqueta según el estado del turno.' },
        ],
        nota: 'Un turno marcado "Sin confirmar: se reenvió el aviso" conviene contactarlo por WhatsApp o por teléfono.',
      },
      {
        titulo: 'Mirá la semana completa de la agenda',
        explicacion: 'La vista Semana muestra una columna por día para planificar y encontrar huecos.',
        acciones: ['Tocá "Semana".', 'Usá "Semana anterior" y "Semana siguiente" y los mismos filtros.'],
        captura: CAPTURAS.agendaSemana,
        puntos: [
          { x: 30, y: 19, texto: 'Cambiá entre la vista Día y la vista Semana.' },
          { x: 55, y: 70, texto: 'Una columna por día con los turnos en orden.' },
        ],
      },
      {
        titulo: 'Cargá un turno o un sobreturno',
        explicacion:
          'El sistema no deja superponer turnos del mismo profesional ni del mismo sillón, ni cargar fuera del horario o dentro de un bloqueo. Si el horario no está libre, te ofrece horarios cercanos.',
        acciones: [
          'Buscá al paciente por DNI (por ejemplo, DNI 20.000.001); si es nuevo, cargá sus datos.',
          'Elegí prestación, profesional, sillón, fecha y hora.',
          'Tocá "Cargar turno". Solo si el profesional lo autorizó, usá "Cargar sobreturno".',
        ],
        captura: CAPTURAS.cargaTurno,
        puntos: [
          { x: 82, y: 26, texto: 'Búsqueda del paciente por DNI.' },
          { x: 55, y: 67, texto: 'Prestación, profesional, sillón, fecha y hora del consultorio.' },
          { x: 80, y: 87, texto: '"Cargar turno" o "Cargar sobreturno", que queda marcado y auditado.' },
        ],
      },
      {
        titulo: 'Registrá la asistencia',
        explicacion: 'Cada marca guarda quién la hizo y cuándo, y alimenta el panel de ausentismo.',
        acciones: [
          'Desde el inicio del turno, tocá "Asistió" o "Ausente".',
          'Si el paciente avisó que no viene, tocá "Ausente con aviso" en cualquier momento.',
        ],
        captura: CAPTURAS.agendaDia,
        puntos: [{ x: 25, y: 65, texto: 'Botones de asistencia de cada turno.' }],
      },
      {
        titulo: 'Recordá un turno por WhatsApp',
        explicacion: 'DentaFlow arma el mensaje con la plantilla del consultorio y abre WhatsApp: el envío lo hacés vos.',
        acciones: ['En un turno pendiente o confirmado, tocá "WhatsApp".', 'Revisá el mensaje y tocá "Abrir WhatsApp".'],
        captura: CAPTURAS.whatsapp,
        puntos: [
          { x: 50, y: 47, texto: 'Vista previa del mensaje prellenado.' },
          { x: 50, y: 58, texto: '"Abrir WhatsApp" abre un enlace wa.me con el texto listo.' },
        ],
      },
      {
        titulo: 'Gestioná la lista de espera',
        explicacion: 'Si se cancela un turno compatible, el sistema le ofrece el horario por email al paciente en espera.',
        acciones: [
          'Abrí "Lista de espera" y buscá al paciente por DNI.',
          'Elegí prestación, profesional (opcional), fechas y franja, y tocá "Agregar a lista de espera".',
        ],
        captura: CAPTURAS.listaEspera,
        puntos: [
          { x: 36, y: 40, texto: 'Formulario para agregar un paciente a la lista.' },
          { x: 87, y: 63, texto: 'Estados de cada pedido: Activa, Ofrecida, Atendida o Vencida.' },
        ],
      },
    ],
  },
  profesional: {
    nombre: 'Profesional',
    descripcion: 'Tu agenda personal y la asistencia de tus pacientes.',
    destino: { ruta: '/panel/agenda', texto: 'tu agenda' },
    pasos: [
      {
        titulo: 'Consultá Mi agenda',
        explicacion: 'Cada profesional ingresa con su usuario (por ejemplo, laura.mendez@example.com) y ve solo sus turnos.',
        acciones: ['Ingresá desde "Ingreso del personal".', 'Abrí "Agenda": se llama "Mi agenda".'],
        captura: CAPTURAS.miAgenda,
        puntos: [
          { x: 30, y: 25, texto: 'Solo tus turnos del día; podés cambiar a la vista Semana.' },
          { x: 50, y: 50, texto: 'Cada turno con paciente, prestación, sillón y estado.' },
        ],
      },
      {
        titulo: 'Registrá la asistencia de tus pacientes',
        explicacion: 'Solo podés registrar la asistencia de tus propios turnos.',
        acciones: ['Al empezar el turno, tocá "Asistió" o "Ausente".', 'Si avisó antes, tocá "Ausente con aviso".'],
        captura: CAPTURAS.miAgenda,
        puntos: [{ x: 45, y: 63, texto: 'Botones de asistencia del turno.' }],
      },
      {
        titulo: 'Revisá tu ausentismo',
        explicacion: 'Tus tasas de ausencia por día de la semana y por franja horaria.',
        acciones: ['Abrí "Ausentismo" y elegí el período.'],
        captura: CAPTURAS.ausentismo,
        puntos: [
          { x: 34, y: 27, texto: 'Período y filtros.' },
          { x: 40, y: 78, texto: 'Tasas con barras y porcentajes.' },
        ],
      },
    ],
  },
  administrador: {
    nombre: 'Administrador del Sistema',
    descripcion: 'Recursos, horarios y bloqueos, parámetros, usuarios y auditoría.',
    destino: { ruta: '/panel/horarios', texto: 'horarios y bloqueos' },
    pasos: [
      {
        titulo: 'Administrá los recursos',
        explicacion: 'Profesionales, sillones y prestaciones con su duración: con ella se calculan los horarios libres.',
        acciones: [
          'Abrí "Recursos" y elegí la pestaña.',
          'Creá con "Nueva prestación" (o profesional, o sillón) o tocá "Editar".',
          'Para dejar de usar un recurso, desactivalo: se conserva y podés reactivarlo.',
        ],
        captura: CAPTURAS.recursos,
        puntos: [
          { x: 33, y: 25, texto: 'Pestañas Profesionales, Sillones y Prestaciones.' },
          { x: 92, y: 35, texto: 'Alta de un recurso nuevo.' },
          { x: 60, y: 63, texto: 'Duración, estado y acciones de cada prestación.' },
        ],
      },
      {
        titulo: 'Configurá horarios y bloqueos',
        explicacion:
          'Cada profesional tiene franjas por día de la semana. Un bloqueo cierra una franja para un profesional, un sillón o todo el consultorio; no cancela turnos, pero te avisa cuáles quedan afectados.',
        acciones: [
          'Abrí "Horarios y bloqueos" y elegí el profesional.',
          'Tocá una franja para editarla o "Agregar franja".',
          'Para un feriado o vacaciones, completá "Registrar un bloqueo".',
        ],
        captura: CAPTURAS.horariosBloqueos,
        puntos: [
          { x: 91, y: 24, texto: 'Selector de profesional.' },
          { x: 42, y: 30, texto: 'Resumen de la semana: bloques de atención de lunes a sábado y horas totales.' },
          { x: 47, y: 56, texto: 'Horario por día: cada franja es un botón para editarla.' },
          { x: 46, y: 87, texto: 'Registro de bloqueos con ámbito, fechas y motivo.' },
        ],
      },
      {
        titulo: 'Ajustá los parámetros de la configuración clínica',
        explicacion: 'Anticipación mínima, aviso de privacidad, recordatorios, plantilla de WhatsApp y plazo de la lista de espera.',
        acciones: ['Abrí "Configuración".', 'Cambiá el valor y tocá "Guardar": el sistema valida el rango.'],
        captura: CAPTURAS.configuracion,
        puntos: [
          { x: 39, y: 40, texto: 'Cada parámetro explica para qué sirve.' },
          { x: 54, y: 26, texto: '"Provisorio" indica que todavía no se guardó un valor propio.' },
        ],
      },
      {
        titulo: 'Gestioná usuarios y roles',
        explicacion: 'Cada rol ve solo lo que le corresponde, y el sistema lo vuelve a verificar en cada operación.',
        acciones: [
          'Abrí "Usuarios" y tocá "Nuevo usuario" (por ejemplo, martin.pereyra@example.com).',
          'Desde la tabla podés cambiar el rol, desactivar o blanquear la contraseña.',
        ],
        captura: CAPTURAS.usuarios,
        puntos: [
          { x: 93, y: 18, texto: 'Alta de un usuario.' },
          { x: 65, y: 59, texto: 'Rol, estado y acciones de cada usuario.' },
        ],
      },
      {
        titulo: 'Revisá la auditoría de cada turno',
        explicacion: 'El historial es inmutable: no se puede modificar ni borrar, ni siquiera desde el administrador.',
        acciones: ['Buscá el turno en la agenda.', 'Tocá "Ver historial".'],
        captura: CAPTURAS.historial,
        puntos: [{ x: 50, y: 45, texto: 'Cada cambio con fecha, quién lo hizo y el valor anterior y nuevo.' }],
      },
    ],
  },
}

export function esRolDeGuia(valor: string | null): valor is RolDeGuia {
  return valor !== null && (ROLES_DE_GUIA as string[]).includes(valor)
}
