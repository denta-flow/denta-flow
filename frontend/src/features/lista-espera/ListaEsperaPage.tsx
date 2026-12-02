import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useSearchParams } from 'react-router-dom'
import {
  ariaDeError,
  CLASES_ACCION,
  CLASES_BOTON_PRIMARIO,
  CLASES_CONTROL,
  CLASES_ENCABEZADO_FIJO,
} from '../../components/formulario/estilos'
import { DialogoDeWhatsapp } from '../agenda/WhatsappDialogo'
import { fechaCorta, fechaDeInstante, horaEnConsultorio } from '../agenda/fechas'
import { PanelLayout } from '../auth/PanelLayout'
import { idDePacienteDe, obtenerFichaDePaciente } from '../pacientes/api'
import { usePrestaciones, useProfesionales } from '../recursos/api'
import {
  buscarPacientePorDni,
  mensajeErrorListaEspera,
  useCrearListaEspera,
  useDarDeBajaListaEspera,
  useListaEspera,
  useMensajeWhatsappDeOferta,
  type EntradaListaEspera,
  type EstadoListaEspera,
  type PacienteEncontrado,
} from './api'
import { EtiquetaDeListaEspera } from './EtiquetaDeListaEspera'
import {
  esquemaListaEspera,
  FRANJAS,
  horariosClinicos,
  VALORES_INICIALES,
  type DatosListaEspera,
} from './esquemaListaEspera'

const HORARIOS = horariosClinicos()
const CLASES_ERROR = 'text-sm text-red-800 dark:text-red-300'
const CLASES_ETIQUETA = 'text-sm font-medium text-texto'

function DialogoDeOferta({ entrada, alCerrar }: { entrada: EntradaListaEspera; alCerrar: () => void }) {
  const consulta = useMensajeWhatsappDeOferta(entrada.id)
  return <DialogoDeWhatsapp titulo={`WhatsApp — ${entrada.pacienteNombre}`} consulta={consulta} alCerrar={alCerrar} />
}

/**
 * Lista de espera (C-20; mejoras de C-27, spec lista-de-espera). Alta con React Hook Form + Zod: profesionales filtrados
 * por la prestación elegida, franja clínica con atajos y precarga del paciente por id (`?paciente=<id>`, design D2).
 * Explica la oferta automática por email y permite avisar por WhatsApp a quien tiene una oferta en curso.
 */
export function ListaEsperaPage() {
  const [parametros] = useSearchParams()
  const idPrecargado = idDePacienteDe(parametros.get('paciente'))

  const [filtroEstado, setFiltroEstado] = useState<EstadoListaEspera | ''>('')
  const consulta = useListaEspera(filtroEstado)
  const crear = useCrearListaEspera()
  const darDeBaja = useDarDeBajaListaEspera()
  const prestaciones = usePrestaciones()
  const profesionales = useProfesionales()

  const precarga = useQuery({
    queryKey: ['pacientes', 'ficha', idPrecargado],
    queryFn: () => obtenerFichaDePaciente(idPrecargado ?? 0),
    enabled: idPrecargado !== null,
    retry: false,
  })
  const [precargaDescartada, setPrecargaDescartada] = useState(false)

  const [dni, setDni] = useState('')
  const [pacienteBuscado, setPacienteBuscado] = useState<PacienteEncontrado | null>(null)
  const [errorDni, setErrorDni] = useState<string | null>(null)
  const [errorForm, setErrorForm] = useState<string | null>(null)
  const [aviso, setAviso] = useState('')
  const [ofertaAbierta, setOfertaAbierta] = useState<EntradaListaEspera | null>(null)

  const paciente: PacienteEncontrado | null =
    pacienteBuscado ??
    (!precargaDescartada && precarga.data !== undefined
      ? { id: precarga.data.id, dni: precarga.data.dni, nombre: precarga.data.nombre, apellido: precarga.data.apellido }
      : null)

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    control,
    formState: { errors },
  } = useForm<DatosListaEspera>({ resolver: zodResolver(esquemaListaEspera), defaultValues: VALORES_INICIALES })

  const prestacionId = useWatch({ control, name: 'prestacionId' })
  const profesionalId = useWatch({ control, name: 'profesionalId' })
  const horaDesde = useWatch({ control, name: 'horaDesde' })
  const horaHasta = useWatch({ control, name: 'horaHasta' })

  const profesionalesDeLaPrestacion = (profesionales.data ?? []).filter(
    (profesional) => profesional.activo && prestacionId !== '' && profesional.prestacionIds.includes(Number(prestacionId)),
  )

  // Si el profesional elegido no realiza la prestación nueva, vuelve a "Cualquier profesional".
  useEffect(() => {
    if (profesionalId !== '' && !profesionalesDeLaPrestacion.some((p) => String(p.id) === profesionalId)) {
      setValue('profesionalId', '')
    }
  }, [profesionalId, profesionalesDeLaPrestacion, setValue])

  async function manejarBuscarDni() {
    setErrorDni(null)
    setPacienteBuscado(null)
    setPrecargaDescartada(true)
    try {
      setPacienteBuscado(await buscarPacientePorDni(dni.trim()))
    } catch (err) {
      setErrorDni(mensajeErrorListaEspera(err))
    }
  }

  function elegirFranja(desde: string, hasta: string) {
    setValue('horaDesde', desde, { shouldValidate: desde !== '' })
    setValue('horaHasta', hasta, { shouldValidate: hasta !== '' })
  }

  function guardar(datos: DatosListaEspera) {
    setErrorForm(null)
    setAviso('')
    if (paciente === null) {
      setErrorForm('Buscá y seleccioná un paciente por DNI antes de guardar.')
      return
    }
    crear.mutate(
      {
        pacienteId: paciente.id,
        prestacionId: Number(datos.prestacionId),
        profesionalId: datos.profesionalId === '' ? null : Number(datos.profesionalId),
        fechaDesde: datos.fechaDesde,
        fechaHasta: datos.fechaHasta,
        horaDesde: datos.horaDesde === '' ? null : datos.horaDesde,
        horaHasta: datos.horaHasta === '' ? null : datos.horaHasta,
      },
      {
        onSuccess: () => {
          setPacienteBuscado(null)
          setPrecargaDescartada(true)
          setDni('')
          reset(VALORES_INICIALES)
          setAviso(`${paciente.nombre} ${paciente.apellido} quedó en la lista de espera.`)
        },
        onError: (err) => setErrorForm(mensajeErrorListaEspera(err)),
      },
    )
  }

  const franjaActiva = (desde: string, hasta: string) => horaDesde === desde && horaHasta === hasta

  return (
    <PanelLayout>
      <main className="mx-auto flex max-w-5xl flex-col gap-6 p-4 sm:p-6">
        <div className={`${CLASES_ENCABEZADO_FIJO} flex flex-wrap items-center justify-between gap-3`}>
          <h1 className="text-2xl font-bold tracking-tight text-texto sm:text-3xl">Lista de espera</h1>
          <label className="flex items-center gap-2 text-sm text-texto">
            <span>Estado</span>
            <select
              aria-label="Filtrar por estado"
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value as EstadoListaEspera | '')}
              className="rounded-md border border-borde bg-tarjeta px-3 py-1.5"
            >
              <option value="">Todos</option>
              <option value="activa">Activas</option>
              <option value="ofrecida">Ofrecidas</option>
              <option value="atendida">Atendidas</option>
              <option value="vencida">Vencidas</option>
            </select>
          </label>
        </div>

        <details className="group rounded-xl border border-marca-200 bg-marca-50/70 p-4 text-sm text-texto dark:border-turquesa/30 dark:bg-turquesa/10">
          <summary className="cursor-pointer font-semibold text-acento-fuerte marker:text-acento dark:text-turquesa">
            ¿Cómo funciona la oferta automática?
          </summary>
          <div className="mt-2 flex flex-col gap-1.5 leading-relaxed">
            <p>
              Cuando se cancela o se reprograma un turno compatible, el sistema busca las entradas activas que coinciden
              con la prestación, el profesional y la franja, y le envía solo al primer paciente un email con el enlace
              para aceptarlo.
            </p>
            <p>
              La entrada pasa a <strong>Ofrecida</strong> hasta que el paciente acepta o vence el plazo; si vence, el
              hueco vuelve a quedar libre. Si hace falta, podés avisarle por WhatsApp desde la entrada ofrecida.
            </p>
          </div>
        </details>

        <section className="rounded-2xl border border-borde bg-tarjeta p-4 shadow-sm">
          <h2 className="text-lg font-semibold text-texto">Agregar paciente a la lista</h2>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1 text-sm">
              <span className={CLASES_ETIQUETA}>DNI del paciente</span>
              <input
                type="text"
                value={dni}
                onChange={(e) => setDni(e.target.value)}
                placeholder="Ej. 30123456"
                className={CLASES_CONTROL}
              />
            </label>
            <button type="button" onClick={() => void manejarBuscarDni()} className={CLASES_ACCION}>
              Buscar paciente
            </button>
            {paciente !== null && (
              <p className="text-sm font-medium text-emerald-800 dark:text-emerald-200">
                Paciente: {paciente.nombre} {paciente.apellido} (DNI {paciente.dni})
              </p>
            )}
            {precarga.isError && !precargaDescartada && (
              <p role="alert" className={CLASES_ERROR}>
                No encontramos al paciente elegido. Buscalo por DNI.
              </p>
            )}
            {errorDni && (
              <p role="alert" className={CLASES_ERROR}>
                {errorDni}
              </p>
            )}
          </div>

          <form noValidate onSubmit={(e) => void handleSubmit(guardar)(e)} className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <label htmlFor="le-prestacion" className={CLASES_ETIQUETA}>
                Prestación
              </label>
              <select
                id="le-prestacion"
                className={CLASES_CONTROL}
                {...ariaDeError('le-prestacion', errors.prestacionId?.message)}
                {...register('prestacionId')}
              >
                <option value="">Elegí una prestación</option>
                {(prestaciones.data ?? [])
                  .filter((p) => p.activa)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre}
                    </option>
                  ))}
              </select>
              {errors.prestacionId?.message && (
                <p id="le-prestacion-error" className={CLASES_ERROR}>
                  {errors.prestacionId.message}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="le-profesional" className={CLASES_ETIQUETA}>
                Profesional
              </label>
              <select id="le-profesional" className={CLASES_CONTROL} {...register('profesionalId')}>
                <option value="">Cualquier profesional</option>
                {profesionalesDeLaPrestacion.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre} {p.apellido}
                  </option>
                ))}
              </select>
              <p className="text-xs text-texto-suave">Solo aparecen quienes realizan la prestación elegida.</p>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="le-fecha-desde" className={CLASES_ETIQUETA}>
                Fecha desde
              </label>
              <input
                id="le-fecha-desde"
                type="date"
                className={CLASES_CONTROL}
                {...ariaDeError('le-fecha-desde', errors.fechaDesde?.message)}
                {...register('fechaDesde')}
              />
              {errors.fechaDesde?.message && (
                <p id="le-fecha-desde-error" className={CLASES_ERROR}>
                  {errors.fechaDesde.message}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="le-fecha-hasta" className={CLASES_ETIQUETA}>
                Fecha hasta
              </label>
              <input
                id="le-fecha-hasta"
                type="date"
                className={CLASES_CONTROL}
                {...ariaDeError('le-fecha-hasta', errors.fechaHasta?.message)}
                {...register('fechaHasta')}
              />
              {errors.fechaHasta?.message && (
                <p id="le-fecha-hasta-error" className={CLASES_ERROR}>
                  {errors.fechaHasta.message}
                </p>
              )}
            </div>

            <fieldset className="flex flex-col gap-3 rounded-xl border border-borde p-3 sm:col-span-2">
              <legend className="px-1 text-sm font-semibold text-texto">Franja horaria (opcional)</legend>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Atajos de franja">
                {[
                  { texto: 'Todo el día', desde: '', hasta: '' },
                  { texto: 'Mañana (09:00–13:00)', desde: FRANJAS.manana.desde, hasta: FRANJAS.manana.hasta },
                  { texto: 'Tarde (14:00–18:00)', desde: FRANJAS.tarde.desde, hasta: FRANJAS.tarde.hasta },
                ].map((franja) => {
                  const activa = franjaActiva(franja.desde, franja.hasta)
                  return (
                    <button
                      key={franja.texto}
                      type="button"
                      aria-pressed={activa}
                      onClick={() => elegirFranja(franja.desde, franja.hasta)}
                      className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-foco ${
                        activa
                          ? 'border-marca-700 bg-marca-700 text-white dark:border-turquesa dark:bg-turquesa dark:text-medianoche'
                          : 'border-borde bg-tarjeta text-texto hover:border-acento hover:bg-tarjeta-hover'
                      }`}
                    >
                      {franja.texto}
                    </button>
                  )
                })}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor="le-hora-desde" className={CLASES_ETIQUETA}>
                    Hora desde
                  </label>
                  <select
                    id="le-hora-desde"
                    className={CLASES_CONTROL}
                    {...ariaDeError('le-hora-desde', errors.horaDesde?.message)}
                    {...register('horaDesde')}
                  >
                    <option value="">Sin franja</option>
                    {HORARIOS.map((hora) => (
                      <option key={hora} value={hora}>
                        {hora}
                      </option>
                    ))}
                  </select>
                  {errors.horaDesde?.message && (
                    <p id="le-hora-desde-error" className={CLASES_ERROR}>
                      {errors.horaDesde.message}
                    </p>
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="le-hora-hasta" className={CLASES_ETIQUETA}>
                    Hora hasta
                  </label>
                  <select
                    id="le-hora-hasta"
                    className={CLASES_CONTROL}
                    {...ariaDeError('le-hora-hasta', errors.horaHasta?.message)}
                    {...register('horaHasta')}
                  >
                    <option value="">Sin franja</option>
                    {HORARIOS.map((hora) => (
                      <option key={hora} value={hora}>
                        {hora}
                      </option>
                    ))}
                  </select>
                  {errors.horaHasta?.message && (
                    <p id="le-hora-hasta-error" className={CLASES_ERROR}>
                      {errors.horaHasta.message}
                    </p>
                  )}
                </div>
              </div>
            </fieldset>

            <div className="flex items-end sm:col-span-2">
              <button type="submit" disabled={crear.isPending} className={CLASES_BOTON_PRIMARIO}>
                {crear.isPending ? 'Guardando...' : 'Agregar a lista de espera'}
              </button>
            </div>
          </form>

          {errorForm && (
            <p role="alert" className={`mt-3 ${CLASES_ERROR}`}>
              {errorForm}
            </p>
          )}
          <p role="status" className="mt-3 text-sm font-medium text-emerald-800 dark:text-emerald-200">
            {aviso}
          </p>
        </section>

        <section className="rounded-2xl border border-borde bg-tarjeta p-4 shadow-sm">
          {consulta.isLoading && <p className="text-texto-suave">Cargando lista de espera...</p>}
          {consulta.isError && (
            <p role="alert" className={CLASES_ERROR}>
              {mensajeErrorListaEspera(consulta.error)}
            </p>
          )}
          {consulta.data && consulta.data.length === 0 && (
            <p className="text-texto-suave">No hay entradas en la lista de espera.</p>
          )}
          {consulta.data && consulta.data.length > 0 && (
            <ul className="divide-y divide-borde">
              {consulta.data.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-semibold text-texto">
                      {item.pacienteNombre} — {item.prestacionNombre}
                    </p>
                    <p className="text-sm text-texto-suave">
                      {item.profesionalNombre ?? 'Cualquier profesional'} · {item.fechaDesde} a {item.fechaHasta}
                      {item.horaDesde && item.horaHasta
                        ? ` (${item.horaDesde.slice(0, 5)} a ${item.horaHasta.slice(0, 5)})`
                        : ' (todo el día)'}
                    </p>
                    {item.estado === 'ofrecida' && item.inicioOfrecido !== null && (
                      <p className="text-sm text-texto">
                        Ofrecido: {fechaCorta(fechaDeInstante(item.inicioOfrecido))} a las{' '}
                        {horaEnConsultorio(item.inicioOfrecido)}
                        {item.ofrecidaHasta !== null &&
                          ` · vence ${fechaCorta(fechaDeInstante(item.ofrecidaHasta))} a las ${horaEnConsultorio(item.ofrecidaHasta)}`}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <EtiquetaDeListaEspera estado={item.estado} />
                    {item.estado === 'ofrecida' && (
                      <button
                        type="button"
                        aria-label={`WhatsApp a ${item.pacienteNombre} por la oferta`}
                        onClick={() => setOfertaAbierta(item)}
                        className="rounded-lg border border-emerald-700 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-900 hover:bg-emerald-700 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-foco dark:border-emerald-400 dark:bg-emerald-400/10 dark:text-emerald-200 dark:hover:bg-emerald-400 dark:hover:text-medianoche"
                      >
                        WhatsApp
                      </button>
                    )}
                    {item.estado === 'activa' && (
                      <button
                        type="button"
                        onClick={() => darDeBaja.mutate(item.id)}
                        className="rounded-md border border-rose-300 px-2.5 py-1 text-xs font-medium text-rose-800 hover:bg-rose-50 dark:border-rose-400/60 dark:text-rose-200 dark:hover:bg-rose-400/15"
                      >
                        Dar de baja
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>

      {ofertaAbierta !== null && <DialogoDeOferta entrada={ofertaAbierta} alCerrar={() => setOfertaAbierta(null)} />}
    </PanelLayout>
  )
}
