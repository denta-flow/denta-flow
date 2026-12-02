package ar.dentaflow.aplicacion.historiaclinica;

import ar.dentaflow.aplicacion.historiaclinica.VistasDeHistoriaClinica.Antecedentes;
import ar.dentaflow.aplicacion.historiaclinica.VistasDeHistoriaClinica.Evolucion;
import ar.dentaflow.aplicacion.historiaclinica.VistasDeHistoriaClinica.HistoriaClinica;
import ar.dentaflow.aplicacion.pacientes.LecturaDePacientes;
import ar.dentaflow.dominio.comun.RecursoNoEncontradoException;
import ar.dentaflow.dominio.comun.ValidacionDeDominioException;
import ar.dentaflow.dominio.comun.ZonaHorariaConsultorio;
import ar.dentaflow.dominio.historiaclinica.ContenidoDeEvolucion;
import ar.dentaflow.dominio.historiaclinica.ContenidoDeFicha;
import ar.dentaflow.dominio.historiaclinica.EvolucionClinica;
import ar.dentaflow.dominio.historiaclinica.FichaClinica;
import ar.dentaflow.dominio.historiaclinica.HistoriaClinicaRepositorio;
import ar.dentaflow.dominio.historiaclinica.VersionDeEvolucion;
import ar.dentaflow.dominio.usuarios.Rol;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Historia clínica odontológica (C-28; spec historia-clinica). Reglas de acceso (design D3): recepción no entra (lo
 * cortan las guardas); el administrador lee en modo auditoría; el profesional lee la historia de sus pacientes, escribe
 * solo si los atendió y edita solo sus evoluciones. Un paciente inexistente, anonimizado o ajeno responde 404.
 *
 * <p>Los logs llevan solo ids, nunca textos clínicos (design D6). Solo lee turnos (RN-GL-02).
 */
@Service
public class ServicioDeHistoriaClinica {

    private static final Logger LOG = LoggerFactory.getLogger(ServicioDeHistoriaClinica.class);

    static final String NO_ENCONTRADO = "No hay un paciente con ese id";
    static final String SIN_ATENCION = "Solo puede escribir en la historia clínica quien atendió al paciente";

    private final HistoriaClinicaRepositorio historias;
    private final LecturaDeHistoriaClinica lectura;
    private final LecturaDePacientes pacientes;
    private final Clock reloj;

    public ServicioDeHistoriaClinica(HistoriaClinicaRepositorio historias, LecturaDeHistoriaClinica lectura,
            LecturaDePacientes pacientes, Clock reloj) {
        this.historias = historias;
        this.lectura = lectura;
        this.pacientes = pacientes;
        this.reloj = reloj;
    }

    /** Quién pide: el usuario, su rol y, si es profesional, su profesional vinculado. */
    public record Solicitante(long usuarioId, Rol rol, Long profesionalId) {
    }

    @Transactional(readOnly = true)
    public HistoriaClinica consultar(long pacienteId, Solicitante quien) {
        Long profesional = visible(pacienteId, quien);
        boolean puedeEscribir = profesional != null && lectura.atendio(pacienteId, profesional);
        List<EvolucionClinica> evoluciones = historias.evolucionesDe(pacienteId);
        FichaClinica ficha = historias.fichaDe(pacienteId).orElse(null);

        Set<Long> autores = new HashSet<>();
        evoluciones.forEach(evolucion -> autores.add(evolucion.getProfesionalId()));
        if (ficha != null) {
            autores.add(ficha.getActualizadoPorProfesionalId());
        }
        Map<Long, NombreDeProfesional> nombres = lectura.profesionales(autores);
        Map<Long, Long> versiones = historias.cantidadDeVersiones(pacienteId);

        LOG.info("Historia clínica del paciente {} consultada por el usuario {}", pacienteId, quien.usuarioId());
        return new HistoriaClinica(
                ficha == null ? null : new Antecedentes(ficha, nombres.get(ficha.getActualizadoPorProfesionalId())),
                evoluciones.stream()
                        .map(evolucion -> vista(evolucion, nombres.get(evolucion.getProfesionalId()),
                                versiones.getOrDefault(evolucion.getId(), 0L), profesional))
                        .toList(),
                puedeEscribir,
                profesional == null ? List.of() : lectura.turnosAtendidos(pacienteId, profesional));
    }

    @Transactional
    public Antecedentes actualizarAntecedentes(long pacienteId, Solicitante quien, ContenidoDeFicha contenido) {
        long profesional = autorizadoAEscribir(pacienteId, quien);
        Instant ahora = reloj.instant();
        FichaClinica ficha = historias.fichaDe(pacienteId)
                .map(existente -> {
                    historias.guardarVersion(existente.actualizar(contenido, profesional, ahora));
                    return existente;
                })
                .orElseGet(() -> FichaClinica.nueva(pacienteId, contenido, profesional, ahora));
        FichaClinica guardada = historias.guardar(ficha);
        LOG.info("Antecedentes clínicos del paciente {} actualizados por el usuario {}", pacienteId, quien.usuarioId());
        return new Antecedentes(guardada, nombre(profesional));
    }

    @Transactional
    public Evolucion registrar(long pacienteId, Solicitante quien, ContenidoDeEvolucion contenido) {
        long profesional = autorizadoAEscribir(pacienteId, quien);
        validarFechaYTurno(pacienteId, profesional, contenido);
        EvolucionClinica evolucion = historias.guardar(
                EvolucionClinica.nueva(pacienteId, profesional, contenido, reloj.instant()));
        LOG.info("Evolución {} del paciente {} registrada por el usuario {}", evolucion.getId(), pacienteId,
                quien.usuarioId());
        return vista(evolucion, nombre(profesional), 0L, profesional);
    }

    @Transactional
    public Evolucion editar(long pacienteId, long evolucionId, Solicitante quien, ContenidoDeEvolucion contenido) {
        long profesional = autorizadoAEscribir(pacienteId, quien);
        EvolucionClinica evolucion = evolucionDelPaciente(pacienteId, evolucionId);
        if (!evolucion.esDe(profesional)) {
            throw new AccessDeniedException("Solo quien registró la evolución puede editarla");
        }
        validarFechaYTurno(pacienteId, profesional, contenido);
        historias.guardarVersion(evolucion.editar(contenido, reloj.instant()));
        EvolucionClinica guardada = historias.guardar(evolucion);
        LOG.info("Evolución {} del paciente {} editada por el usuario {}", evolucionId, pacienteId, quien.usuarioId());
        long versiones = historias.versionesDe(evolucionId).size();
        return vista(guardada, nombre(profesional), versiones, profesional);
    }

    @Transactional(readOnly = true)
    public List<VersionDeEvolucion> versiones(long pacienteId, long evolucionId, Solicitante quien) {
        visible(pacienteId, quien);
        evolucionDelPaciente(pacienteId, evolucionId);
        LOG.info("Versiones de la evolución {} del paciente {} consultadas por el usuario {}", evolucionId, pacienteId,
                quien.usuarioId());
        return historias.versionesDe(evolucionId);
    }

    /** Profesional al que se limita la lectura (o {@code null} para el administrador); 404 si no es visible. */
    private Long visible(long pacienteId, Solicitante quien) {
        Long profesional = switch (quien.rol()) {
            case ADMINISTRADOR -> null;
            case PROFESIONAL -> {
                if (quien.profesionalId() == null) {
                    throw new AccessDeniedException("Tu usuario no está vinculado a un profesional");
                }
                yield quien.profesionalId();
            }
            default -> throw new AccessDeniedException("Tu rol no accede a la historia clínica");
        };
        if (!pacientes.esVisible(pacienteId, profesional)) {
            throw new RecursoNoEncontradoException(NO_ENCONTRADO);
        }
        return profesional;
    }

    private long autorizadoAEscribir(long pacienteId, Solicitante quien) {
        if (quien.rol() != Rol.PROFESIONAL) {
            throw new AccessDeniedException("La historia clínica la escribe el profesional tratante");
        }
        long profesional = visible(pacienteId, quien);
        if (!lectura.atendio(pacienteId, profesional)) {
            throw new AccessDeniedException(SIN_ATENCION);
        }
        return profesional;
    }

    private EvolucionClinica evolucionDelPaciente(long pacienteId, long evolucionId) {
        return historias.evolucion(evolucionId)
                .filter(evolucion -> evolucion.getPacienteId() == pacienteId)
                .orElseThrow(() -> new RecursoNoEncontradoException("No hay una evolución con ese id"));
    }

    private void validarFechaYTurno(long pacienteId, long profesional, ContenidoDeEvolucion contenido) {
        LocalDate hoy = LocalDate.now(reloj.withZone(ZonaHorariaConsultorio.ZONA));
        if (contenido.fechaAtencion().isAfter(hoy)) {
            throw new ValidacionDeDominioException("La fecha de atención no puede ser futura");
        }
        if (contenido.turnoId() == null) {
            return;
        }
        Instant inicio = lectura.inicioDeTurnoAtendido(contenido.turnoId(), pacienteId, profesional)
                .orElseThrow(() -> new ValidacionDeDominioException(
                        "El turno elegido no es una atención suya con este paciente"));
        if (!LocalDate.ofInstant(inicio, ZonaHorariaConsultorio.ZONA).equals(contenido.fechaAtencion())) {
            throw new ValidacionDeDominioException("La fecha de atención debe coincidir con la del turno elegido");
        }
    }

    private NombreDeProfesional nombre(long profesional) {
        return lectura.profesionales(List.of(profesional)).get(profesional);
    }

    private static Evolucion vista(EvolucionClinica evolucion, NombreDeProfesional autor, long versiones,
            Long profesional) {
        return new Evolucion(evolucion, autor, versiones, profesional != null && evolucion.esDe(profesional));
    }
}
