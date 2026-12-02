import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { whatsappDelConsultorio } from '../../lib/consultorio'
import { useSesion } from '../auth/contextoSesion'
import type { Rol, UsuarioSesion } from '../auth/sesion'
import { usePrestacionesPublicas } from '../reserva/reservaApi'
import { AccesosDirectos, ResumenDeHoy } from './AsistenteDelPanel'
import { AuraAvatar } from './AuraAvatar'
import { NOMBRE_DEL_ROL } from './catalogo'
import { CONTEXTO_INICIAL, conversar, sugerenciasIniciales, type Contexto, type Respuesta } from './motorConversacional'
import { RespuestaDelPaciente, RespuestaDelPanel, type AccionesDeAura } from './RespuestasDeAura'
import { CLASES_OPCION_DE_AURA } from './estilosAura'

/** Rutas públicas con Aura para el paciente (spec asistente-virtual). */
const RUTAS_DEL_PACIENTE = ['/', '/reservar', '/manual']

type Modo = { tipo: 'paciente' } | { tipo: 'panel'; usuario: UsuarioSesion }

const FOCO = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-foco focus-visible:ring-offset-2'
const NOMBRE_ACCESIBLE = 'Aura, asistente virtual de DentaFlow'

/**
 * Aura, la asistente virtual de DentaFlow (C-26, design D7 y D7c). Conversa con el paciente en el portal y acompaña al
 * equipo en el panel; no se muestra en las pantallas de una sola acción. Funciona con reglas, sin LLM: lo que se
 * escribe queda solo en la memoria del componente y se olvida al cerrarla o limpiar el chat (Ley 25.326).
 */
export function AsistenteDentaFlow() {
  const { pathname } = useLocation()
  const { usuario } = useSesion()
  // Se guarda la ruta en la que se abrió: al navegar a otra pantalla Aura queda cerrada sola.
  const [abiertoEn, setAbiertoEn] = useState<string | null>(null)
  const abierto = abiertoEn === pathname
  const disparador = useRef<HTMLButtonElement>(null)
  const idPanel = useId()

  const modo: Modo | null = RUTAS_DEL_PACIENTE.includes(pathname)
    ? { tipo: 'paciente' }
    : pathname.startsWith('/panel') && usuario !== null
      ? { tipo: 'panel', usuario }
      : null

  if (modo === null) {
    return null
  }

  // En la portada, el botón de WhatsApp ocupa la esquina: Aura va encima.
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
      {abierto && <PanelDeAura id={idPanel} modo={modo} alCerrar={cerrar} />}
      <button
        ref={disparador}
        type="button"
        aria-label={NOMBRE_ACCESIBLE}
        aria-expanded={abierto}
        aria-controls={abierto ? idPanel : undefined}
        onClick={() => setAbiertoEn(abierto ? null : pathname)}
        data-disparador-aura
        className={`group inline-flex items-center gap-2 rounded-full ${FOCO}`}
      >
        {!abierto && (
          <span
            aria-hidden="true"
            className="rounded-full border border-borde bg-tarjeta px-3 py-1.5 text-sm font-semibold text-texto shadow-lg transition group-hover:border-acento"
          >
            ¿Dudas? Hablá con Aura
          </span>
        )}
        <span
          data-retrato-aura
          className="relative inline-flex h-14 w-14 items-center justify-center rounded-full bg-medianoche text-white shadow-xl ring-4 ring-turquesa/40 transition group-hover:-translate-y-0.5 motion-reduce:transform-none"
        >
          {abierto ? (
            <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          ) : (
            <>
              <AuraAvatar className="h-14 w-14" />
              <span aria-hidden="true" className="absolute right-0 bottom-0 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500 dark:border-medianoche" />
            </>
          )}
        </span>
      </button>
    </div>
  )
}

type Mensaje = { id: number; autor: 'usuario'; texto: string } | { id: number; autor: 'aura'; respuesta: Respuesta }

interface PanelDeAuraProps {
  id: string
  modo: Modo
  alCerrar: (devolverFoco: boolean) => void
}

/** Ventana de Aura. La conversación y su memoria viven solo mientras está abierta. */
function PanelDeAura({ id, modo, alCerrar }: PanelDeAuraProps) {
  const idTitulo = useId()
  const idEntrada = useId()
  const entrada = useRef<HTMLInputElement>(null)
  const registro = useRef<HTMLDivElement>(null)
  const siguienteId = useRef(0)
  const delPanel = modo.tipo === 'panel'
  const rol: Rol | undefined = modo.tipo === 'panel' ? modo.usuario.rol : undefined
  const [texto, setTexto] = useState('')
  const [mensajes, setMensajes] = useState<Mensaje[]>([])
  const [contexto, setContexto] = useState<Contexto>(CONTEXTO_INICIAL)
  const [sugerencias, setSugerencias] = useState<string[]>(() => sugerenciasIniciales(modo.tipo, rol))
  // El portal reconoce las prestaciones reales por su nombre; el panel no las necesita.
  const prestaciones = usePrestacionesPublicas(!delPanel)

  useEffect(() => {
    entrada.current?.focus()
  }, [])

  useEffect(() => {
    const nodo = registro.current
    if (nodo !== null) {
      nodo.scrollTop = nodo.scrollHeight
    }
  }, [mensajes])

  // Las respuestas con datos crecen al llegar la API: la charla sigue pegada al último mensaje.
  useEffect(() => {
    const nodo = registro.current
    const contenido = nodo?.querySelector('[role="log"]')
    if (nodo === null || contenido === null || contenido === undefined || typeof ResizeObserver === 'undefined') {
      return
    }
    const observador = new ResizeObserver(() => {
      nodo.scrollTop = nodo.scrollHeight
    })
    observador.observe(contenido)
    return () => observador.disconnect()
  }, [])

  function preguntar(pregunta: string) {
    const limpia = pregunta.trim()
    if (limpia === '') {
      return
    }
    const turno = conversar(limpia, contexto, { modo: modo.tipo, prestaciones: prestaciones.data ?? [], rol })
    setContexto(turno.contexto)
    setSugerencias(turno.sugerencias)
    setMensajes((actuales) => [
      ...actuales,
      { id: siguienteId.current++, autor: 'usuario', texto: limpia },
      { id: siguienteId.current++, autor: 'aura', respuesta: turno.respuesta },
    ])
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    preguntar(texto)
    setTexto('')
  }

  function limpiarChat() {
    setMensajes([])
    setContexto(CONTEXTO_INICIAL)
    setSugerencias(sugerenciasIniciales(modo.tipo, rol))
    setTexto('')
    entrada.current?.focus()
  }

  const acciones: AccionesDeAura = { alElegir: preguntar, alNavegar: () => alCerrar(false) }

  return (
    <div
      id={id}
      role="dialog"
      aria-labelledby={idTitulo}
      className="flex max-h-[min(38rem,calc(100dvh-7rem))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-borde bg-tarjeta text-texto shadow-2xl"
    >
      <div className="flex items-center gap-3 bg-medianoche px-4 py-3 text-white">
        <span className="relative shrink-0 rounded-full shadow-[0_0_14px_rgba(45,212,191,0.55)] ring-2 ring-turquesa">
          <AuraAvatar className="h-11 w-11" />
          <span aria-hidden="true" className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-medianoche bg-emerald-400" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={idTitulo} aria-label="Aura · Asistente Virtual de DentaFlow" className="leading-tight">
            <span className="block text-base font-extrabold">Aura</span>
            <span className="block text-xs font-medium text-turquesa">Asistente Virtual de DentaFlow</span>
          </h2>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-emerald-300" data-estado-aura>
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_0_3px_rgba(52,211,153,0.25)]" />
            En línea
          </p>
        </div>
        <button
          type="button"
          aria-label="Cerrar a Aura"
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
            <BurbujaDeAura>
              <p>{saludoDelPanel(modo.usuario)}</p>
            </BurbujaDeAura>
            <ResumenDeHoy />
            <AccesosDirectos rol={modo.usuario.rol} alNavegar={() => alCerrar(false)} />
          </>
        ) : (
          <BurbujaDeAura>
            <p>¡Hola! Soy Aura, la asistente virtual de DentaFlow.</p>
            <p>
              Te ayudo a sacar tu turno, a conocer los tratamientos y los profesionales, y a confirmar, reprogramar o
              cancelar tu reserva. Escribime con tus palabras o tocá una sugerencia.
            </p>
          </BurbujaDeAura>
        )}
        <div role="log" aria-live="polite" aria-label="Conversación" className="flex flex-col gap-3">
          {mensajes.map((mensaje) =>
            mensaje.autor === 'usuario' ? (
              <p key={mensaje.id} className="max-w-[85%] self-end rounded-2xl rounded-br-sm bg-marca-700 px-3 py-2 text-white dark:bg-marca-500 dark:text-medianoche">
                {mensaje.texto}
              </p>
            ) : (
              <BurbujaDeAura key={mensaje.id}>
                {modo.tipo === 'panel' ? (
                  <RespuestaDelPanel respuesta={mensaje.respuesta} rol={modo.usuario.rol} acciones={acciones} />
                ) : (
                  <RespuestaDelPaciente respuesta={mensaje.respuesta} acciones={acciones} />
                )}
              </BurbujaDeAura>
            ),
          )}
        </div>
      </div>

      <div className="border-t border-borde px-3 pt-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-texto-suave">Sugerencias</p>
          {mensajes.length > 0 && (
            <button type="button" onClick={limpiarChat} className={`rounded-full px-2 py-0.5 text-xs font-semibold text-acento hover:text-acento-fuerte ${FOCO}`}>
              Limpiar chat
            </button>
          )}
        </div>
        <div role="group" aria-label="Sugerencias" className="mt-1.5 flex gap-1.5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {sugerencias.map((sugerencia) => (
            <button
              key={sugerencia}
              type="button"
              onClick={() => preguntar(sugerencia)}
              className={`${CLASES_OPCION_DE_AURA} shrink-0 px-3 py-1 text-xs whitespace-nowrap`}
            >
              {sugerencia}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={enviar} className="flex gap-2 border-t border-borde p-3">
        <label htmlFor={idEntrada} className="sr-only">
          Escribí tu consulta
        </label>
        <input
          ref={entrada}
          id={idEntrada}
          type="text"
          value={texto}
          onChange={(evento) => setTexto(evento.target.value)}
          maxLength={200}
          autoComplete="off"
          placeholder="Escribí tu consulta..."
          className="min-w-0 flex-1 rounded-full border border-borde bg-tarjeta-suave px-4 py-2 text-sm text-texto placeholder:text-texto-suave focus:border-acento focus:outline-none focus-visible:ring-2 focus-visible:ring-foco"
        />
        <button type="submit" className={`rounded-full bg-marca-700 px-4 py-2 text-sm font-semibold text-white hover:bg-marca-800 dark:bg-marca-500 dark:text-medianoche dark:hover:bg-turquesa ${FOCO}`}>
          Enviar
        </button>
      </form>
    </div>
  )
}

function saludoDelPanel(usuario: UsuarioSesion): string {
  const nombre = usuario.profesionalNombre !== null ? `, ${usuario.profesionalNombre}` : ''
  return `¡Hola${nombre}! Soy Aura, tu asistente virtual. Te acompaño como ${NOMBRE_DEL_ROL[usuario.rol]}: mirá cómo viene el día, entrá directo a tus pantallas o preguntame lo que necesites.`
}

function BurbujaDeAura({ children }: { children: ReactNode }) {
  return (
    <div className="flex max-w-[92%] items-end gap-2 self-start" data-autor="aura">
      <AuraAvatar className="h-7 w-7" />
      <div className="flex min-w-0 flex-col gap-1.5 rounded-2xl rounded-bl-sm bg-tarjeta-suave px-3 py-2 text-texto">{children}</div>
    </div>
  )
}
