import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CLASES_BOTON_SECUNDARIO, CLASES_BOTON_WHATSAPP } from '../../components/formulario/estilos'
import { CabeceraPublica, PillVolverAlInicio } from '../../components/marca/CabeceraPublica'
import { enlaceWhatsapp, whatsappDelConsultorio } from '../../lib/consultorio'
import { useReglasReserva } from '../configuracion/api'
import { ContactoDelConsultorio } from '../reserva/ContactoDelConsultorio'
import { CLASES_ALERTA } from '../reserva/estilosReserva'
import { fechaYHoraDe } from '../reserva/fechasDelConsultorio'
import { TituloDePaso } from '../reserva/TituloDePaso'
import { motivoDelError, useTurnoPublico, type TurnoPublico } from './accionesTurnoApi'
import { ResumenDelTurno } from './ResumenDelTurno'

interface PantallaDelTurnoProps {
  titulo: string
  /** Contenido cuando el turno está vigente. */
  children: (turno: TurnoPublico, token: string) => ReactNode
  /** Contenido que reemplaza al resto (p. ej. el éxito de la acción), aunque el turno ya no esté vigente. */
  resultado?: ReactNode
}

/**
 * Marco común de `/turno/:token/*` (C-17 design D6): mobile-first, con `h1` fijo y un `h2` que toma el foco en
 * cada cambio. Resuelve el token y muestra los casos de enlace inválido, turno cancelado y turno vencido.
 */
export function PantallaDelTurno({ titulo, children, resultado }: PantallaDelTurnoProps) {
  const { token = '' } = useParams()
  const turno = useTurnoPublico(token)

  return (
    <div className="min-h-screen bg-superficie">
      <CabeceraPublica />
      <main className="mx-auto flex w-full max-w-xl flex-col gap-4 p-4 sm:p-6">
        <h1 className="text-2xl font-bold tracking-tight text-texto sm:text-3xl">{titulo}</h1>
        {resultado ?? <Contenido turno={turno} token={token} contenido={children} />}
      </main>
    </div>
  )
}

function Contenido({
  turno,
  token,
  contenido,
}: {
  turno: ReturnType<typeof useTurnoPublico>
  token: string
  contenido: PantallaDelTurnoProps['children']
}) {
  if (turno.isPending) {
    return <p role="status">Cargando tu turno…</p>
  }
  if (turno.isError) {
    if (motivoDelError(turno.error).motivo === 'no-encontrado') {
      return (
        <section className="flex flex-col gap-3">
          <TituloDePaso>El enlace no es válido</TituloDePaso>
          <p>El enlace no es válido o ya venció. Si necesitás ayuda con tu turno, comunicate con el consultorio:</p>
          <ContactoDelConsultorio />
        </section>
      )
    }
    return (
      <div role="alert" className={CLASES_ALERTA}>
        <p>No pudimos cargar tu turno.</p>
        <button type="button" className={`${CLASES_BOTON_SECUNDARIO} mt-2 min-h-11`} onClick={() => void turno.refetch()}>
          Reintentar
        </button>
      </div>
    )
  }
  const datos = turno.data
  if (datos.situacion !== 'VIGENTE') {
    return (
      <section className="flex flex-col gap-3">
        <TituloDePaso>{datos.situacion === 'CANCELADO' ? 'Este turno fue cancelado' : 'Este turno ya pasó'}</TituloDePaso>
        <ResumenDelTurno {...datos} />
        <p>Ya no se puede confirmar, cancelar ni reprogramar. Si necesitás atenderte, reservá un turno nuevo o comunicate con el consultorio:</p>
        <ContactoDelConsultorio />
        <div>
          <Link to="/reservar" className={`${CLASES_BOTON_SECUNDARIO} inline-flex min-h-11 items-center`}>
            Reservar un turno nuevo
          </Link>
        </div>
      </section>
    )
  }
  return <>{contenido(datos, token)}</>
}

/** Acciones al terminar de confirmar, cancelar o reprogramar (C-25): siempre "Volver al inicio", más las que sume la pantalla. */
export function AccionesFinales({ children }: { children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-borde pt-4">
      {children}
      <PillVolverAlInicio />
    </div>
  )
}

function plazoOnline(horas: number | undefined): string {
  if (horas === undefined) {
    return 'hasta unas horas antes del horario del turno'
  }
  return horas === 0
    ? 'hasta el horario del turno'
    : `hasta ${horas} ${horas === 1 ? 'hora' : 'horas'} antes del horario del turno`
}

/**
 * Aviso de plazo vencido para cancelar o reprogramar online (RN-CA-03, design Q3; C-30 D9): explica el plazo configurado
 * y ofrece el contacto del consultorio y, si hay número, WhatsApp. El mensaje lleva solo la acción y el horario del turno.
 */
export function AvisoFueraDeTermino({ accion, inicio }: { accion: 'cancelar' | 'reprogramar'; inicio: string }) {
  const reglas = useReglasReserva()
  const whatsapp = whatsappDelConsultorio()

  return (
    <div role="alert" className={`${CLASES_ALERTA} flex flex-col gap-2`}>
      <p className="font-semibold">El plazo para {accion} online ya venció.</p>
      {!reglas.isPending && (
        <p>La gestión online está habilitada {plazoOnline(reglas.data?.anticipacionMinimaHoras)}.</p>
      )}
      <p>Comunicate directamente con el consultorio:</p>
      <ContactoDelConsultorio />
      {whatsapp !== null && (
        <a
          href={enlaceWhatsapp(
            whatsapp,
            `Hola, necesito ${accion} mi turno del ${fechaYHoraDe(inicio)} y ya venció el plazo para hacerlo online. ¿Me pueden ayudar? ¡Gracias!`,
          )}
          target="_blank"
          rel="noopener noreferrer"
          className={`${CLASES_BOTON_WHATSAPP} sm:self-start`}
        >
          Contactar al consultorio por WhatsApp
        </a>
      )}
    </div>
  )
}
