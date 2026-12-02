import { Link } from 'react-router-dom'
import { enlaceWhatsapp, horarioDeAtencion, whatsappDelConsultorio } from '../../lib/consultorio'
import { useReglasReserva } from '../configuracion/api'
import { useContacto, usePrestacionesPublicas } from '../reserva/reservaApi'
import type { IntencionDelPaciente } from './intenciones'

/**
 * Respuestas del asistente del paciente (C-26, spec asistente-virtual). Las que dependen de datos los piden al
 * mostrarse, a los endpoints públicos vigentes; las de procedimiento describen los pasos y enlaces reales.
 */

const ENLACE = 'font-semibold text-acento underline underline-offset-2 hover:text-acento-fuerte'

export function Cargando({ texto }: { texto: string }) {
  return <p className="text-texto-suave">{texto}</p>
}

function Prestaciones() {
  const prestaciones = usePrestacionesPublicas()
  if (prestaciones.isPending) {
    return <Cargando texto="Buscando las prestaciones…" />
  }
  if (prestaciones.isError || prestaciones.data.length === 0) {
    return <p>No pude traer las prestaciones ahora. Probá de nuevo en un rato.</p>
  }
  return (
    <>
      <p>Estas son las prestaciones que podés reservar online:</p>
      <ul className="list-disc space-y-0.5 pl-5">
        {prestaciones.data.map((prestacion) => (
          <li key={prestacion.id}>{`${prestacion.nombre} — ${prestacion.duracionMinutos} min`}</li>
        ))}
      </ul>
      <Link to="/reservar" className={ENLACE}>
        Reservar un turno
      </Link>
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
    return <p>{`Se puede hacer online hasta ${horas} horas antes del turno; después, comunicate con el consultorio.`}</p>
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

export function RespuestaDelPaciente({ intencion }: { intencion: IntencionDelPaciente | null }) {
  switch (intencion) {
    case 'prestaciones':
      return <Prestaciones />
    case 'anticipacion':
      return <Anticipacion />
    case 'horario':
      return <p>{`El consultorio atiende: ${horarioDeAtencion()}.`}</p>
    case 'contacto':
      return <Contacto />
    case 'reservar':
      return (
        <>
          <p>Reservás sin crear una cuenta:</p>
          <ol className="list-decimal space-y-0.5 pl-5">
            <li>Elegí la prestación.</li>
            <li>Elegí el profesional o &quot;Cualquier profesional&quot;, el día y el horario libre.</li>
            <li>Completá tus datos, aceptá el aviso de privacidad y tocá &quot;Reservar turno&quot;.</li>
          </ol>
          <p>Te llega un email con el turno y los enlaces para confirmarlo, cancelarlo o reprogramarlo.</p>
          <Link to="/reservar" className={ENLACE}>
            Reservar un turno
          </Link>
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
          la rectificación o la supresión al consultorio. Este asistente no guarda lo que escribís.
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
    case null:
      return (
        <>
          <p>No entendí tu pregunta. Probá con una de las preguntas rápidas o comunicate con el consultorio:</p>
          <Contacto />
        </>
      )
  }
}
