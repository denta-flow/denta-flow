import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useSearchParams } from 'react-router-dom'
import { BotonVolverArriba } from '../../components/marca/BotonVolverArriba'
import { CabeceraPublica } from '../../components/marca/CabeceraPublica'
import { esquemaDatosReserva, type DatosReserva, type DatosReservaEnFormulario } from './esquemasReserva'
import { horaDe } from './fechasDelConsultorio'
import { PasoConfirmacion } from './PasoConfirmacion'
import { PasoDatos } from './PasoDatos'
import { PasoHorario } from './PasoHorario'
import { PasoPrestacion } from './PasoPrestacion'
import { PasoProfesional } from './PasoProfesional'
import { ProgresoDeReserva, type PasoDeReserva } from './ProgresoDeReserva'
import { ResumenElegido } from './ResumenElegido'
import {
  motivoDelRechazo,
  useReservar,
  type HuecoPublico,
  type PrestacionPublica,
  type ProfesionalPublico,
  type ReservaConfirmada,
  usePrestacionesPublicas,
} from './reservaApi'

type Paso = PasoDeReserva

const CAMPOS_DEL_FORMULARIO = ['dni', 'nombre', 'apellido', 'telefono', 'email', 'aceptaAvisoPrivacidad'] as const
type CampoDelFormulario = (typeof CAMPOS_DEL_FORMULARIO)[number]

function esCampoDelFormulario(campo: string): campo is CampoDelFormulario {
  return (CAMPOS_DEL_FORMULARIO as readonly string[]).includes(campo)
}

/**
 * Reserva online pública (US-010, Flujo 1, C-16 design D6): prestación → profesional o cualquiera → día y
 * horario → datos y aviso → confirmación. Mobile-first y accesible; lo elegido y los datos se conservan al volver
 * y cuando el horario fue tomado por otra reserva. C-25: los sub-pasos se agrupan en tres pasos visuales con barra de
 * progreso (design D5), sin cambiar el flujo.
 */
export function ReservaPage() {
  const [paso, setPaso] = useState<Paso>('prestacion')
  const [prestacion, setPrestacion] = useState<PrestacionPublica | null>(null)
  const [profesional, setProfesional] = useState<ProfesionalPublico | null | undefined>(undefined)
  const [fecha, setFecha] = useState<string | null>(null)
  const [hueco, setHueco] = useState<HuecoPublico | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [reserva, setReserva] = useState<ReservaConfirmada | null>(null)
  // C-26: Aura puede abrir la reserva con la prestación ya elegida (`?prestacion=<id>`). Se aplica una sola vez,
  // cuando llega el catálogo; si el id no existe, la reserva arranca en el primer paso como siempre.
  const [parametros] = useSearchParams()
  const [preelegida, setPreelegida] = useState<number | null>(() => Number(parametros.get('prestacion')) || null)
  const catalogo = usePrestacionesPublicas()
  if (preelegida !== null && catalogo.data !== undefined) {
    const encontrada = catalogo.data.find((opcion) => opcion.id === preelegida)
    setPreelegida(null)
    if (encontrada !== undefined) {
      setPrestacion(encontrada)
      setPaso('profesional')
    }
  }
  if (preelegida !== null && catalogo.isError) {
    setPreelegida(null)
  }

  const formulario = useForm<DatosReservaEnFormulario, unknown, DatosReserva>({
    resolver: zodResolver(esquemaDatosReserva),
    defaultValues: { dni: '', nombre: '', apellido: '', telefono: '', email: '', aceptaAvisoPrivacidad: false },
  })
  const reservar = useReservar()

  /** "Reservar otro turno" (C-25): vuelve al primer paso con todo limpio. */
  function reservarOtro() {
    setPrestacion(null)
    setProfesional(undefined)
    setFecha(null)
    setHueco(null)
    setReserva(null)
    formulario.reset()
    irA('prestacion')
    window.scrollTo({ top: 0 })
  }

  function irA(siguiente: Paso) {
    setAviso(null)
    setPaso(siguiente)
  }

  const enviar = formulario.handleSubmit(async (datos) => {
    if (prestacion === null || hueco === null) {
      return
    }
    setAviso(null)
    try {
      const confirmada = await reservar.mutateAsync({
        prestacionId: prestacion.id,
        profesionalId: profesional?.id ?? null,
        inicio: hueco.inicio,
        paciente: {
          dni: datos.dni,
          nombre: datos.nombre,
          apellido: datos.apellido,
          telefono: datos.telefono,
          email: datos.email,
        },
        aceptaAvisoPrivacidad: datos.aceptaAvisoPrivacidad,
      })
      setReserva(confirmada)
      setPaso('confirmacion')
    } catch (error) {
      const rechazo = motivoDelRechazo(error)
      if (rechazo.motivo === 'horario-tomado') {
        setHueco(null)
        setPaso('horario')
        setAviso(rechazo.mensaje)
        return
      }
      const campos = Object.entries(rechazo.campos)
        .map(([campo, mensaje]) => [campo.split('.').at(-1) ?? campo, mensaje] as const)
        .filter(([campo]) => esCampoDelFormulario(campo))
      campos.forEach(([campo, mensaje], i) =>
        formulario.setError(campo as CampoDelFormulario, { message: mensaje }, { shouldFocus: i === 0 }),
      )
      if (campos.length === 0) {
        setAviso(rechazo.mensaje)
      }
    }
  })

  const resumen =
    prestacion !== null && hueco !== null
      ? `${prestacion.nombre} · ${hueco.inicio.slice(8, 10)}/${hueco.inicio.slice(5, 7)} a las ${horaDe(hueco.inicio)} · ${
          profesional ? `${profesional.nombre} ${profesional.apellido}` : 'Cualquier profesional'
        }`
      : ''

  return (
    <div className="min-h-screen bg-superficie">
      <CabeceraPublica noImprimir>
        <div className="mx-auto max-w-xl px-4 pb-3 sm:px-6">
          <ProgresoDeReserva paso={paso} enCabecera />
        </div>
      </CabeceraPublica>
    <main className="mx-auto flex w-full max-w-xl flex-col gap-5 p-4 sm:p-6">
      <h1 className="text-3xl font-bold tracking-tight text-texto">Reservá tu turno</h1>
      <div className="tarjeta-marca rounded-2xl border border-borde bg-tarjeta p-5 shadow-[0_1px_2px_rgba(15,23,42,0.06),0_12px_32px_-16px_rgba(15,23,42,0.25)] sm:p-7 dark:shadow-[0_12px_40px_-16px_rgba(0,0,0,0.7)]">
      {paso === 'prestacion' && (
        <PasoPrestacion
          elegida={prestacion}
          alElegir={(elegida) => {
            if (elegida.id !== prestacion?.id) {
              setProfesional(undefined)
              setFecha(null)
              setHueco(null)
            }
            setPrestacion(elegida)
            irA('profesional')
          }}
        />
      )}
      {(paso === 'profesional' || paso === 'horario') && prestacion !== null && (
        <div className="mb-4">
          <ResumenElegido>{`${prestacion.nombre} · ${prestacion.duracionMinutos} min`}</ResumenElegido>
        </div>
      )}
      {paso === 'profesional' && prestacion !== null && (
        <PasoProfesional
          prestacionId={prestacion.id}
          elegido={profesional}
          alElegir={(elegido) => {
            if (elegido?.id !== profesional?.id || profesional === undefined) {
              setHueco(null)
            }
            setProfesional(elegido)
            irA('horario')
          }}
          alVolver={() => irA('prestacion')}
        />
      )}
      {paso === 'horario' && prestacion !== null && (
        <PasoHorario
          prestacionId={prestacion.id}
          profesionalId={profesional?.id ?? null}
          fecha={fecha}
          hueco={hueco}
          aviso={aviso}
          alElegirFecha={(elegida) => {
            setFecha(elegida)
            setHueco(null)
          }}
          alElegirHueco={(elegido) => {
            setHueco(elegido)
            irA('datos')
          }}
          alVolver={() => irA('profesional')}
        />
      )}
      {paso === 'datos' && (
        <PasoDatos
          formulario={formulario}
          resumen={resumen}
          aviso={aviso}
          enviando={formulario.formState.isSubmitting || reservar.isPending}
          alEnviar={(evento) => void enviar(evento)}
          alVolver={() => irA('horario')}
        />
      )}
      {paso === 'confirmacion' && reserva !== null && <PasoConfirmacion reserva={reserva} alReservarOtro={reservarOtro} />}
      </div>
    </main>
    <BotonVolverArriba />
    </div>
  )
}
