package com.consultorio.controller;

import com.consultorio.domain.*;
import com.consultorio.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Set;
import java.util.UUID;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class TurnoBusquedaSecretariaControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private TurnoRepository turnoRepository;

    @Autowired
    private PacienteRepository pacienteRepository;

    @Autowired
    private DoctorRepository doctorRepository;

    @Autowired
    private EspecialidadRepository especialidadRepository;

    private Turno turnoFuturoProximo;
    private Turno turnoFuturoLejanoCancelado;
    private Turno turnoPasadoCompletado;
    private Turno turnoMenorSinDni;

    @BeforeEach
    void setUp() {
        Especialidad especialidad = especialidadRepository.save(Especialidad.builder()
                .nombre("Clínica Médica Busq " + UUID.randomUUID())
                .descripcion("Especialidad de prueba búsqueda")
                .build());

        Usuario usuarioDoctor = Usuario.builder()
                .email("doc_busq_" + UUID.randomUUID() + "@test.com")
                .password("password123")
                .rol(Rol.DOCTOR)
                .activo(true)
                .emailVerificado(true)
                .build();

        Doctor doctor = doctorRepository.save(Doctor.builder()
                .usuario(usuarioDoctor)
                .nombre("Elena")
                .apellido("Méndez")
                .especialidades(Set.of(especialidad))
                .disponibleParaTurnos(true)
                .build());

        Usuario usuarioAdulto = Usuario.builder()
                .email("carlos.busq." + UUID.randomUUID() + "@test.com")
                .password("password123")
                .rol(Rol.PACIENTE)
                .activo(true)
                .emailVerificado(true)
                .build();

        Paciente pacienteAdulto = pacienteRepository.save(Paciente.builder()
                .usuario(usuarioAdulto)
                .nombre("Carlos")
                .apellido("Quinteros")
                .dni(41888999L)
                .telefono("1144445555")
                .fechaNacimiento(LocalDate.of(1988, 3, 12))
                .build());

        Usuario usuarioTutor = Usuario.builder()
                .email("tutor.busq." + UUID.randomUUID() + "@test.com")
                .password("password123")
                .rol(Rol.PACIENTE)
                .activo(true)
                .emailVerificado(true)
                .build();

        Paciente tutor = pacienteRepository.save(Paciente.builder()
                .usuario(usuarioTutor)
                .nombre("Valeria")
                .apellido("Sosa")
                .dni(32999111L)
                .telefono("1199990000")
                .fechaNacimiento(LocalDate.of(1985, 7, 20))
                .build());

        Paciente menorSinDni = pacienteRepository.save(Paciente.builder()
                .nombre("Benjamín")
                .apellido("Sosa")
                .dni(null)
                .telefono(null)
                .email(null)
                .tutor(tutor)
                .fechaNacimiento(LocalDate.of(2019, 1, 10))
                .build());

        LocalDateTime base = LocalDateTime.now().withSecond(0).withNano(0);

        turnoFuturoProximo = turnoRepository.save(Turno.builder()
                .paciente(pacienteAdulto)
                .doctor(doctor)
                .especialidad(especialidad)
                .fechaHora(base.plusDays(2))
                .estado(EstadoTurno.CONFIRMADO)
                .motivoConsulta("Control de presión")
                .tieneObraSocial(true)
                .obraSocial("Swiss Medical")
                .build());

        turnoFuturoLejanoCancelado = turnoRepository.save(Turno.builder()
                .paciente(pacienteAdulto)
                .doctor(doctor)
                .especialidad(especialidad)
                .fechaHora(base.plusDays(10))
                .estado(EstadoTurno.CANCELADO)
                .motivoConsulta("Revisión laboratorio")
                .motivoCancelacion("Reprograma viaje")
                .tieneObraSocial(true)
                .obraSocial("Swiss Medical")
                .build());

        turnoPasadoCompletado = turnoRepository.save(Turno.builder()
                .paciente(pacienteAdulto)
                .doctor(doctor)
                .especialidad(especialidad)
                .fechaHora(base.minusDays(5))
                .estado(EstadoTurno.COMPLETADO)
                .motivoConsulta("Chequeo previo")
                .tieneObraSocial(false)
                .obraSocial("Particular / Sin Obra Social")
                .build());

        turnoMenorSinDni = turnoRepository.save(Turno.builder()
                .paciente(menorSinDni)
                .doctor(doctor)
                .especialidad(especialidad)
                .fechaHora(base.plusDays(3))
                .estado(EstadoTurno.CONFIRMADO)
                .motivoConsulta("Control pediátrico")
                .tieneObraSocial(true)
                .obraSocial("OSDE")
                .build());
    }

    @Test
    @DisplayName("Sin autenticación responde 401")
    void buscarTurnos_SinAuth_Retorna401() throws Exception {
        mockMvc.perform(get("/api/turnos/secretaria/buscar").param("q", "Quinteros"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(username = "paciente@test.com", roles = {"PACIENTE"})
    @DisplayName("Rol PACIENTE recibe 403 Forbidden")
    void buscarTurnos_RolPaciente_Retorna403() throws Exception {
        mockMvc.perform(get("/api/turnos/secretaria/buscar").param("q", "Quinteros"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "doctor@test.com", roles = {"DOCTOR"})
    @DisplayName("Rol DOCTOR recibe 403 Forbidden")
    void buscarTurnos_RolDoctor_Retorna403() throws Exception {
        mockMvc.perform(get("/api/turnos/secretaria/buscar").param("q", "Quinteros"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "admin@test.com", roles = {"ADMIN"})
    @DisplayName("Rol ADMIN puede buscar por DNI con puntos")
    void buscarTurnos_RolAdmin_DniConPuntos_Retorna200() throws Exception {
        mockMvc.perform(get("/api/turnos/secretaria/buscar")
                        .param("q", "41.888.999")
                        .param("alcance", "PROXIMOS"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements", is(2)))
                .andExpect(jsonPath("$.content[0].id", is(turnoFuturoProximo.getId().toString())))
                .andExpect(jsonPath("$.content[0].pacienteDni", is(41888999)))
                .andExpect(jsonPath("$.content[0].pacienteTelefono", is("1144445555")))
                .andExpect(jsonPath("$.content[1].id", is(turnoFuturoLejanoCancelado.getId().toString())));
    }

    @Test
    @WithMockUser(username = "secretaria@test.com", roles = {"SECRETARIA"})
    @DisplayName("Secretaría busca por prefijo de DNI y filtra por estado")
    void buscarTurnos_Secretaria_PrefijoDniYEstado_RetornaFiltrado() throws Exception {
        mockMvc.perform(get("/api/turnos/secretaria/buscar")
                        .param("q", "41888")
                        .param("alcance", "TODOS")
                        .param("estado", "CONFIRMADO"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements", is(1)))
                .andExpect(jsonPath("$.content[0].id", is(turnoFuturoProximo.getId().toString())))
                .andExpect(jsonPath("$.content[0].doctorNombre", is("Elena Méndez")));
    }

    @Test
    @WithMockUser(username = "secretaria@test.com", roles = {"SECRETARIA"})
    @DisplayName("Secretaría busca por Apellido Nombre en orden inverso y recupera historial completo")
    void buscarTurnos_Secretaria_ApellidoNombreYAlcanceTodos_OrdenaDesc() throws Exception {
        mockMvc.perform(get("/api/turnos/secretaria/buscar")
                        .param("q", "quinteros carlos")
                        .param("alcance", "TODOS"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements", is(3)))
                .andExpect(jsonPath("$.content[0].id", is(turnoFuturoLejanoCancelado.getId().toString())))
                .andExpect(jsonPath("$.content[1].id", is(turnoFuturoProximo.getId().toString())))
                .andExpect(jsonPath("$.content[2].id", is(turnoPasadoCompletado.getId().toString())));
    }

    @Test
    @WithMockUser(username = "secretaria@test.com", roles = {"SECRETARIA"})
    @DisplayName("Secretaría busca menor sin DNI por nombre y hereda teléfono/email del tutor sin LazyInitializationException")
    void buscarTurnos_Secretaria_MenorSinDni_HeredaContactoTutor() throws Exception {
        mockMvc.perform(get("/api/turnos/secretaria/buscar")
                        .param("q", "benjamín sosa")
                        .param("alcance", "PROXIMOS"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements", is(1)))
                .andExpect(jsonPath("$.content[0].id", is(turnoMenorSinDni.getId().toString())))
                .andExpect(jsonPath("$.content[0].pacienteDni").doesNotExist())
                .andExpect(jsonPath("$.content[0].pacienteTelefono", is("1199990000")))
                .andExpect(jsonPath("$.content[0].pacienteEmail", containsString("tutor.busq.")));
    }

    @Test
    @WithMockUser(username = "secretaria@test.com", roles = {"SECRETARIA"})
    @DisplayName("Paginación funciona correctamente con page y size")
    void buscarTurnos_Secretaria_Paginacion() throws Exception {
        mockMvc.perform(get("/api/turnos/secretaria/buscar")
                        .param("q", "Quinteros")
                        .param("alcance", "TODOS")
                        .param("page", "1")
                        .param("size", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements", is(3)))
                .andExpect(jsonPath("$.totalPages", is(2)))
                .andExpect(jsonPath("$.content", hasSize(1)))
                .andExpect(jsonPath("$.content[0].id", is(turnoPasadoCompletado.getId().toString())));
    }

    @Test
    @WithMockUser(username = "secretaria@test.com", roles = {"SECRETARIA"})
    @DisplayName("Alcance PASADOS y rango de fechas filtran correctamente")
    void buscarTurnos_Secretaria_AlcancePasadosYRangoFechas() throws Exception {
        mockMvc.perform(get("/api/turnos/secretaria/buscar")
                        .param("q", "Quinteros")
                        .param("alcance", "PASADOS"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements", is(1)))
                .andExpect(jsonPath("$.content[0].id", is(turnoPasadoCompletado.getId().toString())));

        LocalDate desde = turnoFuturoProximo.getFechaHora().toLocalDate();
        LocalDate hasta = desde.plusDays(1);
        mockMvc.perform(get("/api/turnos/secretaria/buscar")
                        .param("q", "Quinteros")
                        .param("alcance", "TODOS")
                        .param("fechaDesde", desde.toString())
                        .param("fechaHasta", hasta.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements", is(1)))
                .andExpect(jsonPath("$.content[0].id", is(turnoFuturoProximo.getId().toString())));
    }

    @Test
    @WithMockUser(username = "secretaria@test.com", roles = {"SECRETARIA"})
    @DisplayName("Comodines % y _ en query se escapan como literales y no devuelven toda la tabla")
    void buscarTurnos_Secretaria_WildcardsEscapados() throws Exception {
        mockMvc.perform(get("/api/turnos/secretaria/buscar")
                        .param("q", "%%")
                        .param("alcance", "TODOS"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements", is(0)));
    }

    @Test
    @WithMockUser(username = "secretaria@test.com", roles = {"SECRETARIA"})
    @DisplayName("Parámetros inválidos (q corto, estado inválido, fecha inválida) responden 400 ApiErrorDTO")
    void buscarTurnos_ParametrosInvalidos_Retorna400() throws Exception {
        mockMvc.perform(get("/api/turnos/secretaria/buscar").param("q", "a"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)));

        mockMvc.perform(get("/api/turnos/secretaria/buscar")
                        .param("q", "Quinteros")
                        .param("estado", "INEXISTENTE"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.error", is("Parámetro inválido")));

        mockMvc.perform(get("/api/turnos/secretaria/buscar")
                        .param("q", "Quinteros")
                        .param("fechaDesde", "2026-99-99"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)));
    }
}
