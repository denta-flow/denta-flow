import { CAPTURAS } from './capturas'
import { Boton, FuncionDelManual, Nota, SeccionDelManual } from './piezas'

/** Sección #recepcion: agenda, carga de turnos y sobreturnos, asistencia, WhatsApp, lista de espera y ausentismo. */
export function ManualRecepcion() {
  return (
    <SeccionDelManual
      id="recepcion"
      titulo="Recepción"
      resumen="Recepción organiza el día: mira la agenda, carga turnos, registra quién vino y recuerda los turnos que siguen sin confirmar."
    >
      <FuncionDelManual
        titulo="Ingresar al panel"
        pasos={[
          <>
            En la portada tocá <Boton>Ingreso del personal</Boton>.
          </>,
          <>
            Escribí el email y la contraseña que te dio el administrador (por ejemplo, recepcion@example.com) y tocá{' '}
            <Boton>Ingresar</Boton>.
          </>,
          <>
            Usá el menú de arriba para moverte entre <Boton>Agenda</Boton>, <Boton>Lista de espera</Boton>,{' '}
            <Boton>Ausentismo</Boton>, <Boton>Recursos</Boton> y este <Boton>Manual</Boton>. Al terminar, tocá{' '}
            <Boton>Cerrar sesión</Boton>.
          </>,
        ]}
      />

      <FuncionDelManual
        titulo="Consultar la agenda"
        capturas={[CAPTURAS.agendaDia, CAPTURAS.agendaSemana]}
        pasos={[
          <>
            Abrí <Boton>Agenda</Boton>. Elegí la vista <Boton>Día</Boton> para ver un día en detalle o{' '}
            <Boton>Semana</Boton> para ver la semana completa.
          </>,
          <>
            Movete con <Boton>Día anterior</Boton>, <Boton>Hoy</Boton> y <Boton>Día siguiente</Boton> (en la vista
            semanal, <Boton>Semana anterior</Boton> y <Boton>Semana siguiente</Boton>).
          </>,
          <>
            Filtrá por profesional, por sillón o por estado. <Boton>Limpiar filtros</Boton> vuelve a mostrar todo.
          </>,
          <>Cada turno muestra la hora, el paciente, la prestación, el profesional, el sillón y su estado.</>,
        ]}
      >
        <Nota>
          un turno con la marca <Boton>Sin confirmar: se reenvió el aviso</Boton> es uno cuyo paciente no confirmó ni
          después del segundo email. Conviene contactarlo por WhatsApp o por teléfono.
        </Nota>
      </FuncionDelManual>

      <FuncionDelManual
        titulo="Cargar un turno"
        capturas={[CAPTURAS.cargaTurno]}
        pasos={[
          <>
            En la agenda tocá <Boton>Nuevo turno</Boton>.
          </>,
          <>
            Escribí el DNI del paciente y tocá <Boton>Buscar paciente</Boton>. Si ya vino antes, se completan sus datos;
            si no, cargalos vos.
          </>,
          <>Elegí la prestación, el profesional, el sillón, la fecha y la hora (siempre en hora del consultorio).</>,
          <>
            Tocá <Boton>Cargar turno</Boton>.
          </>,
        ]}
      >
        <p className="text-base text-slate-800">
          El sistema no deja que dos turnos se superpongan para el mismo profesional ni para el mismo sillón, ni que se
          cargue un turno dentro de un bloqueo o fuera del horario de atención. Si el horario no está disponible, te
          explica el motivo y te ofrece <Boton>Horarios libres cercanos</Boton> para elegir con un toque.
        </p>
      </FuncionDelManual>

      <FuncionDelManual
        titulo="Cargar un sobreturno"
        pasos={[
          <>Completá el formulario de “Nuevo turno” como siempre.</>,
          <>
            Tocá <Boton>Cargar sobreturno</Boton> en vez de “Cargar turno”.
          </>,
          <>
            Revisá el aviso y tocá <Boton>Confirmar sobreturno</Boton>.
          </>,
        ]}
      >
        <p className="text-base text-slate-800">
          Un sobreturno es una excepción explícita: queda marcado como “Sobreturno” en la agenda y registrado en la
          auditoría con quién lo cargó y cuándo. Usalo solo cuando el profesional lo autorizó.
        </p>
      </FuncionDelManual>

      <FuncionDelManual
        titulo="Registrar la asistencia"
        pasos={[
          <>Buscá el turno en la agenda.</>,
          <>
            Tocá <Boton>Asistió</Boton> si el paciente vino, o <Boton>Ausente</Boton> si no vino. Estos dos se habilitan
            desde el inicio del turno.
          </>,
          <>
            Si el paciente avisó que no viene, tocá <Boton>Ausente con aviso</Boton>: se puede marcar en cualquier
            momento.
          </>,
        ]}
      >
        <p className="text-base text-slate-800">
          Cada marca guarda quién la hizo y cuándo, y alimenta el panel de ausentismo.
        </p>
      </FuncionDelManual>

      <FuncionDelManual
        titulo="Recordar un turno por WhatsApp"
        capturas={[CAPTURAS.whatsapp]}
        pasos={[
          <>
            En un turno pendiente o confirmado, tocá <Boton>WhatsApp</Boton>.
          </>,
          <>Revisá la vista previa del mensaje, armado con la plantilla del consultorio.</>,
          <>
            Tocá <Boton>Abrir WhatsApp</Boton>: se abre un enlace wa.me con el mensaje ya escrito, y lo enviás vos desde
            tu WhatsApp.
          </>,
        ]}
      >
        <Nota>
          el sistema no envía nada por su cuenta. Si el paciente no tiene un teléfono válido, copiá el mensaje y
          mandalo por otro medio.
        </Nota>
      </FuncionDelManual>

      <FuncionDelManual
        titulo="Gestionar la lista de espera"
        capturas={[CAPTURAS.listaEspera]}
        pasos={[
          <>
            Abrí <Boton>Lista de espera</Boton>.
          </>,
          <>
            En “Agregar paciente a la lista” buscá al paciente por DNI con <Boton>Buscar paciente</Boton>, elegí la
            prestación, el profesional (opcional), las fechas y, si quiere, una franja horaria. Tocá{' '}
            <Boton>Agregar a lista de espera</Boton>.
          </>,
          <>
            Cuando se cancela un turno compatible, el sistema le ofrece el hueco por email. Seguí el estado de cada
            pedido: Activa, Ofrecida, Atendida o Vencida.
          </>,
        ]}
      />

      <FuncionDelManual
        titulo="Consultar el ausentismo"
        capturas={[CAPTURAS.ausentismo]}
        pasos={[
          <>
            Abrí <Boton>Ausentismo</Boton> y elegí el período.
          </>,
          <>
            Mirá la tasa de ausencias por profesional, por día de la semana y por franja horaria, y la lista de pacientes
            con ausencias reiteradas.
          </>,
        ]}
      />
    </SeccionDelManual>
  )
}
