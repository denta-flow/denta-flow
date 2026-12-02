import { useQueries } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { enlaceWhatsapp, horarioDeAtencion, whatsappDelConsultorio } from '../../lib/consultorio'
import type { Rol } from '../auth/sesion'
import { useReglasReserva } from '../configuracion/api'
import { CLAVES_RESERVA, pedirProfesionalesDe, useContacto, usePrestacionesPublicas, type ProfesionalPublico } from '../reserva/reservaApi'
import { ResumenDeHoy } from './AsistenteDelPanel'
import { Cargando } from './Cargando'
import { NOMBRE_DEL_ROL, destinoDelTema } from './catalogo'
import { ROLES_POR_TEMA, type Respuesta, type TemaDelPanel } from './motorConversacional'

/**
 * Cómo responde Aura (C-26, spec asistente-virtual). Las respuestas con datos los piden al mostrarse a los endpoints
 * públicos o del panel vigentes; las de procedimiento describen los pasos y pantallas reales.
 */

const ENLACE = 'font-semibold text-acento underline underline-offset-2 hover:text-acento-fuerte'
const FOCO = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-foco focus-visible:ring-offset-2'
const BOTON_DE_ACCION = `inline-flex min-h-10 items-center gap-1 self-start rounded-xl bg-marca-700 px-4 py-2 text-left text-sm font-semibold text-white hover:bg-marca-800 dark:bg-marca-500 dark:text-medianoche dark:hover:bg-turquesa ${FOCO}`
const OPCION = `rounded-full border border-marca-200 bg-marca-50/70 px-3 py-1.5 text-left text-xs font-semibold text-acento-fuerte hover:border-acento dark:border-turquesa/30 dark:bg-turquesa/10 dark:text-turquesa ${FOCO}`

/** Acciones que la respuesta le pide a la ventana del asistente. */
export interface AccionesDeAura {
  /** Manda un texto como si el usuario lo hubiera escrito (opciones de la reserva guiada). */
  alElegir: (texto: string) => void
  /** Se navega a otra pantalla: el asistente se cierra. */
  alNavegar: () => void
}

function Prestaciones({ prestacionId, alNavegar }: { prestacionId: number | null; alNavegar: () => void }) {
  const prestaciones = usePrestacionesPublicas()
  if (prestaciones.isPending) {
    return <Cargando texto="Buscando las prestaciones…" />
  }
  if (prestaciones.isError || prestaciones.data.length === 0) {
    return <p>Uy, no pude traer las prestaciones ahora. Probá de nuevo en un rato o comunicate con el consultorio.</p>
  }
  const destacada = prestaciones.data.find((prestacion) => prestacion.id === prestacionId)
  if (destacada !== undefined) {
    return (
      <>
        <p>{`${destacada.nombre}: el turno dura ${destacada.duracionMinutos} minutos.`}</p>
        <p>¿Querés reservarla? Te dejo el acceso directo con la prestación ya elegida.</p>
        <Link to={`/reservar?prestacion=${destacada.id}`} onClick={alNavegar} className={BOTON_DE_ACCION}>
          {`Reservar ${destacada.nombre}`}
        </Link>
      </>
    )
  }
  return (
    <>
      <p>Estas son las prestaciones que podés reservar online, con lo que dura cada turno:</p>
      <ul className="list-disc space-y-0.5 pl-5">
        {prestaciones.data.map((prestacion) => (
          <li key={prestacion.id}>{`${prestacion.nombre} — ${prestacion.duracionMinutos} min`}</li>
        ))}
      </ul>
      <Link to="/reservar" onClick={alNavegar} className={ENLACE}>
        Reservar un turno
      </Link>
    </>
  )
}

/** Profesionales activos: de una prestación o, sin prestación, de todas (el endpoint público pide la prestación). */
function useProfesionales(prestacionId: number | null) {
  const prestaciones = usePrestacionesPublicas()
  const ids = prestacionId !== null ? [prestacionId] : (prestaciones.data ?? []).map((prestacion) => prestacion.id)
  const consultas = useQueries({
    queries: ids.map((id) => ({ queryKey: CLAVES_RESERVA.profesionales(id), queryFn: () => pedirProfesionalesDe(id) })),
  })
  const porId = new Map<number, ProfesionalPublico>()
  consultas.forEach((consulta) => consulta.data?.forEach((profesional) => porId.set(profesional.id, profesional)))
  return {
    cargando: (prestacionId === null && prestaciones.isPending) || consultas.some((consulta) => consulta.isPending),
    error: (prestacionId === null && prestaciones.isError) || consultas.some((consulta) => consulta.isError),
    prestacion: prestaciones.data?.find((prestacion) => prestacion.id === prestacionId),
    profesionales: [...porId.values()].sort((a, b) => a.apellido.localeCompare(b.apellido, 'es')),
  }
}

function Profesionales({ prestacionId }: { prestacionId: number | null }) {
  const { cargando, error, prestacion, profesionales } = useProfesionales(prestacionId)
  if (cargando) {
    return <Cargando texto="Buscando a los profesionales…" />
  }
  if (error) {
    return <p>No pude traer a los profesionales ahora. Probá de nuevo en un rato.</p>
  }
  if (profesionales.length === 0) {
    return <p>Por ahora no hay profesionales con turnos online para esa prestación. Comunicate con el consultorio y te ayudan.</p>
  }
  return (
    <>
      <p>{prestacion !== undefined ? `${prestacion.nombre} la realizan:` : 'En el consultorio atienden:'}</p>
      <ul className="list-disc space-y-0.5 pl-5">
        {profesionales.map((profesional) => (
          <li key={profesional.id}>{`${profesional.nombre} ${profesional.apellido}`}</li>
        ))}
      </ul>
      <p>{`Atendemos ${horarioDeAtencion()}.`}</p>
      <Anticipacion breve />
    </>
  )
}

function Anticipacion({ breve = false }: { breve?: boolean }) {
  const reglas = useReglasReserva()
  if (reglas.isPending) {
    return <Cargando texto="Consultando las reglas del consultorio…" />
  }
  if (reglas.isError) {
    return <p>No pude consultar la anticipación mínima. Si tenés dudas, comunicate con el consultorio.</p>
  }
  const { anticipacionMinimaHoras: horas, diasMaximosConsulta: dias } = reglas.data
  if (breve) {
    return <p>{`Online se puede reservar, reprogramar o cancelar hasta ${horas} horas antes del turno, dentro de los próximos ${dias} días.`}</p>
  }
  return (
    <p>
      {`Podés reservar, reprogramar o cancelar online hasta ${horas} horas antes del turno. La reserva muestra los horarios libres de los próximos ${dias} días.`}
    </p>
  )
}

function Contacto() {
  const contacto = useContacto()
  const whatsapp = whatsappDelConsultorio()
  return (
    <>
      {contacto.isPending && <Cargando texto="Buscando el contacto del consultorio…" />}
      {contacto.isError && <p>No pude traer el contacto ahora.</p>}
      {contacto.data !== undefined && <p>{contacto.data.contacto}</p>}
      {whatsapp !== null && (
        <a href={enlaceWhatsapp(whatsapp, 'Hola, quiero hacer una consulta sobre un turno.')} target="_blank" rel="noopener noreferrer" className={ENLACE}>
          Escribinos por WhatsApp
        </a>
      )}
    </>
  )
}

/** Reserva guiada: las prestaciones reales como opciones para tocar. */
function ElegirPrestacion({ reintento, alElegir }: { reintento: boolean; alElegir: (texto: string) => void }) {
  const prestaciones = usePrestacionesPublicas()
  return (
    <>
      <p>
        {reintento
          ? 'Perdón, no reconocí la prestación. Elegí una de estas opciones, o tocá "Todavía no sé" y te llevo a la reserva para ver todas.'
          : '¡Genial, te ayudo a sacar tu turno! ¿Qué prestación necesitás?'}
      </p>
      {prestaciones.isPending && <Cargando texto="Buscando las prestaciones…" />}
      {prestaciones.isError && <p>No pude traer las prestaciones; igual podés elegirlas en la reserva.</p>}
      <div role="group" aria-label="Prestaciones para reservar" className="flex flex-wrap gap-1.5">
        {prestaciones.data?.map((prestacion) => (
          <button key={prestacion.id} type="button" onClick={() => alElegir(prestacion.nombre)} className={OPCION}>
            {`${prestacion.nombre} · ${prestacion.duracionMinutos} min`}
          </button>
        ))}
        <button type="button" onClick={() => alElegir('Todavía no sé')} className={OPCION}>
          Todavía no sé
        </button>
      </div>
    </>
  )
}

function Reservar({ prestacionId, alNavegar }: { prestacionId: number | null; alNavegar: () => void }) {
  const prestaciones = usePrestacionesPublicas()
  const elegida = prestaciones.data?.find((prestacion) => prestacion.id === prestacionId)
  if (elegida === undefined) {
    return (
      <>
        <p>¡Dale! En la reserva ves todas las prestaciones, los profesionales y los horarios libres. No necesitás crear una cuenta.</p>
        <Link to="/reservar" onClick={alNavegar} className={BOTON_DE_ACCION}>
          Ir a reservar
        </Link>
      </>
    )
  }
  return (
    <>
      <p>{`¡Perfecto! ${elegida.nombre} dura ${elegida.duracionMinutos} minutos.`}</p>
      <p>Con este botón entrás a la reserva con la prestación ya elegida: solo te queda elegir profesional, día y horario libre.</p>
      <Link to={`/reservar?prestacion=${elegida.id}`} onClick={alNavegar} className={BOTON_DE_ACCION}>
        {`Reservar ${elegida.nombre}`}
      </Link>
    </>
  )
}

/** Respuesta del portal del paciente. */
export function RespuestaDelPaciente({ respuesta, acciones }: { respuesta: Respuesta; acciones: AccionesDeAura }) {
  switch (respuesta.tipo) {
    case 'prestaciones':
      return <Prestaciones prestacionId={respuesta.prestacionId} alNavegar={acciones.alNavegar} />
    case 'profesionales':
      return <Profesionales prestacionId={respuesta.prestacionId} />
    case 'elegir-prestacion':
      return <ElegirPrestacion reintento={respuesta.reintento} alElegir={acciones.alElegir} />
    case 'reservar':
      return <Reservar prestacionId={respuesta.prestacionId} alNavegar={acciones.alNavegar} />
    case 'anticipacion':
      return <Anticipacion />
    case 'horario':
      return (
        <>
          <p>{`El consultorio atiende: ${horarioDeAtencion()}.`}</p>
          <Contacto />
        </>
      )
    case 'contacto':
      return <Contacto />
    case 'gestionar':
      return (
        <>
          <p>Con tu turno podés hacer todo desde el email de la reserva, sin cuenta:</p>
          <ul className="list-disc space-y-0.5 pl-5">
            <li>Confirmar tu asistencia desde el recordatorio.</li>
            <li>Reprogramarlo a otro día y horario libre.</li>
            <li>Cancelarlo si no podés ir.</li>
          </ul>
          <p>Contame cuál necesitás y te explico paso a paso.</p>
        </>
      )
    case 'confirmar':
      return (
        <p>
          Antes del turno te llega un email de recordatorio. Abrí el enlace &quot;Confirmá tu asistencia&quot; y tocá
          &quot;Confirmar mi turno&quot;: con un toque el consultorio sabe que vas.
        </p>
      )
    case 'cancelar':
      return (
        <>
          <p>
            Abrí el enlace &quot;Cancelar el turno&quot; del email de tu reserva (en el recordatorio dice &quot;cancelá el
            turno&quot;), revisá el resumen y tocá &quot;Confirmar cancelación&quot;.
          </p>
          <Anticipacion breve />
        </>
      )
    case 'reprogramar':
      return (
        <>
          <p>
            Abrí el enlace &quot;Reprogramar el turno&quot; del email de tu reserva, elegí un nuevo día y horario libre y
            tocá &quot;Confirmar nuevo horario&quot;.
          </p>
          <Anticipacion breve />
        </>
      )
    case 'privacidad':
      return (
        <p>
          Tus datos se usan solo para gestionar tus turnos y avisarte sobre ellos (Ley 25.326). Podés pedir el acceso,
          la rectificación o la supresión al consultorio. Yo no guardo lo que me escribís.
        </p>
      )
    case 'lista-espera':
      return (
        <>
          <p>
            Si no encontrás horario, pedile al consultorio que te anote en la lista de espera: si se libera un turno que
            te sirve, te llega un email con la oferta y lo toma el primero que acepta.
          </p>
          <Contacto />
        </>
      )
    case 'saludo':
      return <p>¡Hola! Contame qué necesitás: puedo ayudarte a sacar un turno, contarte los tratamientos o explicarte cómo gestionar tu reserva.</p>
    case 'agradecimiento':
      return <p>¡De nada! Si te surge otra duda, acá estoy.</p>
    case 'despedida':
      return <p>¡Hasta pronto! Que tengas un lindo día y cuidá esa sonrisa.</p>
    case 'no-entendi':
      return (
        <>
          <p>
            Perdón, no llegué a entenderte. Puedo ayudarte con turnos, tratamientos, profesionales, horarios y tu
            reserva. ¿Probás con otras palabras o con una de las sugerencias?
          </p>
          {respuesta.intentos > 1 && (
            <>
              <p>Si preferís, hablá directamente con el consultorio:</p>
              <Contacto />
            </>
          )}
        </>
      )
    case 'panel':
      return null
  }
}

/** Pasos de cada tarea del panel, con los nombres de botones y campos de cada pantalla. */
const PASOS_DEL_PANEL: Partial<Record<TemaDelPanel, string[]>> = {
  'cargar-turno': [
    'Entrá a "Cargar turno o sobreturno".',
    'Buscá al paciente por DNI (o cargalo si es nuevo) y elegí prestación, profesional, sillón, día y hora.',
    'Tocá "Cargar turno". Si el horario está ocupado, la pantalla te propone alternativas libres.',
  ],
  sobreturno: [
    'Entrá a "Cargar turno o sobreturno" y completá los datos del turno como siempre.',
    'En lugar de "Cargar turno", tocá "Cargar sobreturno".',
    'Revisá el aviso y tocá "Confirmar sobreturno": en la agenda queda marcado como sobreturno.',
  ],
  bloqueo: [
    'Entrá a "Horarios y bloqueos" y bajá hasta "Registrar un bloqueo".',
    'En "A quién afecta" elegí un profesional, un sillón o todo el consultorio.',
    'Completá "Desde", "Hasta" y el motivo (por ejemplo, Feriado o Vacaciones) y registralo.',
    'Si hay turnos en ese período, la pantalla te muestra cuáles para que los reprogramen.',
  ],
  horarios: [
    'Entrá a "Horarios y bloqueos" y elegí al profesional.',
    'Arriba ves el resumen semanal; abajo, las franjas de cada día.',
    'Usá "Agregar franja" o editá una existente con su hora de inicio y fin.',
  ],
  'lista-espera': [
    'Entrá a "Lista de espera" y buscá "Agregar paciente a la lista".',
    'Cargá el DNI del paciente, la prestación y, si quiere, el profesional, las fechas y la franja horaria.',
    'Tocá "Agregar a lista de espera": si se libera un turno que coincide, el paciente recibe la oferta por email.',
  ],
  asistencia: [
    'Abrí la agenda del día y buscá el turno.',
    'Desde la hora del turno podés marcar "Asistió" o "Ausente"; "Ausente con aviso", en cualquier momento.',
  ],
}

const ROLES_EN_TEXTO = (roles: Rol[]) => roles.map((rol) => NOMBRE_DEL_ROL[rol]).join(' o ')

/** Respuesta operativa del panel, según el rol. */
export function RespuestaDelPanel({ respuesta, rol, acciones }: { respuesta: Respuesta; rol: Rol; acciones: AccionesDeAura }) {
  switch (respuesta.tipo) {
    case 'saludo':
      return <p>{`¡Hola! ¿En qué te ayudo hoy? Puedo contarte cómo viene el día o guiarte paso a paso en ${rol === 'profesional' ? 'tu agenda' : 'las tareas del consultorio'}.`}</p>
    case 'agradecimiento':
      return <p>¡De nada! Que tengas una linda jornada en el consultorio.</p>
    case 'despedida':
      return <p>¡Hasta luego! Cuando me necesites, estoy en el botón de abajo a la derecha.</p>
    case 'no-entendi':
      return (
        <p>
          Perdón, no te entendí. Probá con algo como &quot;¿cuántos turnos hay hoy?&quot;, &quot;cargar un
          sobreturno&quot;, &quot;bloquear un feriado&quot; o &quot;lista de espera&quot;, o tocá una sugerencia.
        </p>
      )
    case 'panel':
      break
    default:
      return null
  }

  const { tema } = respuesta
  if (!ROLES_POR_TEMA[tema].includes(rol)) {
    return (
      <p>{`Eso no está disponible para tu rol: lo hace ${ROLES_EN_TEXTO(ROLES_POR_TEMA[tema])}. Si lo necesitás, pedíselo al administrador del consultorio.`}</p>
    )
  }
  const destino = destinoDelTema(tema, rol)
  const enlace = (
    <Link to={destino.ruta} onClick={acciones.alNavegar} className={BOTON_DE_ACCION}>
      {`Ir a ${destino.texto}`}
    </Link>
  )
  if (tema === 'resumen-hoy') {
    return (
      <>
        <p>{rol === 'profesional' ? 'Así viene tu día:' : 'Así viene el día en el consultorio:'}</p>
        <ResumenDeHoy />
        {enlace}
      </>
    )
  }
  const pasos = PASOS_DEL_PANEL[tema]
  if (pasos !== undefined) {
    return (
      <>
        <p>Te lo explico paso a paso:</p>
        <ol className="list-decimal space-y-0.5 pl-5">
          {pasos.map((paso) => (
            <li key={paso}>{paso}</li>
          ))}
        </ol>
        {enlace}
      </>
    )
  }
  const textos: Partial<Record<TemaDelPanel, string>> = {
    ausentismo: 'En Ausentismo ves los indicadores de asistencia del período por profesional, día de la semana y franja horaria.',
    configuracion: 'En Configuración clínica ajustás los parámetros del consultorio, como la anticipación mínima para reservar.',
    guia: 'La guía interactiva te muestra tu pantalla real punto por punto.',
  }
  return (
    <>
      <p>{textos[tema] ?? 'Te llevo:'}</p>
      {enlace}
    </>
  )
}
