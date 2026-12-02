import { Link } from 'react-router-dom'
import { CLASES_ACCION_PILL } from '../components/formulario/estilos'
import { IconoDeAccion } from '../components/marca/IconoDeAccion'
import { IsotipoDentaFlow, LogoDentaFlow, NombreDentaFlow } from '../components/marca/LogoDentaFlow'
import { BotonVolverArriba } from '../components/marca/BotonVolverArriba'
import { ThemeToggle } from '../components/marca/ThemeToggle'
import { useSesion } from '../features/auth/contextoSesion'
import { useContacto, usePrestacionesPublicas } from '../features/reserva/reservaApi'
import { enlaceWhatsapp, horarioDeAtencion, whatsappDelConsultorio } from '../lib/consultorio'

const FOCO = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-foco focus-visible:ring-offset-2'

const PASOS = [
  { titulo: 'Elegís la prestación', texto: 'Cada una muestra cuánto dura el turno.' },
  { titulo: 'Elegís profesional, día y hora', texto: 'Solo ves horarios realmente libres.' },
  { titulo: 'Dejás tus datos y listo', texto: 'Te llega un email para confirmar, cancelar o reprogramar.' },
]

/** Accesos rápidos de la cabecera (C-25): secciones de la portada; el manual y el ingreso van aparte (son rutas). */
const ACCESOS = [
  { texto: 'Prestaciones', destino: '#prestaciones' },
  { texto: 'Horarios', destino: '#horarios' },
] as const

const CLASES_ACCESO = `inline-flex min-h-11 items-center rounded-full px-3 text-sm font-semibold whitespace-nowrap text-texto-suave transition-colors hover:bg-tarjeta-hover hover:text-texto ${FOCO}`

const BENEFICIOS = ['Las 24 horas, sin llamar', 'Sin crear una cuenta', 'Tus datos protegidos (Ley 25.326)']

function Prestaciones() {
  const prestaciones = usePrestacionesPublicas()

  if (prestaciones.isPending) {
    return <p className="text-texto-suave">Cargando las prestaciones…</p>
  }
  if (prestaciones.isError || prestaciones.data.length === 0) {
    return <p className="text-texto-suave">Elegí la prestación al reservar tu turno.</p>
  }
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {prestaciones.data.map((prestacion) => (
        <li
          key={prestacion.id}
          className="group tarjeta-marca tarjeta-marca-elevable flex items-start gap-3 rounded-2xl border border-borde bg-tarjeta p-5 shadow-sm hover:border-acento hover:shadow-md dark:hover:shadow-[0_0_24px_-8px_rgba(45,212,191,0.5)]"
        >
          <span aria-hidden="true" className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-500/15 text-teal-700 transition-colors group-hover:bg-teal-500/25 dark:text-turquesa">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M8.5 4C6.5 4 5 5.6 5 7.8c0 3.4 1.6 4.6 2 9.2.2 1.9.8 3 1.8 3 1.6 0 1.4-4.8 3.2-4.8s1.6 4.8 3.2 4.8c1 0 1.6-1.1 1.8-3 .4-4.6 2-5.8 2-9.2C19 5.6 17.5 4 15.5 4c-1.6 0-2.2.8-3.5.8S10.1 4 8.5 4Z" />
            </svg>
          </span>
          <div className="flex flex-col">
            <h3 className="font-semibold text-texto">{prestacion.nombre}</h3>
            <p className="text-sm text-texto-suave">{prestacion.duracionMinutos} min</p>
          </div>
        </li>
      ))}
    </ul>
  )
}

function Contacto() {
  const contacto = useContacto()
  if (contacto.isSuccess) {
    return <p className="text-texto">{contacto.data.contacto}</p>
  }
  if (contacto.isError) {
    return <p className="text-texto">Comunicate con el consultorio para coordinar tu turno.</p>
  }
  return null
}

/**
 * Portada pública (C-25, spec identidad-visual "Portada pública con prestaciones y contacto"): la reserva online como
 * acción principal (C-16), las prestaciones activas, horarios y contacto, el ingreso del personal (spec "Acceso al
 * ingreso desde la portada") y el manual (C-24). El orden de foco deja "Manual de uso" entre los primeros enlaces.
 */
export function InicioPage() {
  const { usuario } = useSesion()
  const whatsapp = whatsappDelConsultorio()

  return (
    <div className="flex min-h-screen flex-col bg-superficie">
      <header className="sticky top-0 z-30 border-b border-borde bg-tarjeta/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-3 sm:px-6">
          <Link to="/" className={`rounded-md ${FOCO}`}>
            <LogoDentaFlow claseTexto="text-xl font-extrabold" claseIsotipo="h-10 w-10" />
          </Link>
          <nav aria-label="Accesos rápidos" className="order-last -mx-1 w-full overflow-x-auto md:order-none md:mx-0 md:w-auto">
            <ul className="flex items-center gap-1">
              {ACCESOS.map((acceso) => (
                <li key={acceso.texto}>
                  <a href={acceso.destino} className={CLASES_ACCESO}>
                    {acceso.texto}
                  </a>
                </li>
              ))}
              <li>
                <Link to="/manual" className={CLASES_ACCESO}>
                  Manual
                </Link>
              </li>
              <li>
                <Link to={usuario === null ? '/ingresar' : '/panel'} className={CLASES_ACCESO}>
                  {usuario === null ? 'Ingresar' : 'Panel'}
                </Link>
              </li>
            </ul>
          </nav>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1">
        <section className="relative overflow-hidden bg-linear-to-b from-superficie-marca via-superficie to-superficie dark:from-medianoche dark:via-medianoche-800 dark:to-superficie">
          <div aria-hidden="true" className="pointer-events-none absolute -top-40 right-0 h-[28rem] w-[28rem] rounded-full bg-turquesa/20 blur-3xl dark:bg-turquesa/10" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -left-20 h-80 w-80 rounded-full bg-agua/15 blur-3xl dark:bg-marca-600/15" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:py-24">
            <div className="flex flex-col gap-4">
              <p className="inline-flex w-fit items-center gap-2 rounded-full border border-marca-200 bg-tarjeta/70 px-3 py-1 text-xs font-semibold tracking-wide text-acento uppercase shadow-sm">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-turquesa shadow-[0_0_8px_rgba(45,212,191,0.9)]" />
                Consultorio odontológico
              </p>
              <h1>
                <NombreDentaFlow className="text-5xl leading-tight font-extrabold sm:text-6xl" />
              </h1>
              <p className="max-w-xl text-lg text-texto-suave">
                Turnos online para tu consultorio odontológico. Reservá en minutos, elegí el horario que te queda cómodo y
                recibí la confirmación por email.
              </p>
              <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                <Link
                  to="/reservar"
                  className={`boton-marca inline-flex min-h-12 items-center justify-center rounded-xl bg-marca-700 px-6 py-3 text-center font-semibold text-white hover:-translate-y-0.5 motion-reduce:transform-none ${FOCO}`}
                >
                  Reservar un turno
                </Link>
                <Link
                  to={usuario === null ? '/ingresar' : '/panel'}
                  className={`inline-flex min-h-12 items-center justify-center rounded-xl border border-borde bg-tarjeta px-6 py-3 font-semibold text-texto shadow-sm transition hover:border-acento hover:text-acento ${FOCO}`}
                >
                  {usuario === null ? 'Ingreso del personal' : 'Ir al panel'}
                </Link>
              </div>
              <p className="flex flex-wrap items-center gap-2 text-base text-texto-suave">
                ¿Primera vez?
                <Link to="/manual" className={CLASES_ACCION_PILL}>
                  <IconoDeAccion tipo="manual" />
                  Manual de uso
                </Link>
              </p>
              <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm text-texto-suave">
                {BENEFICIOS.map((beneficio) => (
                  <li key={beneficio} className="inline-flex items-center gap-1.5">
                    <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4 text-acento" fill="currentColor">
                      <path d="M8 13.2 4.8 10l-1.1 1.1L8 15.4l8.3-8.3-1.1-1.1L8 13.2Z" />
                    </svg>
                    {beneficio}
                  </li>
                ))}
              </ul>
            </div>

            <div className="tarjeta-marca rounded-3xl border border-borde bg-tarjeta/90 p-7 shadow-[0_24px_60px_-24px_rgba(15,23,42,0.35)] backdrop-blur dark:shadow-[0_24px_60px_-24px_rgba(0,0,0,0.8)]">
              <IsotipoDentaFlow className="absolute top-5 right-5 h-12 w-12 drop-shadow-[0_8px_24px_rgba(45,212,191,0.45)]" />
              <h2 className="pr-14 text-lg font-semibold text-texto">Reservar es así de simple</h2>
              <ol className="mt-4 flex flex-col gap-4">
                {PASOS.map((paso, i) => (
                  <li key={paso.titulo} className="flex gap-3">
                    <span
                      aria-hidden="true"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-marca-700 text-sm font-bold text-white"
                    >
                      {i + 1}
                    </span>
                    <div>
                      <p className="font-semibold text-texto">{paso.titulo}</p>
                      <p className="text-sm text-texto-suave">{paso.texto}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section id="prestaciones" aria-labelledby="titulo-prestaciones" className="scroll-mt-28 mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <h2 id="titulo-prestaciones" className="text-2xl font-bold text-texto">
              Nuestras prestaciones
            </h2>
            <Link to="/reservar" className={CLASES_ACCION_PILL}>
              <IconoDeAccion tipo="calendario" />
              Ver horarios disponibles
              <IconoDeAccion tipo="ir" />
            </Link>
          </div>
          <Prestaciones />
        </section>

        <section id="horarios" aria-labelledby="titulo-horarios" className="scroll-mt-28 border-t border-borde bg-tarjeta-suave">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 py-12 sm:px-6 md:grid-cols-2">
            <h2 id="titulo-horarios" className="text-2xl font-bold text-texto md:col-span-2">
              Horarios y contacto
            </h2>
            <div className="rounded-2xl border border-borde bg-tarjeta p-6 shadow-sm">
              <h3 className="font-semibold text-texto">Horario de atención</h3>
              <p className="mt-1 text-texto-suave">{horarioDeAtencion()}</p>
              <p className="mt-2 text-sm text-texto-suave">La reserva online funciona las 24 horas.</p>
            </div>
            <div className="rounded-2xl border border-borde bg-tarjeta p-6 shadow-sm">
              <h3 className="font-semibold text-texto">Contacto</h3>
              <div className="mt-1">
                <Contacto />
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-borde bg-tarjeta">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-sm text-texto-suave sm:px-6">
          <span>DentaFlow · Turnos online para consultorios odontológicos</span>
          <span>Tus datos se tratan según la Ley 25.326.</span>
        </div>
      </footer>

      <BotonVolverArriba sobreOtroFlotante={whatsapp !== null} />

      {whatsapp !== null && (
        <a
          href={enlaceWhatsapp(whatsapp, 'Hola, quiero hacer una consulta sobre un turno.')}
          target="_blank"
          rel="noopener noreferrer"
          className={`fixed right-4 bottom-4 z-40 inline-flex min-h-12 items-center gap-2 rounded-full bg-whatsapp px-4 py-3 font-semibold text-white shadow-xl shadow-green-900/30 ring-4 ring-green-500/20 transition hover:-translate-y-0.5 hover:bg-whatsapp-hover motion-reduce:transform-none ${FOCO}`}
        >
          <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor">
            <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.1 5.1 0 0 0 1.1 2.7 11.6 11.6 0 0 0 4.4 3.9c1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z" />
          </svg>
          <span className="sr-only sm:not-sr-only">Escribinos por WhatsApp</span>
        </a>
      )}
    </div>
  )
}
