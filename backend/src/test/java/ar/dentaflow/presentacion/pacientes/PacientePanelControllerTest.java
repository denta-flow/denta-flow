package ar.dentaflow.presentacion.pacientes;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import ar.dentaflow.aplicacion.usuarios.ServicioDeUsuarios;
import ar.dentaflow.dominio.usuarios.Rol;
import ar.dentaflow.escenarios.EscenarioDeAgendaJdbc;
import ar.dentaflow.infraestructura.seguridad.EmisorDeTokensJwt;
import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;
import jakarta.persistence.EntityManager;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

/**
 * Spec panel-pacientes (C-27): búsqueda paginada por POST, ficha con resumen, historial, edición de contacto y alcance
 * del rol profesional. Datos ficticios; cada prueba usa un apellido único para no depender de otras filas.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
@DisplayName("Sección Pacientes del panel (HTTP)")
class PacientePanelControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private ServicioDeUsuarios usuarios;

    @Autowired
    private EmisorDeTokensJwt emisor;

    @Autowired
    private EntityManager em;

    private final ListAppender<ILoggingEvent> logs = new ListAppender<>();
    private final Logger raiz = (Logger) LoggerFactory.getLogger(org.slf4j.Logger.ROOT_LOGGER_NAME);

    private EscenarioDeAgendaJdbc escenario;
    private String sufijo;
    private long profesionalPropio;
    private long otroProfesional;
    private long sillon;
    private long prestacion;
    private long usuario;
    private String recepcion;
    private String admin;
    private String profesional;

    @BeforeEach
    void preparar() {
        escenario = new EscenarioDeAgendaJdbc(jdbc);
        sufijo = UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        profesionalPropio = escenario.profesional();
        otroProfesional = escenario.profesional();
        sillon = escenario.sillon();
        prestacion = escenario.prestacion(30);
        usuario = escenario.usuario();
        recepcion = token(Rol.RECEPCION, null);
        admin = token(Rol.ADMINISTRADOR, null);
        profesional = token(Rol.PROFESIONAL, profesionalPropio);
        logs.start();
        raiz.addAppender(logs);
    }

    @AfterEach
    void soltarLogs() {
        raiz.detachAppender(logs);
    }

    private String token(Rol rol, Long profesionalId) {
        String email = rol.name().toLowerCase() + "-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com";
        return "Bearer " + emisor.emitir(usuarios.crear(email, "contrasena-valida", rol, profesionalId).usuario()
                .getId()).token();
    }

    private long paciente(String nombre, String apellido) {
        String dni = escenario.dniNuevo();
        jdbc.update("INSERT INTO paciente (dni, nombre, apellido, telefono, email, creado_en) VALUES (?, ?, ?, ?, ?, ?)",
                dni, nombre, apellido, "1155550000", nombre.toLowerCase() + "-" + sufijo + "-" + dni + "@example.com",
                Timestamp.from(Instant.parse("2026-11-01T12:00:00Z")));
        return jdbc.queryForObject("SELECT id FROM paciente WHERE dni = ?", Long.class, dni);
    }

    private String dniDe(long paciente) {
        return jdbc.queryForObject("SELECT dni FROM paciente WHERE id = ?", String.class, paciente);
    }

    private long turno(long paciente, long profesionalId, String inicio, String estado) {
        Instant desde = Instant.parse(inicio);
        return escenario.turno(paciente, profesionalId, sillon, prestacion, desde, desde.plusSeconds(1800), estado,
                "recepcion", false, usuario, escenario.tokenNuevo());
    }

    private ResultActions consultar(String cuerpo, String bearer) throws Exception {
        var pedido = post("/api/pacientes/consulta").contentType(MediaType.APPLICATION_JSON).content(cuerpo);
        return mockMvc.perform(bearer == null ? pedido : pedido.header(HttpHeaders.AUTHORIZATION, bearer));
    }

    private ResultActions buscarTexto(String texto, String bearer) throws Exception {
        return consultar("{\"texto\":\"" + texto + "\"}", bearer);
    }

    // ---- búsqueda ----

    @Test
    @DisplayName("busca por apellido sin distinguir mayúsculas, con contadores de turnos y ausencias")
    void buscaPorApellido() throws Exception {
        String apellido = "Gomezc" + sufijo;
        long ana = paciente("Ana", apellido);
        long luis = paciente("Luis", apellido);
        paciente("Pedro", "Perezc" + sufijo);
        turno(ana, profesionalPropio, "2026-11-10T13:00:00Z", "asistio");
        turno(ana, profesionalPropio, "2026-11-12T13:00:00Z", "ausente");
        turno(ana, otroProfesional, "2026-11-14T13:00:00Z", "ausente_con_aviso");

        buscarTexto(apellido.toUpperCase(), recepcion)
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, containsString("no-store")))
                .andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.pagina").value(0))
                .andExpect(jsonPath("$.pacientes.length()").value(2))
                .andExpect(jsonPath("$.pacientes[0].id").value(ana))
                .andExpect(jsonPath("$.pacientes[0].nombre").value("Ana"))
                .andExpect(jsonPath("$.pacientes[0].dni").value(dniDe(ana)))
                .andExpect(jsonPath("$.pacientes[0].telefono").value("1155550000"))
                .andExpect(jsonPath("$.pacientes[0].turnos").value(3))
                .andExpect(jsonPath("$.pacientes[0].ausencias").value(2))
                .andExpect(jsonPath("$.pacientes[1].id").value(luis))
                .andExpect(jsonPath("$.pacientes[1].turnos").value(0));
    }

    @Test
    @DisplayName("busca por DNI con puntos, por nombre completo y por email")
    void buscaPorDniNombreCompletoYEmail() throws Exception {
        long ana = paciente("Ana", "Dnic" + sufijo);
        String dni = dniDe(ana);
        String conPuntos = dni.substring(0, 2) + "." + dni.substring(2, 5) + "." + dni.substring(5);

        buscarTexto(conPuntos, admin).andExpect(status().isOk())
                .andExpect(jsonPath("$.pacientes[?(@.id == " + ana + ")]").exists());
        buscarTexto("ana dnic" + sufijo, recepcion).andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.pacientes[0].id").value(ana));
        buscarTexto("ana-" + sufijo, recepcion).andExpect(jsonPath("$.total").value(1));
    }

    @Test
    @DisplayName("pagina de a N con el total de coincidencias, ordenado por apellido, nombre e id")
    void pagina() throws Exception {
        String apellido = "Pagc" + sufijo;
        for (int i = 0; i < 5; i++) {
            paciente("P" + i, apellido);
        }

        consultar("{\"texto\":\"" + apellido + "\",\"pagina\":1,\"tamano\":2}", recepcion)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(5))
                .andExpect(jsonPath("$.pagina").value(1))
                .andExpect(jsonPath("$.tamano").value(2))
                .andExpect(jsonPath("$.pacientes.length()").value(2))
                .andExpect(jsonPath("$.pacientes[0].nombre").value("P2"))
                .andExpect(jsonPath("$.pacientes[1].nombre").value("P3"));
    }

    @Test
    @DisplayName("un tamaño de página fuera de 1 a 50 o un texto demasiado largo: 400")
    void validaElPedido() throws Exception {
        consultar("{\"tamano\":51}", recepcion).andExpect(status().isBadRequest());
        consultar("{\"pagina\":-1}", recepcion).andExpect(status().isBadRequest());
        consultar("{\"texto\":\"" + "x".repeat(101) + "\"}", recepcion).andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("los pacientes anonimizados no aparecen y su ficha responde 404")
    void anonimizadosFuera() throws Exception {
        String apellido = "Anonc" + sufijo;
        long ana = paciente("Ana", apellido);
        jdbc.update("UPDATE paciente SET anonimizado_en = CURRENT_TIMESTAMP, anonimizado_por = ? WHERE id = ?",
                usuario, ana);

        buscarTexto(apellido, recepcion).andExpect(jsonPath("$.total").value(0));
        mockMvc.perform(get("/api/pacientes/" + ana).header(HttpHeaders.AUTHORIZATION, recepcion))
                .andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("sin sesión: 401")
    void sinSesion() throws Exception {
        buscarTexto("ana", null).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/pacientes/1")).andExpect(status().isUnauthorized());
    }

    // ---- alcance del profesional ----

    @Test
    @DisplayName("el profesional ve solo a sus pacientes, con contadores de sus turnos, y la ficha ajena da 404")
    void profesionalVeSoloLosSuyos() throws Exception {
        String apellido = "Propc" + sufijo;
        long propio = paciente("Ana", apellido);
        long ajeno = paciente("Bruno", apellido);
        turno(propio, profesionalPropio, "2026-11-10T13:00:00Z", "asistio");
        turno(propio, otroProfesional, "2026-11-11T13:00:00Z", "ausente");
        turno(ajeno, otroProfesional, "2026-11-12T13:00:00Z", "confirmado");

        buscarTexto(apellido, profesional).andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.pacientes[0].id").value(propio))
                .andExpect(jsonPath("$.pacientes[0].turnos").value(1))
                .andExpect(jsonPath("$.pacientes[0].ausencias").value(0));
        mockMvc.perform(get("/api/pacientes/" + ajeno).header(HttpHeaders.AUTHORIZATION, profesional))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/pacientes/" + ajeno + "/turnos").header(HttpHeaders.AUTHORIZATION, profesional))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/pacientes/" + propio + "/turnos").header(HttpHeaders.AUTHORIZATION, profesional))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].profesional.id").value(profesionalPropio));
    }

    // ---- ficha e historial ----

    @Test
    @DisplayName("la ficha trae el contacto y el resumen por estado, sin caché")
    void fichaConResumen() throws Exception {
        long ana = paciente("Ana", "Fichac" + sufijo);
        turno(ana, profesionalPropio, "2026-11-10T13:00:00Z", "asistio");
        turno(ana, profesionalPropio, "2026-11-11T13:00:00Z", "confirmado");
        turno(ana, profesionalPropio, "2026-11-12T13:00:00Z", "pendiente");
        turno(ana, profesionalPropio, "2026-11-13T13:00:00Z", "cancelado");
        turno(ana, profesionalPropio, "2026-11-14T13:00:00Z", "ausente");
        turno(ana, otroProfesional, "2026-11-15T13:00:00Z", "ausente_con_aviso");

        mockMvc.perform(get("/api/pacientes/" + ana).header(HttpHeaders.AUTHORIZATION, recepcion))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, containsString("no-store")))
                .andExpect(jsonPath("$.id").value(ana))
                .andExpect(jsonPath("$.dni").value(dniDe(ana)))
                .andExpect(jsonPath("$.apellido").value("Fichac" + sufijo))
                .andExpect(jsonPath("$.email").exists())
                .andExpect(jsonPath("$.resumen.asistidos").value(1))
                .andExpect(jsonPath("$.resumen.pendientes").value(2))
                .andExpect(jsonPath("$.resumen.cancelados").value(1))
                .andExpect(jsonPath("$.resumen.ausencias").value(2))
                .andExpect(jsonPath("$.resumen.total").value(6));
    }

    @Test
    @DisplayName("un id inexistente: 404")
    void fichaInexistente() throws Exception {
        mockMvc.perform(get("/api/pacientes/987654321").header(HttpHeaders.AUTHORIZATION, recepcion))
                .andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("el historial viene del más reciente al más antiguo, con recursos y sin token")
    void historial() throws Exception {
        long ana = paciente("Ana", "Histc" + sufijo);
        long viejo = turno(ana, profesionalPropio, "2026-11-10T13:00:00Z", "asistio");
        long nuevo = turno(ana, otroProfesional, "2026-12-05T13:00:00Z", "confirmado");

        mockMvc.perform(get("/api/pacientes/" + ana + "/turnos").header(HttpHeaders.AUTHORIZATION, recepcion))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, containsString("no-store")))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].id").value(nuevo))
                .andExpect(jsonPath("$[0].estado").value("confirmado"))
                .andExpect(jsonPath("$[0].inicio").value("2026-12-05T13:00:00Z"))
                .andExpect(jsonPath("$[0].fin").value("2026-12-05T13:30:00Z"))
                .andExpect(jsonPath("$[0].profesional.id").value(otroProfesional))
                .andExpect(jsonPath("$[0].profesional.apellido").exists())
                .andExpect(jsonPath("$[0].prestacion.nombre").exists())
                .andExpect(jsonPath("$[0].sillon.nombre").exists())
                .andExpect(jsonPath("$[0].esSobreturno").value(false))
                .andExpect(jsonPath("$[1].id").value(viejo))
                .andExpect(content().string(not(containsString("token"))));
    }

    // ---- edición del contacto ----

    private ResultActions editar(long id, String cuerpo, String bearer) throws Exception {
        return mockMvc.perform(put("/api/pacientes/" + id).contentType(MediaType.APPLICATION_JSON).content(cuerpo)
                .header(HttpHeaders.AUTHORIZATION, bearer));
    }

    private static String contacto(String nombre, String apellido, String telefono, String email) {
        return "{\"nombre\":\"" + nombre + "\",\"apellido\":\"" + apellido + "\",\"telefono\":\"" + telefono
                + "\",\"email\":\"" + email + "\"}";
    }

    @Test
    @DisplayName("recepción corrige el contacto: 200 con los datos nuevos y el mismo DNI")
    void recepcionEditaElContacto() throws Exception {
        long ana = paciente("Ana", "Editc" + sufijo);
        String dni = dniDe(ana);

        editar(ana, contacto("Ana María", "Editc" + sufijo, "11 6666-7777", "Nueva-" + sufijo + "@Example.com"),
                recepcion)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Ana María"))
                .andExpect(jsonPath("$.telefono").value("1166667777"))
                .andExpect(jsonPath("$.email").value("nueva-" + sufijo + "@example.com"))
                .andExpect(jsonPath("$.dni").value(dni));
        em.flush();
        assertThat(jdbc.queryForObject("SELECT telefono FROM paciente WHERE id = ?", String.class, ana))
                .isEqualTo("1166667777");
    }

    @Test
    @DisplayName("el administrador también edita")
    void adminEdita() throws Exception {
        long ana = paciente("Ana", "Admc" + sufijo);

        editar(ana, contacto("Ana", "Admc" + sufijo, "1177778888", "adm-" + sufijo + "@example.com"), admin)
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("un email inválido: 400 sin repetir el valor recibido")
    void emailInvalido() throws Exception {
        long ana = paciente("Ana", "Mailc" + sufijo);
        String malo = "ana" + sufijo + "@";

        String cuerpo = editar(ana, contacto("Ana", "Mailc" + sufijo, "1177778888", malo), recepcion)
                .andExpect(status().isBadRequest()).andReturn().getResponse().getContentAsString();

        assertThat(cuerpo).doesNotContain(malo);
    }

    @Test
    @DisplayName("faltan datos: 400")
    void faltanDatos() throws Exception {
        long ana = paciente("Ana", "Faltc" + sufijo);

        editar(ana, "{\"nombre\":\"Ana\"}", recepcion).andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("un paciente anonimizado no se edita: 409")
    void anonimizadoNoSeEdita() throws Exception {
        long ana = paciente("Ana", "Bajac" + sufijo);
        jdbc.update("UPDATE paciente SET anonimizado_en = CURRENT_TIMESTAMP, anonimizado_por = ? WHERE id = ?",
                usuario, ana);

        editar(ana, contacto("Ana", "Bajac", "1177778888", "baja-" + sufijo + "@example.com"), admin)
                .andExpect(status().isConflict());
    }

    @Test
    @DisplayName("el profesional no edita (403) y un id inexistente da 404")
    void profesionalNoEdita() throws Exception {
        long ana = paciente("Ana", "Profc" + sufijo);
        turno(ana, profesionalPropio, "2026-11-10T13:00:00Z", "asistio");

        editar(ana, contacto("Otra", "Profc", "1177778888", "prof-" + sufijo + "@example.com"), profesional)
                .andExpect(status().isForbidden());
        editar(987654321L, contacto("Ana", "X", "1177778888", "x-" + sufijo + "@example.com"), recepcion)
                .andExpect(status().isNotFound());
        em.flush();
        assertThat(jdbc.queryForObject("SELECT nombre FROM paciente WHERE id = ?", String.class, ana))
                .isEqualTo("Ana");
    }

    // ---- privacidad ----

    @Test
    @DisplayName("ni el texto buscado ni el DNI ni el email editado aparecen en los logs")
    void sinDatosEnLosLogs() throws Exception {
        long ana = paciente("Ana", "Logc" + sufijo);
        String dni = dniDe(ana);
        String email = "log-" + sufijo + "@example.com";

        buscarTexto(dni, recepcion).andExpect(status().isOk());
        buscarTexto("Logc" + sufijo, recepcion).andExpect(status().isOk());
        editar(ana, contacto("Ana", "Logc" + sufijo, "1177778888", email), recepcion).andExpect(status().isOk());

        assertThat(logs.list).extracting(ILoggingEvent::getFormattedMessage)
                .noneMatch(m -> m.contains(dni) || m.contains("Logc" + sufijo) || m.contains(email));
    }

    @Test
    @DisplayName("OpenAPI documenta los endpoints nuevos bajo el tag Pacientes")
    void openApi() throws Exception {
        mockMvc.perform(get("/v3/api-docs")).andExpect(status().isOk())
                .andExpect(jsonPath("$.paths['/api/pacientes/consulta'].post.tags[0]").value("Pacientes"))
                .andExpect(jsonPath("$.paths['/api/pacientes/{id}'].get").exists())
                .andExpect(jsonPath("$.paths['/api/pacientes/{id}'].put").exists())
                .andExpect(jsonPath("$.paths['/api/pacientes/{id}/turnos'].get").exists());
    }

    // ---- C-29: filtro rápido, indicadores y alta ----

    private long indicador(String campo, String bearer) throws Exception {
        String cuerpo = consultar("{}", bearer).andExpect(status().isOk()).andReturn().getResponse()
                .getContentAsString();
        return ((Number) com.jayway.jsonpath.JsonPath.read(cuerpo, "$.indicadores." + campo)).longValue();
    }

    @Test
    @DisplayName("C-29: el filtro con_ausencias y con_turnos limita la búsqueda y el total")
    void filtroRapido() throws Exception {
        String apellido = "Filtroc" + sufijo;
        long conAusencia = paciente("Ana", apellido);
        long conTurno = paciente("Beto", apellido);
        paciente("Carla", apellido);
        turno(conAusencia, profesionalPropio, "2026-11-10T12:00:00Z", "ausente");
        turno(conTurno, profesionalPropio, "2026-11-11T12:00:00Z", "asistio");

        consultar("{\"texto\":\"" + apellido + "\",\"filtro\":\"con_ausencias\"}", recepcion)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.pacientes[0].id").value(conAusencia));
        consultar("{\"texto\":\"" + apellido + "\",\"filtro\":\"con_turnos\"}", recepcion)
                .andExpect(jsonPath("$.total").value(2));
        consultar("{\"texto\":\"" + apellido + "\",\"filtro\":\"todos\"}", recepcion)
                .andExpect(jsonPath("$.total").value(3));
        consultar("{\"texto\":\"" + apellido + "\"}", recepcion).andExpect(jsonPath("$.total").value(3));
    }

    @Test
    @DisplayName("C-29: un filtro desconocido da 400")
    void filtroInvalido() throws Exception {
        consultar("{\"filtro\":\"todos_los_dni\"}", recepcion).andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("C-29: los indicadores cuentan con el alcance del rol, sin el texto ni el filtro")
    void indicadores() throws Exception {
        long totalAntes = indicador("total", admin);
        long conTurnosAntes = indicador("conTurnos", admin);
        long conAusenciasAntes = indicador("conAusencias", admin);
        String apellido = "Indicac" + sufijo;
        long a = paciente("Ana", apellido);
        long b = paciente("Beto", apellido);
        paciente("Carla", apellido);
        turno(a, profesionalPropio, "2026-11-10T12:00:00Z", "ausente_con_aviso");
        turno(b, otroProfesional, "2026-11-11T12:00:00Z", "confirmado");

        consultar("{\"texto\":\"" + apellido + "\",\"filtro\":\"con_ausencias\"}", admin)
                .andExpect(jsonPath("$.indicadores.total").value(totalAntes + 3))
                .andExpect(jsonPath("$.indicadores.conTurnos").value(conTurnosAntes + 2))
                .andExpect(jsonPath("$.indicadores.conAusencias").value(conAusenciasAntes + 1));
        consultar("{}", profesional)
                .andExpect(jsonPath("$.indicadores.total").value(1))
                .andExpect(jsonPath("$.indicadores.conTurnos").value(1))
                .andExpect(jsonPath("$.indicadores.conAusencias").value(1));
    }

    private ResultActions alta(String cuerpo, String bearer) throws Exception {
        return mockMvc.perform(post("/api/pacientes").contentType(MediaType.APPLICATION_JSON).content(cuerpo)
                .header(HttpHeaders.AUTHORIZATION, bearer));
    }

    @Test
    @DisplayName("C-29: recepción da de alta un paciente nuevo y lo encuentra en la búsqueda")
    void altaDePaciente() throws Exception {
        String dni = escenario.dniNuevo();
        String apellido = "Altac" + sufijo;
        alta("{\"dni\":\"" + dni + "\",\"nombre\":\"Lía\",\"apellido\":\"" + apellido
                + "\",\"telefono\":\"1155550199\",\"email\":\"lia-" + sufijo + "@example.com\"}", recepcion)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.dni").value(dni))
                .andExpect(jsonPath("$.apellido").value(apellido))
                .andExpect(jsonPath("$.turnos").value(0))
                .andExpect(jsonPath("$.ausencias").value(0));

        buscarTexto(apellido, admin).andExpect(jsonPath("$.total").value(1));
        assertThat(logs.list).extracting(ILoggingEvent::getFormattedMessage)
                .noneMatch(linea -> linea.contains(dni) || linea.contains(apellido));
    }

    @Test
    @DisplayName("C-29: un DNI ya registrado da 409 y no cambia al paciente")
    void altaConDniExistente() throws Exception {
        long existente = paciente("Ana", "Existec" + sufijo);
        String dni = dniDe(existente);

        alta("{\"dni\":\"" + dni + "\",\"nombre\":\"Otra\",\"apellido\":\"Persona\",\"telefono\":\"1155550100\"}",
                admin).andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Ya hay un paciente con ese DNI"));

        assertThat(jdbc.queryForObject("SELECT nombre FROM paciente WHERE id = ?", String.class, existente))
                .isEqualTo("Ana");
    }

    @Test
    @DisplayName("C-29: el profesional no da de alta pacientes y los datos inválidos dan 400")
    void altaProhibidaEInvalida() throws Exception {
        alta("{\"dni\":\"" + escenario.dniNuevo() + "\",\"nombre\":\"Lía\",\"apellido\":\"Paz\","
                + "\"telefono\":\"1155550199\"}", profesional).andExpect(status().isForbidden());
        alta("{\"dni\":\"12\",\"nombre\":\"\",\"apellido\":\"Paz\",\"telefono\":\"1155550199\"}", recepcion)
                .andExpect(status().isBadRequest());
    }
}
