package com.consultorio.service;

import com.consultorio.domain.*;
import com.consultorio.dto.TurnoReservaDTO;
import com.consultorio.dto.TurnoReservaSecretariaDTO;
import com.consultorio.repository.*;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@Transactional
class TurnoReservaPhase1HardeningTest {

    @Autowired
    private TurnoService turnoService;

    @Autowired
    private DoctorRepository doctorRepository;

    @Autowired
    private PacienteRepository pacienteRepository;

    @Autowired
    private EspecialidadRepository especialidadRepository;

    @Autowired
    private SlotHorarioRepository slotHorarioRepository;

    @Autowired
    private Clock clock;

    private Doctor doctor;
    private Paciente paciente;
    private Paciente otroPaciente;
    private Especialidad cardiologia;
    private Especialidad clinicaMedica;
    private String emailPaciente;

    @BeforeEach
    void setUp() {
        emailPaciente = "pac_p1_" + UUID.randomUUID() + "@test.com";

        cardiologia = especialidadRepository.save(Especialidad.builder()
                .nombre("Cardiología P1 " + UUID.randomUUID())
                .descripcion("Cardiología")
                .build());

        clinicaMedica = especialidadRepository.save(Especialidad.builder()
                .nombre("Clínica Médica P1 " + UUID.randomUUID())
                .descripcion("Clínica")
                .build());

        Usuario uDoc = Usuario.builder()
                .email("doc_p1_" + UUID.randomUUID() + "@test.com")
                .password("password123")
                .rol(Rol.DOCTOR)
                .activo(true)
                .emailVerificado(true)
                .build();

        doctor = doctorRepository.save(Doctor.builder()
                .usuario(uDoc)
                .nombre("Elena")
                .apellido("Torres")
                .especialidades(new java.util.HashSet<>(Set.of(cardiologia, clinicaMedica)))
                .disponibleParaTurnos(true)
                .tieneAdvertenciaBloqueante(false)
                .build());

        Usuario uPac = Usuario.builder()
                .email(emailPaciente)
                .password("password123")
                .rol(Rol.PACIENTE)
                .activo(true)
                .emailVerificado(true)
                .build();

        paciente = pacienteRepository.save(Paciente.builder()
                .usuario(uPac)
                .nombre("Sofía")
                .apellido("Ledesma")
                .dni(42000000L + (long) (Math.random() * 1000000L))
                .telefono("1122334455")
                .fechaNacimiento(LocalDate.of(1993, 5, 10))
                .build());

        Usuario uOtroPac = Usuario.builder()
                .email("pac2_p1_" + UUID.randomUUID() + "@test.com")
                .password("password123")
                .rol(Rol.PACIENTE)
                .activo(true)
                .emailVerificado(true)
                .build();

        otroPaciente = pacienteRepository.save(Paciente.builder()
                .usuario(uOtroPac)
                .nombre("Diego")
                .apellido("Molina")
                .dni(43000000L + (long) (Math.random() * 1000000L))
                .telefono("1199887766")
                .fechaNacimiento(LocalDate.of(1990, 8, 20))
                .build());
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private void autenticarComo(String email, String rol) {
        var auth = new UsernamePasswordAuthenticationToken(
                email, null, List.of(new SimpleGrantedAuthority("ROLE_" + rol))
        );
        SecurityContextHolder.getContext().setAuthentication(auth);
    }

    @Test
    @DisplayName("Rechaza reserva cuando el SlotHorario está restringido a otra especialidad")
    void reservarTurno_slotDeOtraEspecialidad_rechaza() {
        LocalDate manana = LocalDate.now(clock).plusDays(1);
        LocalTime hora = LocalTime.of(10, 0);

        slotHorarioRepository.save(SlotHorario.builder()
                .doctor(doctor)
                .especialidad(cardiologia)
                .fecha(manana)
                .horaInicio(hora)
                .horaFin(hora.plusMinutes(30))
                .duracionMinutos(30)
                .esPuntual(false)
                .build());

        autenticarComo(emailPaciente, "PACIENTE");

        TurnoReservaDTO dto = new TurnoReservaDTO();
        dto.setDoctorId(doctor.getId());
        dto.setPacienteId(paciente.getId());
        dto.setEspecialidadId(clinicaMedica.getId());
        dto.setFechaHora(LocalDateTime.of(manana, hora));
        dto.setTieneObraSocial(false);

        assertThatThrownBy(() -> turnoService.reservarTurno(dto))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("especialidad");
    }

    @Test
    @DisplayName("Rechaza autogestión de paciente cuando el médico tiene advertencia bloqueante activa, pero permite secretaría")
    void reservarTurno_advertenciaBloqueante_bloqueaPacienteYPermiteSecretaria() {
        doctor.setTieneAdvertenciaBloqueante(true);
        doctor.setMensajeAdvertenciaBloqueante("Solo atención telefónica con secretaría.");
        doctorRepository.saveAndFlush(doctor);

        LocalDate manana = LocalDate.now(clock).plusDays(1);
        LocalTime hora = LocalTime.of(11, 0);

        slotHorarioRepository.save(SlotHorario.builder()
                .doctor(doctor)
                .especialidad(null)
                .fecha(manana)
                .horaInicio(hora)
                .horaFin(hora.plusMinutes(30))
                .duracionMinutos(30)
                .esPuntual(false)
                .build());

        autenticarComo(emailPaciente, "PACIENTE");
        TurnoReservaDTO dtoPaciente = new TurnoReservaDTO();
        dtoPaciente.setDoctorId(doctor.getId());
        dtoPaciente.setPacienteId(paciente.getId());
        dtoPaciente.setEspecialidadId(cardiologia.getId());
        dtoPaciente.setFechaHora(LocalDateTime.of(manana, hora));
        dtoPaciente.setTieneObraSocial(false);

        assertThatThrownBy(() -> turnoService.reservarTurno(dtoPaciente))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Solo atención telefónica con secretaría.");

        autenticarComo("secretaria@test.com", "SECRETARIA");
        TurnoReservaSecretariaDTO dtoSec = TurnoReservaSecretariaDTO.builder()
                .doctorId(doctor.getId())
                .especialidadId(cardiologia.getId())
                .fechaHora(LocalDateTime.of(manana, hora))
                .dni(otroPaciente.getDni())
                .nombre(otroPaciente.getNombre())
                .apellido(otroPaciente.getApellido())
                .telefono(otroPaciente.getTelefono())
                .tieneObraSocial(false)
                .build();

        assertThat(turnoService.reservarTurnoSecretaria(dtoSec).getEstado()).isEqualTo(EstadoTurno.CONFIRMADO);
    }

    @Test
    @DisplayName("No permite reservar dos veces el mismo horario por secretaría (marca ocupado inmediatamente)")
    void reservarTurnoSecretaria_mismoHorarioDosVeces_rechazaSegunda() {
        LocalDate manana = LocalDate.now(clock).plusDays(1);
        LocalTime hora = LocalTime.of(15, 0);

        slotHorarioRepository.save(SlotHorario.builder()
                .doctor(doctor)
                .especialidad(cardiologia)
                .fecha(manana)
                .horaInicio(hora)
                .horaFin(hora.plusMinutes(30))
                .duracionMinutos(30)
                .esPuntual(false)
                .build());

        autenticarComo("secretaria@test.com", "SECRETARIA");

        TurnoReservaSecretariaDTO primera = TurnoReservaSecretariaDTO.builder()
                .doctorId(doctor.getId())
                .especialidadId(cardiologia.getId())
                .fechaHora(LocalDateTime.of(manana, hora))
                .dni(paciente.getDni())
                .nombre(paciente.getNombre())
                .apellido(paciente.getApellido())
                .telefono(paciente.getTelefono())
                .tieneObraSocial(false)
                .build();

        turnoService.reservarTurnoSecretaria(primera);

        TurnoReservaSecretariaDTO segunda = TurnoReservaSecretariaDTO.builder()
                .doctorId(doctor.getId())
                .especialidadId(cardiologia.getId())
                .fechaHora(LocalDateTime.of(manana, hora))
                .dni(otroPaciente.getDni())
                .nombre(otroPaciente.getNombre())
                .apellido(otroPaciente.getApellido())
                .telefono(otroPaciente.getTelefono())
                .tieneObraSocial(false)
                .build();

        assertThatThrownBy(() -> turnoService.reservarTurnoSecretaria(segunda))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("disponible");
    }
}
