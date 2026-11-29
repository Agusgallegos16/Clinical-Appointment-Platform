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

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Set;
import java.util.UUID;

import static org.hamcrest.Matchers.is;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class TurnoProximoPacienteControllerTest {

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

    @Autowired
    private Clock clock;

    private String emailPaciente;
    private String emailOtroPaciente;
    private Paciente paciente;
    private Doctor doctor;
    private Especialidad especialidad;

    @BeforeEach
    void setUp() {
        emailPaciente = "pac_prox_" + UUID.randomUUID() + "@test.com";
        emailOtroPaciente = "otro_prox_" + UUID.randomUUID() + "@test.com";

        especialidad = especialidadRepository.save(Especialidad.builder()
                .nombre("Dermatología Prox " + UUID.randomUUID())
                .descripcion("Especialidad test próximo turno")
                .build());

        Usuario usuarioDoctor = Usuario.builder()
                .email("doc_prox_" + UUID.randomUUID() + "@test.com")
                .password("password123")
                .rol(Rol.DOCTOR)
                .activo(true)
                .emailVerificado(true)
                .build();

        doctor = doctorRepository.save(Doctor.builder()
                .usuario(usuarioDoctor)
                .nombre("Sofía")
                .apellido("Alvarez")
                .especialidades(Set.of(especialidad))
                .disponibleParaTurnos(true)
                .build());

        Usuario usuarioPaciente = Usuario.builder()
                .email(emailPaciente)
                .password("password123")
                .rol(Rol.PACIENTE)
                .activo(true)
                .emailVerificado(true)
                .build();

        paciente = pacienteRepository.save(Paciente.builder()
                .usuario(usuarioPaciente)
                .nombre("Lucía")
                .apellido("Fernández")
                .dni(38000000L + (long) (Math.random() * 1000000L))
                .telefono("1122334455")
                .fechaNacimiento(LocalDate.of(1992, 6, 10))
                .build());

        Usuario usuarioOtro = Usuario.builder()
                .email(emailOtroPaciente)
                .password("password123")
                .rol(Rol.PACIENTE)
                .activo(true)
                .emailVerificado(true)
                .build();

        pacienteRepository.save(Paciente.builder()
                .usuario(usuarioOtro)
                .nombre("Martín")
                .apellido("Ruiz")
                .dni(39000000L + (long) (Math.random() * 1000000L))
                .telefono("1166778899")
                .fechaNacimiento(LocalDate.of(1990, 2, 15))
                .build());
    }

    @Test
    @DisplayName("Turno pasado aún en CONFIRMADO no aparece como próximo turno (204 No Content)")
    void obtenerProximo_TurnoPasadoConfirmado_Retorna204() throws Exception {
        turnoRepository.save(Turno.builder()
                .paciente(paciente)
                .doctor(doctor)
                .especialidad(especialidad)
                .fechaHora(LocalDateTime.now(clock).minusMinutes(5))
                .estado(EstadoTurno.CONFIRMADO)
                .tieneObraSocial(false)
                .obraSocial("Particular / Sin Obra Social")
                .build());

        mockMvc.perform(get("/api/turnos/paciente/{id}/proximo", paciente.getId())
                        .with(user(emailPaciente).roles("PACIENTE")))
                .andExpect(status().isNoContent());
    }

    @Test
    @DisplayName("Con múltiples turnos futuros devuelve el más próximo cronológicamente e ignora cancelados/pasados")
    void obtenerProximo_MultiplesTurnos_RetornaElMasCercanoActivo() throws Exception {
        LocalDateTime base = LocalDateTime.now(clock).withSecond(0).withNano(0);

        // Pasado CONFIRMADO (olvidado por doctor)
        turnoRepository.save(Turno.builder()
                .paciente(paciente)
                .doctor(doctor)
                .especialidad(especialidad)
                .fechaHora(base.minusHours(3))
                .estado(EstadoTurno.CONFIRMADO)
                .tieneObraSocial(false)
                .obraSocial("Particular / Sin Obra Social")
                .build());

        // Futuro más cercano pero CANCELADO (debe ignorarse)
        turnoRepository.save(Turno.builder()
                .paciente(paciente)
                .doctor(doctor)
                .especialidad(especialidad)
                .fechaHora(base.plusHours(2))
                .estado(EstadoTurno.CANCELADO)
                .motivoCancelacion("Cancelado por paciente")
                .tieneObraSocial(false)
                .obraSocial("Particular / Sin Obra Social")
                .build());

        // Futuro lejano CONFIRMADO
        turnoRepository.save(Turno.builder()
                .paciente(paciente)
                .doctor(doctor)
                .especialidad(especialidad)
                .fechaHora(base.plusDays(15))
                .estado(EstadoTurno.CONFIRMADO)
                .tieneObraSocial(false)
                .obraSocial("Particular / Sin Obra Social")
                .build());

        // Futuro más cercano CONFIRMADO (debe ser el devuelto)
        Turno esperado = turnoRepository.save(Turno.builder()
                .paciente(paciente)
                .doctor(doctor)
                .especialidad(especialidad)
                .fechaHora(base.plusDays(2))
                .estado(EstadoTurno.CONFIRMADO)
                .tieneObraSocial(true)
                .obraSocial("OSDE")
                .build());

        mockMvc.perform(get("/api/turnos/paciente/{id}/proximo", paciente.getId())
                        .with(user(emailPaciente).roles("PACIENTE")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is(esperado.getId().toString())))
                .andExpect(jsonPath("$.doctorNombre", is("Sofía Alvarez")))
                .andExpect(jsonPath("$.estado", is("CONFIRMADO")));
    }

    @Test
    @DisplayName("Control IDOR: otro paciente recibe 403 Forbidden")
    void obtenerProximo_OtroPaciente_Retorna403() throws Exception {
        mockMvc.perform(get("/api/turnos/paciente/{id}/proximo", paciente.getId())
                        .with(user(emailOtroPaciente).roles("PACIENTE")))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Sin autenticación recibe 401 Unauthorized")
    void obtenerProximo_SinAuth_Retorna401() throws Exception {
        mockMvc.perform(get("/api/turnos/paciente/{id}/proximo", paciente.getId()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(username = "secretaria@test.com", roles = {"SECRETARIA"})
    @DisplayName("Secretaría autorizada puede consultar próximo turno del paciente")
    void obtenerProximo_Secretaria_Retorna204SiNoHayVigentes() throws Exception {
        mockMvc.perform(get("/api/turnos/paciente/{id}/proximo", paciente.getId()))
                .andExpect(status().isNoContent());
    }
}
