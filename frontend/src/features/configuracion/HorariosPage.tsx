import { useState } from 'react'
import { AvisoDeExito, MensajeDeErrorBanner } from '../../components/badge/BannerDeAviso'
import { EstadoBadge } from '../../components/badge/EstadoBadge'
import { Campo } from '../../components/formulario/Campo'
import {
  CLASES_ACCION,
  CLASES_BOTON_PRIMARIO,
  CLASES_CONTROL,
  CLASES_ENCABEZADO_FIJO,
  CLASES_TARJETA_MARCA,
} from '../../components/formulario/estilos'
import { fechaCorta, fechaDeInstante, horaEnConsultorio, hoyEnConsultorio, sumarDias } from '../agenda/fechas'
import { PanelLayout } from '../auth/PanelLayout'
import { useProfesionales, useSillones, type Profesional, type Sillon } from '../recursos/api'
import { AlertaTurnosAfectados } from './AlertaTurnosAfectados'
import {
  DIAS_SEMANA,
  NOMBRES_DE_AMBITO,
  NOMBRES_DE_DIA,
  NOMBRES_DE_MOTIVO,
  useBloqueos,
  useHorarios,
  type Bloqueo,
  type Horario,
  type ResultadoBloqueo,
} from './api'
import { FormularioBloqueo } from './FormularioBloqueo'
import { FormularioFranja } from './FormularioFranja'
import { horarioPorDia } from './esquemas'
import { ResumenSemanal } from './ResumenSemanal'

type Edicion = { franja?: Horario } | null

/** Días que abarca el listado de próximos bloqueos. */
const DIAS_DE_BLOQUEOS = 90

/**
 * Horarios y bloqueos del consultorio (C-26, spec configuracion-clinica-ui, design D5). Solo para el administrador:
 * la ruta lo exige y el backend vuelve a verificarlo en cada endpoint (`@SoloAdministrador`).
 */
export function HorariosPage() {
  const profesionales = useProfesionales()
  const sillones = useSillones()
  const activos = (profesionales.data ?? []).filter((profesional) => profesional.activo)
  const [elegido, setElegido] = useState<number | null>(null)
  const profesionalId = elegido ?? activos[0]?.id ?? null
  const profesional = activos.find((p) => p.id === profesionalId)
  const [aviso, setAviso] = useState('')
  const [resultado, setResultado] = useState<ResultadoBloqueo | null>(null)

  function alRegistrarBloqueo(nuevo: ResultadoBloqueo) {
    setResultado(nuevo)
    setAviso(
      nuevo.turnosAfectados.length === 0
        ? 'Bloqueo registrado. No hay turnos activos en esa franja.'
        : 'Bloqueo registrado. Revisá los turnos afectados.',
    )
  }

  return (
    <PanelLayout>
      <main className="mx-auto flex max-w-6xl flex-col gap-6 p-4 sm:p-6">
        <div className={CLASES_ENCABEZADO_FIJO}>
          <h1 className="text-2xl font-bold tracking-tight text-texto sm:text-3xl">Horarios y bloqueos</h1>
          <p className="text-texto-suave">
            Franjas semanales de atención de cada profesional y días sin atención del consultorio.
          </p>
        </div>
        <AvisoDeExito mensaje={aviso} />
        {profesionales.isError && <MensajeDeErrorBanner>No pudimos cargar los profesionales.</MensajeDeErrorBanner>}

        <section aria-labelledby="titulo-horario" className={`${CLASES_TARJETA_MARCA} flex flex-col gap-4 p-5`}>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 id="titulo-horario" className="text-lg font-bold text-texto">
              Horario semanal
            </h2>
            {activos.length > 0 && (
              <div className="flex flex-wrap items-end gap-3">
                <Campo id="horario-profesional" etiqueta="Profesional">
                  <select
                    id="horario-profesional"
                    className={CLASES_CONTROL}
                    value={profesionalId ?? ''}
                    onChange={(evento) => setElegido(Number(evento.target.value))}
                  >
                    {activos.map((opcion) => (
                      <option key={opcion.id} value={opcion.id}>
                        {opcion.nombre} {opcion.apellido}
                      </option>
                    ))}
                  </select>
                </Campo>
              </div>
            )}
          </div>
          {profesionales.isSuccess && activos.length === 0 && (
            <p className="text-texto-suave">No hay profesionales activos. Dalos de alta en Recursos.</p>
          )}
          {profesional !== undefined && (
            <HorarioSemanal key={profesional.id} profesional={profesional} alGuardar={setAviso} />
          )}
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          <FormularioBloqueo
            profesionales={activos}
            sillones={(sillones.data ?? []).filter((sillon) => sillon.activo)}
            alRegistrar={alRegistrarBloqueo}
          />
          <div className="flex flex-col gap-6">
            {resultado !== null && resultado.turnosAfectados.length > 0 && (
              <AlertaTurnosAfectados
                turnos={resultado.turnosAfectados}
                profesionales={profesionales.data ?? []}
                sillones={sillones.data ?? []}
              />
            )}
            <ProximosBloqueos profesionales={profesionales.data ?? []} sillones={sillones.data ?? []} />
          </div>
        </div>
      </main>
    </PanelLayout>
  )
}

function HorarioSemanal({ profesional, alGuardar }: { profesional: Profesional; alGuardar: (aviso: string) => void }) {
  const horarios = useHorarios(profesional.id)
  const [edicion, setEdicion] = useState<Edicion>(null)
  const nombre = `${profesional.nombre} ${profesional.apellido}`

  if (horarios.isError) {
    return <MensajeDeErrorBanner>No pudimos cargar el horario de {nombre}.</MensajeDeErrorBanner>
  }
  if (horarios.data === undefined) {
    return <p className="text-texto-suave">Cargando el horario…</p>
  }
  const porDia = horarioPorDia(horarios.data)

  return (
    <>
      <ResumenSemanal horarios={horarios.data} nombre={nombre} />
      <ul aria-label={`Horario semanal de ${nombre}`} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {DIAS_SEMANA.map((dia) => (
          <li key={dia} className="flex flex-col gap-2 rounded-xl border border-borde bg-tarjeta-suave p-3">
            <h3 className="font-semibold text-texto">{NOMBRES_DE_DIA[dia]}</h3>
            {porDia[dia].length === 0 ? (
              <EstadoBadge tono="gris" className="self-start">
                Sin atención
              </EstadoBadge>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {porDia[dia].map((franja) => (
                  <li key={franja.id}>
                    <button
                      type="button"
                      aria-label={`Editar franja del ${NOMBRES_DE_DIA[dia].toLowerCase()} ${franja.inicio}–${franja.fin}`}
                      onClick={() => setEdicion({ franja })}
                      className={`${CLASES_ACCION} rounded-full font-mono tabular-nums`}
                    >
                      {franja.inicio}–{franja.fin}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-texto-suave">Tocá una franja para editarla. Las horas son del consultorio.</p>
        <button type="button" onClick={() => setEdicion({})} className={CLASES_BOTON_PRIMARIO}>
          Agregar franja
        </button>
      </div>
      {edicion !== null && (
        <FormularioFranja
          profesionalId={profesional.id}
          franja={edicion.franja}
          alCerrar={() => setEdicion(null)}
          alTerminar={(mensaje) => {
            setEdicion(null)
            alGuardar(mensaje)
          }}
        />
      )}
    </>
  )
}

function ProximosBloqueos({ profesionales, sillones }: { profesionales: Profesional[]; sillones: Sillon[] }) {
  const hoy = hoyEnConsultorio()
  const bloqueos = useBloqueos(`${hoy}T00:00:00-03:00`, `${sumarDias(hoy, DIAS_DE_BLOQUEOS)}T00:00:00-03:00`)

  function destino(bloqueo: Bloqueo): string {
    if (bloqueo.ambito === 'PROFESIONAL') {
      const profesional = profesionales.find((p) => p.id === bloqueo.profesionalId)
      return profesional === undefined ? 'Profesional' : `${profesional.nombre} ${profesional.apellido}`
    }
    if (bloqueo.ambito === 'SILLON') {
      return sillones.find((s) => s.id === bloqueo.sillonId)?.nombre ?? 'Sillón'
    }
    return NOMBRES_DE_AMBITO.CONSULTORIO
  }

  return (
    <section aria-labelledby="titulo-proximos-bloqueos" className={`${CLASES_TARJETA_MARCA} flex flex-col gap-3 p-5`}>
      <h2 id="titulo-proximos-bloqueos" className="text-lg font-bold text-texto">
        Próximos bloqueos
      </h2>
      {bloqueos.isError && <MensajeDeErrorBanner>No pudimos cargar los bloqueos.</MensajeDeErrorBanner>}
      {bloqueos.data !== undefined && bloqueos.data.length === 0 && (
        <p className="text-texto-suave">No hay bloqueos en los próximos {DIAS_DE_BLOQUEOS} días.</p>
      )}
      {bloqueos.data !== undefined && bloqueos.data.length > 0 && (
        <ul className="flex flex-col gap-2">
          {bloqueos.data.map((bloqueo) => (
            <li key={bloqueo.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-borde px-3 py-2 text-sm">
              <EstadoBadge tono={bloqueo.motivo === 'FERIADO' ? 'violeta' : 'ambar'}>
                {NOMBRES_DE_MOTIVO[bloqueo.motivo]}
              </EstadoBadge>
              <span className="font-semibold text-texto">{destino(bloqueo)}</span>
              <span className="text-texto-suave">
                {fechaCorta(fechaDeInstante(bloqueo.inicio))} {horaEnConsultorio(bloqueo.inicio)} →{' '}
                {fechaCorta(fechaDeInstante(bloqueo.fin))} {horaEnConsultorio(bloqueo.fin)}
              </span>
              {bloqueo.detalle !== null && <span className="text-texto-suave">· {bloqueo.detalle}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
