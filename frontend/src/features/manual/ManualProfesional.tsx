import { CAPTURAS } from './capturas'
import { Boton, FuncionDelManual, SeccionDelManual } from './piezas'

/** Sección #profesional: su agenda del día, la asistencia de sus pacientes y su ausentismo. */
export function ManualProfesional() {
  return (
    <SeccionDelManual
      id="profesional"
      titulo="Profesional"
      resumen="Cada profesional ingresa con su propio usuario y ve solo lo suyo."
    >
      <FuncionDelManual
        titulo="Consultar Mi agenda del día"
        capturas={[CAPTURAS.miAgenda]}
        pasos={[
          <>
            Ingresá desde <Boton>Ingreso del personal</Boton> con tu email y contraseña (por ejemplo,
            valeria.blanco@example.com).
          </>,
          <>
            Abrí <Boton>Agenda</Boton>: la pantalla se llama <Boton>Mi agenda</Boton> y muestra solo tus turnos.
          </>,
          <>
            Cambiá entre <Boton>Día</Boton> y <Boton>Semana</Boton>, o filtrá por sillón y estado, igual que recepción.
          </>,
        ]}
      />

      <FuncionDelManual
        titulo="Registrar la asistencia de tus pacientes"
        pasos={[
          <>
            Cuando empieza el turno, tocá <Boton>Asistió</Boton> o <Boton>Ausente</Boton>.
          </>,
          <>
            Si el paciente avisó antes, tocá <Boton>Ausente con aviso</Boton>.
          </>,
        ]}
      >
        <p className="text-base text-slate-800">Solo podés registrar la asistencia de tus propios turnos.</p>
      </FuncionDelManual>

      <FuncionDelManual
        titulo="Consultar Mi ausentismo"
        pasos={[
          <>
            Abrí <Boton>Ausentismo</Boton>: ves tus propias tasas de ausencia por día de la semana y por franja horaria.
          </>,
          <>
            En <Boton>Recursos</Boton> podés consultar los profesionales, sillones y prestaciones del consultorio (sin
            editarlos).
          </>,
        ]}
      />
    </SeccionDelManual>
  )
}
