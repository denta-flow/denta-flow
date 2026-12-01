import { Link } from 'react-router-dom'
import { Isotipo, Logo } from '../components/marca/Isotipo'
import { useSesion } from '../features/auth/contextoSesion'
import { useContacto, usePrestacionesPublicas } from '../features/reserva/reservaApi'
import { enlaceWhatsapp, horarioDeAtencion, whatsappDelConsultorio } from '../lib/consultorio'

const FOCO = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-700 focus-visible:ring-offset-2'

const PASOS = [
  { titulo: 'Elegís la prestación', texto: 'Cada una muestra cuánto dura el turno.' },
  { titulo: 'Elegís profesional, día y hora', texto: 'Solo ves horarios realmente libres.' },
  { titulo: 'Dejás tus datos y listo', texto: 'Te llega un email para confirmar, cancelar o reprogramar.' },
]

const BENEFICIOS = ['Las 24 horas, sin llamar', 'Sin crear una cuenta', 'Tus datos protegidos (Ley 25.326)']

function Prestaciones() {
  const prestaciones = usePrestacionesPublicas()

  if (prestaciones.isPending) {
    return <p className="text-slate-700">Cargando las prestaciones…</p>
  }
  if (prestaciones.isError || prestaciones.data.length === 0) {
    return <p className="text-slate-700">Elegí la prestación al reservar tu turno.</p>
  }
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {prestaciones.data.map((prestacion) => (
        <li key={prestacion.id} className="flex items-start gap-3 rounded-xl border border-borde bg-white p-4 shadow-sm">
          <span aria-hidden="true" className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-marca-50 text-marca-700">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M8.5 4C6.5 4 5 5.6 5 7.8c0 3.4 1.6 4.6 2 9.2.2 1.9.8 3 1.8 3 1.6 0 1.4-4.8 3.2-4.8s1.6 4.8 3.2 4.8c1 0 1.6-1.1 1.8-3 .4-4.6 2-5.8 2-9.2C19 5.6 17.5 4 15.5 4c-1.6 0-2.2.8-3.5.8S10.1 4 8.5 4Z" />
            </svg>
          </span>
          <div className="flex flex-col">
            <h3 className="font-semibold text-texto">{prestacion.nombre}</h3>
            <p className="text-sm text-slate-700">{prestacion.duracionMinutos} min</p>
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
    <div className="flex min-h-screen flex-col bg-white">
      <header className="border-b border-borde">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Logo />
          <span className="text-sm font-medium text-slate-700">Turnos online</span>
        </div>
      </header>

      <main className="flex-1">
        <section className="bg-linear-to-b from-superficie-marca to-white">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:py-20">
            <div className="flex flex-col gap-4">
              <p className="text-sm font-semibold tracking-wide text-marca-700 uppercase">Consultorio odontológico</p>
              <h1 className="text-4xl font-bold tracking-tight text-texto sm:text-5xl">DentaFlow</h1>
              <p className="text-lg text-slate-700">
                Turnos online para tu consultorio odontológico. Reservá en minutos, elegí el horario que te queda cómodo y
                recibí la confirmación por email.
              </p>
              <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                <Link
                  to="/reservar"
                  className={`inline-flex min-h-11 items-center justify-center rounded-lg bg-marca-700 px-5 py-2.5 text-center font-semibold text-white shadow-sm hover:bg-marca-800 ${FOCO}`}
                >
                  Reservar un turno
                </Link>
                <Link
                  to={usuario === null ? '/ingresar' : '/panel'}
                  className={`inline-flex min-h-11 items-center justify-center rounded-lg border border-marca-700 bg-white px-5 py-2.5 font-semibold text-marca-700 hover:bg-marca-50 ${FOCO}`}
                >
                  {usuario === null ? 'Ingreso del personal' : 'Ir al panel'}
                </Link>
              </div>
              <p className="text-base text-slate-700">
                ¿Primera vez?{' '}
                <Link
                  to="/manual"
                  className={`rounded-sm font-semibold text-marca-700 underline underline-offset-2 hover:text-marca-800 ${FOCO}`}
                >
                  Manual de uso
                </Link>
              </p>
              <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-700">
                {BENEFICIOS.map((beneficio) => (
                  <li key={beneficio} className="inline-flex items-center gap-1.5">
                    <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4 text-marca-700" fill="currentColor">
                      <path d="M8 13.2 4.8 10l-1.1 1.1L8 15.4l8.3-8.3-1.1-1.1L8 13.2Z" />
                    </svg>
                    {beneficio}
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative rounded-2xl border border-borde bg-white p-6 shadow-lg">
              <Isotipo className="absolute -top-5 -right-5 h-12 w-12 rounded-xl shadow-md" />
              <h2 className="text-lg font-semibold text-texto">Reservar es así de simple</h2>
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
                      <p className="text-sm text-slate-700">{paso.texto}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section aria-labelledby="titulo-prestaciones" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <h2 id="titulo-prestaciones" className="text-2xl font-bold text-texto">
              Nuestras prestaciones
            </h2>
            <Link
              to="/reservar"
              className={`rounded-sm font-semibold text-marca-700 underline underline-offset-2 hover:text-marca-800 ${FOCO}`}
            >
              Ver horarios disponibles
            </Link>
          </div>
          <Prestaciones />
        </section>

        <section aria-labelledby="titulo-horarios" className="border-t border-borde bg-superficie">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 py-12 sm:px-6 md:grid-cols-2">
            <h2 id="titulo-horarios" className="text-2xl font-bold text-texto md:col-span-2">
              Horarios y contacto
            </h2>
            <div className="rounded-xl border border-borde bg-white p-5">
              <h3 className="font-semibold text-texto">Horario de atención</h3>
              <p className="mt-1 text-slate-700">{horarioDeAtencion()}</p>
              <p className="mt-2 text-sm text-slate-600">La reserva online funciona las 24 horas.</p>
            </div>
            <div className="rounded-xl border border-borde bg-white p-5">
              <h3 className="font-semibold text-texto">Contacto</h3>
              <div className="mt-1">
                <Contacto />
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-borde bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-sm text-slate-600 sm:px-6">
          <span>DentaFlow · Turnos online para consultorios odontológicos</span>
          <span>Tus datos se tratan según la Ley 25.326.</span>
        </div>
      </footer>

      {whatsapp !== null && (
        <a
          href={enlaceWhatsapp(whatsapp, 'Hola, quiero hacer una consulta sobre un turno.')}
          target="_blank"
          rel="noopener noreferrer"
          className={`fixed right-4 bottom-4 z-40 inline-flex min-h-12 items-center gap-2 rounded-full bg-green-700 px-4 py-3 font-semibold text-white shadow-lg hover:bg-green-800 ${FOCO}`}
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
