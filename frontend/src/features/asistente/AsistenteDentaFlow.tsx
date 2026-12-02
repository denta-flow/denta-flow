import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { whatsappDelConsultorio } from '../../lib/consultorio'
import { useSesion } from '../auth/contextoSesion'
import type { Rol } from '../auth/sesion'
import { AccesosDirectos, RespuestaDelPanel, ResumenDeHoy } from './AsistenteDelPanel'
import { intencionDelPaciente, intencionDelPanel } from './intenciones'
import { PREGUNTAS_DEL_PACIENTE } from './catalogo'
import { RespuestaDelPaciente } from './RespuestasDelPaciente'

/** Rutas públicas con el asistente del paciente (spec asistente-virtual). */
const RUTAS_DEL_PACIENTE = ['/', '/reservar', '/manual']

/** Cómo se nombra cada rol en el saludo (los mismos nombres que la guía interactiva). */
const NOMBRE_DEL_ROL: Record<Rol, string> = {
  administrador: 'Administrador del Sistema',
  recepcion: 'Área de Recepción',
  profesional: 'Profesional',
}

type Modo = { tipo: 'paciente' } | { tipo: 'panel'; rol: Rol }

const FOCO = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-foco focus-visible:ring-offset-2'

/**
 * Asistente flotante de DentaFlow (C-26, design D7). Para el paciente en el portal y operativo en el panel; no se
 * muestra en las pantallas de una sola acción. Funciona con reglas, sin LLM: lo que se escribe queda solo en la
 * memoria del componente y se olvida al cerrarlo (Ley 25.326).
 */
export function AsistenteDentaFlow() {
  const { pathname } = useLocation()
  const { usuario } = useSesion()
  // Se guarda la ruta en la que se abrió: al navegar a otra pantalla el asistente queda cerrado solo.
  const [abiertoEn, setAbiertoEn] = useState<string | null>(null)
  const abierto = abiertoEn === pathname
  const disparador = useRef<HTMLButtonElement>(null)
  const idPanel = useId()

  const modo: Modo | null = RUTAS_DEL_PACIENTE.includes(pathname)
    ? { tipo: 'paciente' }
    : pathname.startsWith('/panel') && usuario !== null
      ? { tipo: 'panel', rol: usuario.rol }
      : null

  if (modo === null) {
    return null
  }

  // En la portada, el botón de WhatsApp ocupa la esquina: el asistente va encima.
  const conWhatsapp = pathname === '/' && whatsappDelConsultorio() !== null

  function cerrar(devolverFoco: boolean) {
    setAbiertoEn(null)
    if (devolverFoco) {
      requestAnimationFrame(() => disparador.current?.focus())
    }
  }

  function alPresionarTecla(evento: KeyboardEvent) {
    if (evento.key === 'Escape' && abierto) {
      evento.stopPropagation()
      setAbiertoEn(null)
      disparador.current?.focus()
    }
  }

  return (
    <div
      data-asistente
      data-no-imprimir
      onKeyDown={alPresionarTecla}
      className={`fixed right-4 z-40 flex flex-col items-end gap-3 ${conWhatsapp ? 'bottom-20' : 'bottom-4'}`}
    >
      {abierto && <PanelDelAsistente id={idPanel} modo={modo} alCerrar={cerrar} />}
      <button
        ref={disparador}
        type="button"
        aria-label="Asistente DentaFlow"
        aria-expanded={abierto}
        aria-controls={abierto ? idPanel : undefined}
        onClick={() => setAbiertoEn(abierto ? null : pathname)}
        className={`inline-flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-marca-600 to-marca-800 text-white shadow-xl ring-4 ring-turquesa/25 transition hover:-translate-y-0.5 motion-reduce:transform-none ${FOCO}`}
      >
        {abierto ? (
          <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        ) : (
          <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-9l-5 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />
            <path d="M8 10h.01M12 10h.01M16 10h.01" strokeWidth="2.6" />
          </svg>
        )}
      </button>
    </div>
  )
}

interface Mensaje {
  id: number
  autor: 'usuario' | 'asistente'
  contenido: ReactNode
}

interface PanelDelAsistenteProps {
  id: string
  modo: Modo
  alCerrar: (devolverFoco: boolean) => void
}

/** Ventana del asistente. Su estado (la conversación) vive solo mientras está abierta. */
function PanelDelAsistente({ id, modo, alCerrar }: PanelDelAsistenteProps) {
  const idTitulo = useId()
  const idEntrada = useId()
  const entrada = useRef<HTMLInputElement>(null)
  const registro = useRef<HTMLDivElement>(null)
  const siguienteId = useRef(0)
  const [texto, setTexto] = useState('')
  const [mensajes, setMensajes] = useState<Mensaje[]>([])
  const delPanel = modo.tipo === 'panel'

  useEffect(() => {
    entrada.current?.focus()
  }, [])

  useEffect(() => {
    const nodo = registro.current
    if (nodo !== null) {
      nodo.scrollTop = nodo.scrollHeight
    }
  }, [mensajes])

  function agregar(...nuevos: Omit<Mensaje, 'id'>[]) {
    setMensajes((actuales) => [...actuales, ...nuevos.map((mensaje) => ({ ...mensaje, id: siguienteId.current++ }))])
  }

  function responder(pregunta: string, respuesta: ReactNode) {
    agregar({ autor: 'usuario', contenido: pregunta }, { autor: 'asistente', contenido: respuesta })
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    const pregunta = texto.trim()
    if (pregunta === '') {
      return
    }
    setTexto('')
    responder(
      pregunta,
      modo.tipo === 'panel' ? (
        <RespuestaDelPanel intencion={intencionDelPanel(pregunta)} rol={modo.rol} alNavegar={() => alCerrar(false)} />
      ) : (
        <RespuestaDelPaciente intencion={intencionDelPaciente(pregunta)} />
      ),
    )
  }

  return (
    <div
      id={id}
      role="dialog"
      aria-labelledby={idTitulo}
      className="flex max-h-[min(36rem,calc(100dvh-7rem))] w-[min(23rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-borde bg-tarjeta text-texto shadow-2xl"
    >
      <div className="flex items-center gap-3 bg-gradient-to-r from-marca-700 to-marca-600 px-4 py-3 text-white">
        <span aria-hidden="true" className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/15 font-bold">
          DF
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={idTitulo} className="font-bold">
            {delPanel ? 'Asistente del consultorio' : 'Asistente DentaFlow'}
          </h2>
          <p className="text-xs text-white/80">{delPanel ? 'Tu día y accesos rápidos' : 'Respuestas al instante sobre tu turno'}</p>
        </div>
        <button
          type="button"
          aria-label="Cerrar el asistente"
          onClick={() => alCerrar(true)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>

      <div ref={registro} className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4 text-sm">
        {modo.tipo === 'panel' ? (
          <>
            <Burbuja autor="asistente">
              <p>
                ¡Hola! Soy el asistente de DentaFlow. Te acompaño como {NOMBRE_DEL_ROL[modo.rol]}: mirá cómo viene el día,
                entrá directo a tus pantallas o escribime qué necesitás hacer.
              </p>
            </Burbuja>
            <ResumenDeHoy />
            <AccesosDirectos rol={modo.rol} alNavegar={() => alCerrar(false)} />
          </>
        ) : (
          <>
            <Burbuja autor="asistente">
              <p>¡Hola! Soy el asistente de DentaFlow. Elegí una pregunta o escribí la tuya.</p>
            </Burbuja>
            <div role="group" aria-label="Preguntas rápidas" className="flex flex-wrap gap-1.5">
              {PREGUNTAS_DEL_PACIENTE.map(([pregunta, intencion]) => (
                <button
                  key={intencion}
                  type="button"
                  onClick={() => responder(pregunta, <RespuestaDelPaciente intencion={intencion} />)}
                  className={`rounded-full border border-marca-200 bg-marca-50/70 px-3 py-1 text-xs font-semibold text-acento-fuerte hover:border-acento dark:border-turquesa/30 dark:bg-turquesa/10 dark:text-turquesa ${FOCO}`}
                >
                  {pregunta}
                </button>
              ))}
            </div>
          </>
        )}
        <div role="log" aria-live="polite" aria-label="Conversación" className="flex flex-col gap-3">
          {mensajes.map((mensaje) => (
            <Burbuja key={mensaje.id} autor={mensaje.autor}>
              {mensaje.contenido}
            </Burbuja>
          ))}
        </div>
      </div>

      <form onSubmit={enviar} className="flex gap-2 border-t border-borde p-3">
        <label htmlFor={idEntrada} className="sr-only">
          Escribí tu pregunta
        </label>
        <input
          ref={entrada}
          id={idEntrada}
          value={texto}
          onChange={(evento) => setTexto(evento.target.value)}
          maxLength={200}
          autoComplete="off"
          placeholder={delPanel ? 'Ej.: cargar un sobreturno' : 'Ej.: ¿cómo cancelo mi turno?'}
          className="min-w-0 flex-1 rounded-full border border-borde bg-tarjeta-suave px-4 py-2 text-sm text-texto placeholder:text-texto-suave focus:border-acento focus:outline-none focus-visible:ring-2 focus-visible:ring-foco"
        />
        <button type="submit" className={`rounded-full bg-marca-700 px-4 py-2 text-sm font-semibold text-white hover:bg-marca-800 ${FOCO}`}>
          Enviar
        </button>
      </form>
    </div>
  )
}

function Burbuja({ autor, children }: { autor: Mensaje['autor']; children: ReactNode }) {
  const delUsuario = autor === 'usuario'
  return (
    <div
      className={`flex max-w-[90%] flex-col gap-1.5 rounded-2xl px-3 py-2 ${
        delUsuario ? 'self-end rounded-br-sm bg-marca-700 text-white' : 'self-start rounded-bl-sm bg-tarjeta-suave text-texto'
      }`}
    >
      {children}
    </div>
  )
}
