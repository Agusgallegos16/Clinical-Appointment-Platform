package com.consultorio.service;

import com.consultorio.domain.*;
import com.consultorio.dto.CancelarTurnoDTO;
import com.consultorio.dto.PacienteResumenEstadisticasDTO;
import com.consultorio.dto.TurnoBusquedaSecretariaDTO;
import com.consultorio.dto.TurnoReservaDTO;
import com.consultorio.dto.TurnoReservaSecretariaDTO;
import com.consultorio.dto.TurnoResponseDTO;
import com.consultorio.event.TurnoCanceladoEvent;
import com.consultorio.event.TurnoReservadoEvent;
import com.consultorio.exception.CancelacionTardiaException;
import com.consultorio.exception.PerfilIncompletoException;
import com.consultorio.repository.TurnoRepository;
import com.consultorio.security.SecurityUtils;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Predicate;
import org.hibernate.query.criteria.HibernateCriteriaBuilder;
import org.hibernate.query.criteria.JpaExpression;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
public class TurnoService {

    private static final Logger log = LoggerFactory.getLogger(TurnoService.class);
    private static final ZoneId DEFAULT_CLINIC_ZONE = ZoneId.of("America/Argentina/Buenos_Aires");
    private static final Pattern NUMERIC_DNI_QUERY_PATTERN = Pattern.compile("^[0-9.\\s-]+$");
    private static final int MIN_BUSQUEDA_LENGTH = 2;
    private static final int MAX_BUSQUEDA_LENGTH = 100;
    private static final int MAX_BUSQUEDA_PAGE_SIZE = 50;
    private static final List<EstadoTurno> ESTADOS_ACTIVOS_PROXIMO_TURNO =
            List.of(EstadoTurno.CONFIRMADO, EstadoTurno.PENDIENTE);

    @Value("${app.clinic.phone:+54 11 1234-5678}")
    private String clinicPhone = "+54 11 1234-5678";

    private final TurnoRepository turnoRepository;
    private final PacienteService pacienteService;
    private final DoctorService doctorService;
    private final EspecialidadService especialidadService;
    private final SecurityUtils securityUtils;
    private final ApplicationEventPublisher eventPublisher;
    private final AuditLogService auditLogService;
    private final Clock clock;

    public TurnoService(TurnoRepository turnoRepository,
                        PacienteService pacienteService,
                        DoctorService doctorService,
                        EspecialidadService especialidadService,
                        SecurityUtils securityUtils,
                        ApplicationEventPublisher eventPublisher,
                        AuditLogService auditLogService) {
        this(turnoRepository, pacienteService, doctorService, especialidadService,
                securityUtils, eventPublisher, auditLogService, Clock.system(DEFAULT_CLINIC_ZONE));
    }

    @Autowired
    public TurnoService(TurnoRepository turnoRepository,
                        PacienteService pacienteService,
                        DoctorService doctorService,
                        EspecialidadService especialidadService,
                        SecurityUtils securityUtils,
                        ApplicationEventPublisher eventPublisher,
                        AuditLogService auditLogService,
                        Clock clock) {
        this.turnoRepository = turnoRepository;
        this.pacienteService = pacienteService;
        this.doctorService = doctorService;
        this.especialidadService = especialidadService;
        this.securityUtils = securityUtils;
        this.eventPublisher = eventPublisher;
        this.auditLogService = auditLogService;
        this.clock = clock != null ? clock : Clock.system(DEFAULT_CLINIC_ZONE);
    }

    @Transactional
    public TurnoResponseDTO reservarTurno(TurnoReservaDTO dto) {
        if (dto.getFechaHora() == null || dto.getFechaHora().isBefore(LocalDateTime.now(clock))) {
            throw new IllegalArgumentException("No se pueden reservar turnos para fechas o momentos del pasado.");
        }

        Paciente paciente = pacienteService.obtenerPorId(dto.getPacienteId());
        Doctor doctor = doctorService.obtenerPorIdConBloqueo(dto.getDoctorId());
        Especialidad especialidad = especialidadService.obtenerPorId(dto.getEspecialidadId());

        // Control de Seguridad IDOR: El paciente autenticado solo puede reservar para sí mismo (salvo ADMIN)
        String emailAutenticado = securityUtils.obtenerEmailUsuarioAutenticado();
        if (emailAutenticado == null) {
            throw new AccessDeniedException("Debe incluir un Token JWT válido en el encabezado Authorization para realizar esta acción.");
        }

        boolean esAdmin = securityUtils.esAdmin();
        boolean esSecretaria = securityUtils.esSecretaria();
        boolean esSuPaciente = paciente.getUsuario() != null && paciente.getUsuario().getEmail().equalsIgnoreCase(emailAutenticado);
        boolean esTutor = paciente.getTutor() != null && paciente.getTutor().getUsuario() != null && paciente.getTutor().getUsuario().getEmail().equalsIgnoreCase(emailAutenticado);

        if (!esAdmin && !esSecretaria && !esSuPaciente && !esTutor) {
            throw new AccessDeniedException("Acceso denegado: No tiene permisos para agendar turnos a nombre de este paciente.");
        }

        if (!esAdmin && !esSecretaria && doctor.isTieneAdvertenciaBloqueante()) {
            String msgBloqueo = (doctor.getMensajeAdvertenciaBloqueante() != null && !doctor.getMensajeAdvertenciaBloqueante().isBlank())
                    ? doctor.getMensajeAdvertenciaBloqueante().trim()
                    : "Este profesional no admite autogestión de turnos en este momento. Por favor comuníquese con secretaría.";
            throw new IllegalStateException(msgBloqueo);
        }

        if (!paciente.isPerfilCompleto()) {
            throw new PerfilIncompletoException(
                    "El perfil del paciente debe estar completo (DNI, teléfono y fecha de nacimiento) para poder reservar un turno.",
                    paciente.getCamposFaltantes()
            );
        }

        Turno turno = validarYConstruirTurno(doctor, especialidad, paciente, dto.getFechaHora(), dto.getTieneObraSocial(), dto.getObraSocial(), dto.getMotivoConsulta());

        Turno guardado;
        try {
            guardado = turnoRepository.saveAndFlush(turno);
        } catch (org.springframework.dao.DataIntegrityViolationException dive) {
            throw new IllegalStateException("El horario seleccionado acaba de ser reservado por otro usuario. Por favor elija otro turno disponible.");
        }

        TurnoResponseDTO responseDTO = mapearResponseDTO(guardado);

        String emailDestino = obtenerEmailNotificacionPaciente(guardado.getPaciente());
        eventPublisher.publishEvent(new TurnoReservadoEvent(guardado.getId(), emailDestino));

        return responseDTO;
    }

    @Transactional
    public TurnoResponseDTO reservarTurnoSecretaria(TurnoReservaSecretariaDTO dto) {
        if (dto.getFechaHora() == null || dto.getFechaHora().isBefore(LocalDateTime.now(clock))) {
            throw new IllegalArgumentException("No se pueden reservar turnos para fechas o momentos del pasado.");
        }

        Doctor doctor = doctorService.obtenerPorIdConBloqueo(dto.getDoctorId());
        Especialidad especialidad = especialidadService.obtenerPorId(dto.getEspecialidadId());

        Paciente paciente = pacienteService.obtenerORegistrarPacienteExpress(
                dto.getNombre(), dto.getApellido(), dto.getDni(), dto.getTelefono(), dto.getEmail(), dto.getFechaNacimiento()
        );

        Turno turno = validarYConstruirTurno(doctor, especialidad, paciente, dto.getFechaHora(), dto.getTieneObraSocial(), dto.getObraSocial(), dto.getMotivoConsulta());

        Turno guardado;
        try {
            guardado = turnoRepository.saveAndFlush(turno);
        } catch (org.springframework.dao.DataIntegrityViolationException dive) {
            throw new IllegalStateException("El horario seleccionado acaba de ser reservado por otro usuario. Por favor elija otro turno disponible.");
        }

        TurnoResponseDTO responseDTO = mapearResponseDTO(guardado);

        String emailDestino = (dto.getEmail() != null && !dto.getEmail().trim().isEmpty())
                ? dto.getEmail().trim()
                : obtenerEmailNotificacionPaciente(guardado.getPaciente());

        eventPublisher.publishEvent(new TurnoReservadoEvent(guardado.getId(), emailDestino));

        return responseDTO;
    }

    @Transactional
    public TurnoResponseDTO cancelarTurno(UUID turnoId) {
        return cancelarTurno(turnoId, null);
    }

    @Transactional
    public TurnoResponseDTO cancelarTurno(UUID turnoId, CancelarTurnoDTO dto) {
        Turno turno = turnoRepository.findByIdForUpdate(turnoId)
                .orElseThrow(() -> new IllegalArgumentException("Turno no encontrado con ID: " + turnoId));

        // Control de Seguridad IDOR: Solo el paciente, su tutor, doctor dueño del turno o ADMIN pueden cancelarlo
        String emailAutenticado = securityUtils.obtenerEmailUsuarioAutenticado();
        if (emailAutenticado == null) {
            throw new AccessDeniedException("Debe incluir un Token JWT válido en el encabezado Authorization para realizar esta acción.");
        }

        boolean esAdmin = securityUtils.esAdmin();
        boolean esSecretaria = securityUtils.esSecretaria();
        boolean esSuPaciente = turno.getPaciente().getUsuario() != null && turno.getPaciente().getUsuario().getEmail().equalsIgnoreCase(emailAutenticado);
        boolean esTutor = turno.getPaciente().getTutor() != null && turno.getPaciente().getTutor().getUsuario() != null && turno.getPaciente().getTutor().getUsuario().getEmail().equalsIgnoreCase(emailAutenticado);
        boolean esSuDoctor = turno.getDoctor().getUsuario().getEmail().equalsIgnoreCase(emailAutenticado);

        if (!esAdmin && !esSecretaria && !esSuPaciente && !esTutor && !esSuDoctor) {
            throw new AccessDeniedException("Acceso denegado: No tiene permisos para cancelar este turno.");
        }

        boolean esStaff = esAdmin || esSecretaria || esSuDoctor;

        // Regla de Negocio: Anticipación Mínima (24 horas) para cancelaciones de Pacientes
        if (!esStaff) {
            LocalDateTime ahora = LocalDateTime.now(clock);
            LocalDateTime fechaHoraTurno = turno.getFechaHora();
            if (fechaHoraTurno == null || fechaHoraTurno.isBefore(ahora.plusHours(24))) {
                String mensaje = String.format(
                        "No es posible cancelar el turno con menos de 24 horas de anticipación. Por favor, comuníquese telefónicamente con el instituto al %s para gestionar su solicitud.",
                        clinicPhone
                );
                throw new CancelacionTardiaException(mensaje);
            }
        }

        String motivo = (dto != null && dto.getMotivo() != null) ? dto.getMotivo().trim() : null;

        if (esStaff && (motivo == null || motivo.isBlank())) {
            throw new IllegalArgumentException("Debe ingresar una justificación obligatoria para cancelar el turno del paciente.");
        }

        turno.cancelar(motivo, esStaff);
        Turno actualizado = turnoRepository.save(turno);

        // Identificación de rol y emisor para trazabilidad y auditoría
        String rolCancelador;
        String nombreCancelador;
        if (esAdmin) {
            rolCancelador = "ADMIN";
            nombreCancelador = "Administración";
        } else if (esSecretaria) {
            rolCancelador = "SECRETARIA";
            nombreCancelador = "Secretaría";
        } else if (esSuDoctor) {
            rolCancelador = "DOCTOR";
            nombreCancelador = "Dr/a. " + actualizado.getDoctor().getNombre() + " " + actualizado.getDoctor().getApellido();
        } else if (esTutor) {
            rolCancelador = "TUTOR";
            nombreCancelador = "Tutor legal";
        } else {
            rolCancelador = "PACIENTE";
            nombreCancelador = actualizado.getPaciente().getNombre() + " " + actualizado.getPaciente().getApellido();
        }

        String emailPaciente = obtenerEmailNotificacionPaciente(actualizado.getPaciente());
        String nombrePaciente = actualizado.getPaciente().getNombre() + " " + actualizado.getPaciente().getApellido();
        String emailDoctor = (actualizado.getDoctor() != null && actualizado.getDoctor().getUsuario() != null)
                ? actualizado.getDoctor().getUsuario().getEmail()
                : null;
        String nombreDoctor = actualizado.getDoctor() != null
                ? actualizado.getDoctor().getNombre() + " " + actualizado.getDoctor().getApellido()
                : "Profesional Médico";
        String nombreEspecialidad = actualizado.getEspecialidad() != null
                ? actualizado.getEspecialidad().getNombre()
                : "Consulta General";

        TurnoCanceladoEvent event = new TurnoCanceladoEvent(
                actualizado.getId(),
                actualizado.getMotivoCancelacion(),
                rolCancelador,
                nombreCancelador,
                emailPaciente,
                nombrePaciente,
                emailDoctor,
                nombreDoctor,
                nombreEspecialidad,
                actualizado.getFechaHora(),
                actualizado.getGoogleEventId(),
                actualizado.getGoogleEventIdDoctor()
        );

        eventPublisher.publishEvent(event);
        if (auditLogService != null) {
            auditLogService.record("TURNO_CANCELLED", "SUCCESS", securityUtils.obtenerIdUsuarioAutenticado(), rolCancelador,
                    "TURNO", String.valueOf(actualizado.getId()), "Appointment cancelled by " + rolCancelador);
        }

        return mapearResponseDTO(actualizado);
    }

    @Transactional
    public TurnoResponseDTO cancelarTurnoPorDoctor(UUID turnoId, String motivoCancelacion) {
        return cancelarTurno(turnoId, new CancelarTurnoDTO(motivoCancelacion));
    }

    @Transactional
    public TurnoResponseDTO cambiarEstadoTurno(UUID turnoId, EstadoTurno nuevoEstado) {
        Turno turno = turnoRepository.findByIdForUpdate(turnoId)
                .orElseThrow(() -> new IllegalArgumentException("Turno no encontrado con ID: " + turnoId));
        securityUtils.verificarAccesoDoctor(turno.getDoctor(), false);

        turno.transicionarA(nuevoEstado, LocalDateTime.now(clock));
        Turno actualizado = turnoRepository.save(turno);
        if (auditLogService != null) {
            String actorRole = securityUtils.esAdmin() ? "ADMIN" : "DOCTOR";
            auditLogService.record("TURNO_STATUS_CHANGED", "SUCCESS", securityUtils.obtenerIdUsuarioAutenticado(), actorRole,
                    "TURNO", String.valueOf(actualizado.getId()), "Appointment status changed to " + nuevoEstado.name());
        }
        return mapearResponseDTO(actualizado);
    }

    public List<TurnoResponseDTO> obtenerTurnosPorPaciente(UUID pacienteId) {
        verificarPermisoLecturaTurnosPaciente(pacienteId);

        return turnoRepository.findByPacienteIdOrderByFechaHoraDesc(pacienteId)
                .stream()
                .map(this::mapearResponseDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public Optional<TurnoResponseDTO> obtenerProximoTurnoPorPaciente(UUID pacienteId) {
        verificarPermisoLecturaTurnosPaciente(pacienteId);

        LocalDateTime ahora = LocalDateTime.now(clock);
        return turnoRepository
                .findFirstByPacienteIdAndEstadoInAndFechaHoraAfterOrderByFechaHoraAsc(
                        pacienteId, ESTADOS_ACTIVOS_PROXIMO_TURNO, ahora)
                .map(this::mapearResponseDTO);
    }

    private void verificarPermisoLecturaTurnosPaciente(UUID pacienteId) {
        Paciente paciente = pacienteService.obtenerPorId(pacienteId);

        // Control de Seguridad IDOR: El paciente solo puede listar sus propios turnos (salvo ADMIN)
        String emailAutenticado = securityUtils.obtenerEmailUsuarioAutenticado();
        if (emailAutenticado == null) {
            throw new AccessDeniedException("Debe incluir un Token JWT válido en el encabezado Authorization para realizar esta acción.");
        }

        boolean esAdmin = securityUtils.esAdmin();
        boolean esSecretaria = securityUtils.esSecretaria();
        boolean esSuPaciente = paciente.getUsuario() != null && paciente.getUsuario().getEmail().equalsIgnoreCase(emailAutenticado);
        boolean esTutor = paciente.getTutor() != null && paciente.getTutor().getUsuario() != null && paciente.getTutor().getUsuario().getEmail().equalsIgnoreCase(emailAutenticado);
        boolean esSuMedicoTratante = turnoRepository.existsByDoctorUsuarioEmailIgnoreCaseAndPacienteId(emailAutenticado, pacienteId);

        if (!esAdmin && !esSecretaria && !esSuPaciente && !esTutor && !esSuMedicoTratante) {
            throw new AccessDeniedException("Acceso denegado: No tiene permiso para consultar los turnos de este paciente.");
        }
    }

    private static final long MAX_DIAS_RANGO_AGENDA = 93L;

    private void verificarPermisoAgendaDoctor(Doctor doctor) {
        String emailAutenticado = securityUtils.obtenerEmailUsuarioAutenticado();
        if (emailAutenticado == null) {
            throw new AccessDeniedException("Debe incluir un Token JWT válido en el encabezado Authorization para realizar esta acción.");
        }

        boolean esAdmin = securityUtils.esAdmin();
        boolean esSecretaria = securityUtils.esSecretaria();
        if (!esAdmin && !esSecretaria && !doctor.getUsuario().getEmail().equalsIgnoreCase(emailAutenticado)) {
            throw new AccessDeniedException("Acceso denegado: No tiene permiso para ver la agenda de otro profesional.");
        }
    }

    public List<TurnoResponseDTO> obtenerAgendaDoctor(UUID doctorId, LocalDate fecha) {
        Doctor doctor = doctorService.obtenerPorId(doctorId);
        verificarPermisoAgendaDoctor(doctor);

        LocalDateTime inicio = fecha.atStartOfDay();
        LocalDateTime fin = fecha.atTime(23, 59, 59);

        return turnoRepository.findByDoctorIdAndFechaHoraBetweenAndEstadoNotOrderByFechaHoraAsc(
                        doctorId, inicio, fin, EstadoTurno.CANCELADO)
                .stream()
                .map(this::mapearResponseDTO)
                .sorted((t1, t2) -> {
                    boolean p1 = t1.getEstado() == EstadoTurno.CONFIRMADO || t1.getEstado() == EstadoTurno.PENDIENTE;
                    boolean p2 = t2.getEstado() == EstadoTurno.CONFIRMADO || t2.getEstado() == EstadoTurno.PENDIENTE;
                    if (p1 && !p2) return -1;
                    if (!p1 && p2) return 1;
                    return t1.getFechaHora().compareTo(t2.getFechaHora());
                })
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<TurnoResponseDTO> obtenerAgendaDoctorRango(UUID doctorId, LocalDate desde, LocalDate hasta) {
        Doctor doctor = doctorService.buscarPorId(doctorId).orElse(null);
        securityUtils.verificarAccesoDoctor(doctor, true);
        if (doctor == null) {
            throw new IllegalArgumentException("Doctor no encontrado con ID: " + doctorId);
        }

        if (desde == null || hasta == null) {
            throw new IllegalArgumentException("Las fechas 'desde' y 'hasta' son obligatorias.");
        }
        if (hasta.isBefore(desde)) {
            throw new IllegalArgumentException("La fecha 'hasta' no puede ser anterior a 'desde'.");
        }
        if (ChronoUnit.DAYS.between(desde, hasta) > MAX_DIAS_RANGO_AGENDA) {
            throw new IllegalArgumentException("El rango de fechas no puede superar los " + MAX_DIAS_RANGO_AGENDA + " días.");
        }

        LocalDateTime inicio = desde.atStartOfDay();
        LocalDateTime fin = hasta.atTime(23, 59, 59);

        return turnoRepository.findByDoctorIdAndFechaHoraBetweenAndEstadoNotOrderByFechaHoraAsc(
                        doctorId, inicio, fin, EstadoTurno.CANCELADO)
                .stream()
                .map(this::mapearResponseDTO)
                .collect(Collectors.toList());
    }

    public List<TurnoResponseDTO> obtenerAgendaDoctorInterno(UUID doctorId, LocalDate fecha) {
        LocalDateTime inicio = fecha.atStartOfDay();
        LocalDateTime fin = fecha.atTime(23, 59, 59);

        return turnoRepository.findByDoctorIdAndFechaHoraBetweenAndEstadoNotOrderByFechaHoraAsc(
                        doctorId, inicio, fin, EstadoTurno.CANCELADO)
                .stream()
                .map(this::mapearResponseDTO)
                .collect(Collectors.toList());
    }

    public List<TurnoResponseDTO> obtenerTurnosRangoDoctor(UUID doctorId, LocalDate desde, LocalDate hasta) {
        LocalDateTime inicio = desde.atStartOfDay();
        LocalDateTime fin = hasta.atTime(23, 59, 59);

        return turnoRepository.findByDoctorIdAndFechaHoraBetweenOrderByFechaHoraAsc(doctorId, inicio, fin)
                .stream()
                .map(this::mapearResponseDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<LocalDateTime[]> obtenerRangosOcupadosDoctor(UUID doctorId, LocalDate fecha) {
        LocalDateTime inicioDia = fecha.atStartOfDay();
        LocalDateTime finDia = fecha.atTime(23, 59, 59);
        return turnoRepository.findByDoctorIdAndFechaHoraBetweenAndEstadoNot(
                        doctorId, inicioDia, finDia, EstadoTurno.CANCELADO)
                .stream()
                .map(t -> new LocalDateTime[]{t.getFechaHora(), t.getFechaHoraFin()})
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<LocalDateTime[]> obtenerRangosOcupadosDoctorDesde(UUID doctorId, LocalDateTime desde) {
        return turnoRepository.findByDoctorIdAndFechaHoraGreaterThanEqualAndEstadoNot(
                        doctorId, desde, EstadoTurno.CANCELADO)
                .stream()
                .map(t -> new LocalDateTime[]{t.getFechaHora(), t.getFechaHoraFin()})
                .collect(Collectors.toList());
    }

    public Set<LocalTime> obtenerHorasOcupadasDoctor(UUID doctorId, LocalDate fecha) {
        LocalDateTime inicioDia = fecha.atStartOfDay();
        LocalDateTime finDia = fecha.atTime(23, 59, 59);
        List<Turno> turnosOcupados = turnoRepository.findByDoctorIdAndFechaHoraBetweenAndEstadoNot(
                doctorId, inicioDia, finDia, EstadoTurno.CANCELADO);
        return turnosOcupados.stream()
                .map(t -> t.getFechaHora().toLocalTime())
                .collect(Collectors.toSet());
    }

    @Transactional(readOnly = true)
    public Set<LocalDateTime> obtenerFechasHorasOcupadasDoctorDesde(UUID doctorId, LocalDateTime desde) {
        return turnoRepository.findFechasHorasByDoctorIdAndFechaHoraGreaterThanEqualAndEstadoNot(
                doctorId, desde, EstadoTurno.CANCELADO);
    }

    @Transactional(readOnly = true)
    public PacienteResumenEstadisticasDTO obtenerEstadisticasPaciente(UUID pacienteId) {
        Paciente paciente = pacienteService.obtenerPorId(pacienteId);

        List<Turno> turnos = turnoRepository.findByPacienteIdOrderByFechaHoraDesc(pacienteId);

        int total = turnos.size();
        int completados = (int) turnos.stream().filter(t -> t.getEstado() == EstadoTurno.COMPLETADO).count();
        int ausentes = (int) turnos.stream().filter(t -> t.getEstado() == EstadoTurno.AUSENTE).count();
        int cancelados = (int) turnos.stream().filter(t -> t.getEstado() == EstadoTurno.CANCELADO).count();
        int pendientes = (int) turnos.stream()
                .filter(t -> t.getEstado() == EstadoTurno.CONFIRMADO || t.getEstado() == EstadoTurno.PENDIENTE).count();

        double pctCompletados = total > 0 ? Math.round((completados * 100.0 / total) * 10.0) / 10.0 : 0.0;
        double pctAusentes = total > 0 ? Math.round((ausentes * 100.0 / total) * 10.0) / 10.0 : 0.0;
        double pctCancelados = total > 0 ? Math.round((cancelados * 100.0 / total) * 10.0) / 10.0 : 0.0;
        double pctPendientes = total > 0 ? Math.round((pendientes * 100.0 / total) * 10.0) / 10.0 : 0.0;

        return PacienteResumenEstadisticasDTO.builder()
                .id(paciente.getId())
                .nombre(paciente.getNombre())
                .apellido(paciente.getApellido())
                .dni(String.valueOf(paciente.getDni()))
                .telefono(paciente.getTelefono())
                .email(paciente.getEmail() != null ? paciente.getEmail() : "")
                .fechaNacimiento(paciente.getFechaNacimiento())
                .edad(paciente.getEdad())
                .totalTurnos(total)
                .totalCompletados(completados)
                .totalAusentes(ausentes)
                .totalCancelados(cancelados)
                .totalPendientes(pendientes)
                .porcentajeCompletados(pctCompletados)
                .porcentajeAusentes(pctAusentes)
                .porcentajeCancelados(pctCancelados)
                .porcentajePendientes(pctPendientes)
                .build();
    }

    private Turno validarYConstruirTurno(Doctor doctor, Especialidad especialidad, Paciente paciente,
                                         LocalDateTime fechaHora, Boolean tieneOS, String osIngresada, String motivo) {
        boolean atiendeEspecialidad = doctor.getEspecialidades().stream()
                .anyMatch(e -> e.getId().equals(especialidad.getId()));

        if (!atiendeEspecialidad) {
            throw new IllegalArgumentException("El doctor " + doctor.getNombre() + " " + doctor.getApellido() +
                    " no atiende la especialidad seleccionada (" + especialidad.getNombre() + ").");
        }

        if (turnoRepository.existsByPacienteIdAndFechaHoraAndEstadoNot(paciente.getId(), fechaHora, EstadoTurno.CANCELADO)) {
            throw new IllegalStateException("El paciente ya posee una cita médica agendada para este mismo día y horario.");
        }

        if (turnoRepository.existsByDoctorIdAndFechaHoraAndEstadoNot(doctor.getId(), fechaHora, EstadoTurno.CANCELADO)) {
            throw new IllegalStateException("El horario seleccionado ya no se encuentra disponible.");
        }

        boolean slotConfigurado = doctor.isDisponibleParaTurnos() &&
                doctorService.existeSlotActivo(doctor.getId(), fechaHora.toLocalDate(), fechaHora.toLocalTime());
        if (!slotConfigurado) {
            throw new IllegalStateException("El horario seleccionado ya no se encuentra configurado o fue deshabilitado por el profesional.");
        }

        boolean slotCompatibleEspecialidad = doctorService.existeSlotActivoParaEspecialidad(
                doctor.getId(), fechaHora.toLocalDate(), fechaHora.toLocalTime(), especialidad.getId());
        if (!slotCompatibleEspecialidad) {
            throw new IllegalStateException("El horario seleccionado no está habilitado para la especialidad " + especialidad.getNombre() + ".");
        }

        int duracionMinutos = doctorService
                .buscarSlotCompatible(doctor.getId(), fechaHora.toLocalDate(), fechaHora.toLocalTime(), especialidad.getId())
                .map(SlotHorario::getDuracionMinutos)
                .filter(d -> d > 0)
                .orElse(30);

        LocalDateTime nuevoFin = fechaHora.plusMinutes(duracionMinutos);
        LocalDateTime inicioDia = fechaHora.toLocalDate().atStartOfDay();
        LocalDateTime finDia = fechaHora.toLocalDate().atTime(23, 59, 59);

        List<Turno> turnosActivosDoctor = turnoRepository.findByDoctorIdAndFechaHoraBetweenAndEstadoNot(
                doctor.getId(), inicioDia, finDia, EstadoTurno.CANCELADO);
        if (turnosActivosDoctor != null && turnosActivosDoctor.stream()
                .anyMatch(t -> haySolapamiento(fechaHora, nuevoFin, t.getFechaHora(), t.getFechaHoraFin()))) {
            throw new IllegalStateException("El horario seleccionado se superpone con otro turno ya reservado.");
        }

        List<Turno> turnosActivosPaciente = turnoRepository.findByPacienteIdAndFechaHoraBetweenAndEstadoNot(
                paciente.getId(), inicioDia, finDia, EstadoTurno.CANCELADO);
        if (turnosActivosPaciente != null && turnosActivosPaciente.stream()
                .anyMatch(t -> haySolapamiento(fechaHora, nuevoFin, t.getFechaHora(), t.getFechaHoraFin()))) {
            throw new IllegalStateException("El paciente ya posee una cita médica agendada para este mismo día y horario.");
        }

        boolean poseeOS = tieneOS != null && tieneOS;
        String osNombre = poseeOS
                ? (osIngresada != null && !osIngresada.trim().isEmpty() ? osIngresada.trim() : "Obra Social")
                : "Particular / Sin Obra Social";

        return Turno.builder()
                .paciente(paciente)
                .doctor(doctor)
                .especialidad(especialidad)
                .fechaHora(fechaHora)
                .duracionMinutos(duracionMinutos)
                .estado(EstadoTurno.CONFIRMADO)
                .motivoConsulta(motivo)
                .tieneObraSocial(poseeOS)
                .obraSocial(osNombre)
                .build();
    }

    private boolean haySolapamiento(LocalDateTime inicioA, LocalDateTime finA, LocalDateTime inicioB, LocalDateTime finB) {
        if (inicioA == null || finA == null || inicioB == null || finB == null) {
            return false;
        }
        return inicioA.isBefore(finB) && inicioB.isBefore(finA);
    }

    private String obtenerEmailNotificacionPaciente(Paciente paciente) {
        if (paciente == null) return null;

        if (paciente.getUsuario() != null && paciente.getUsuario().getEmail() != null && !paciente.getUsuario().getEmail().trim().isEmpty()) {
            return paciente.getUsuario().getEmail();
        }

        Paciente pacientePersistido = pacienteService.obtenerPorId(paciente.getId());
        if (pacientePersistido.getUsuario() != null && pacientePersistido.getUsuario().getEmail() != null) {
            return pacientePersistido.getUsuario().getEmail();
        }

        if (pacientePersistido.getTutor() != null && pacientePersistido.getTutor().getId() != null) {
            Paciente tutorCompleto = pacienteService.obtenerPorId(pacientePersistido.getTutor().getId());
            if (tutorCompleto != null && tutorCompleto.getUsuario() != null && tutorCompleto.getUsuario().getEmail() != null) {
                return tutorCompleto.getUsuario().getEmail();
            }
        }

        if (pacientePersistido.getEmail() != null && !pacientePersistido.getEmail().trim().isEmpty()) {
            return pacientePersistido.getEmail().trim();
        }

        return null;
    }

    public TurnoResponseDTO mapearResponseDTO(Turno turno) {
        return TurnoResponseDTO.builder()
                .id(turno.getId())
                .pacienteId(turno.getPaciente().getId())
                .pacienteNombre(turno.getPaciente().getNombre() + " " + turno.getPaciente().getApellido())
                .doctorId(turno.getDoctor().getId())
                .doctorNombre(turno.getDoctor().getNombre() + " " + turno.getDoctor().getApellido())
                .especialidadId(turno.getEspecialidad() != null ? turno.getEspecialidad().getId() : null)
                .especialidadNombre(turno.getEspecialidad() != null ? turno.getEspecialidad().getNombre() : null)
                .fechaHora(turno.getFechaHora())
                .duracionMinutos(turno.getDuracionMinutosEfectiva())
                .estado(turno.getEstado())
                .motivoConsulta(turno.getMotivoConsulta())
                .motivoCancelacion(turno.getMotivoCancelacion())
                .tieneObraSocial(turno.isTieneObraSocial())
                .obraSocial(turno.getObraSocial())
                .googleEventId(turno.getGoogleEventId())
                .build();
    }

    @Transactional(readOnly = true)
    public Page<TurnoBusquedaSecretariaDTO> buscarTurnosSecretaria(
            String query,
            AlcanceBusquedaTurno alcance,
            EstadoTurno estado,
            LocalDate fechaDesde,
            LocalDate fechaHasta,
            int page,
            int size) {
        return buscarTurnosConFiltros(query, alcance, estado, fechaDesde, fechaHasta, null, page, size);
    }

    @Transactional(readOnly = true)
    public Page<TurnoBusquedaSecretariaDTO> buscarTurnosDoctor(
            String query,
            AlcanceBusquedaTurno alcance,
            EstadoTurno estado,
            LocalDate fechaDesde,
            LocalDate fechaHasta,
            int page,
            int size) {
        String emailAutenticado = securityUtils.obtenerEmailUsuarioAutenticado();
        if (emailAutenticado == null || emailAutenticado.isBlank()) {
            throw new AccessDeniedException("Debe incluir un Token JWT válido en el encabezado Authorization para realizar esta acción.");
        }
        Doctor doctor = doctorService.obtenerPorUsuarioEmail(emailAutenticado);
        if (doctor == null || doctor.getId() == null) {
            throw new AccessDeniedException("No se pudo identificar al profesional autenticado.");
        }
        return buscarTurnosConFiltros(query, alcance, estado, fechaDesde, fechaHasta, doctor.getId(), page, size);
    }

    private Page<TurnoBusquedaSecretariaDTO> buscarTurnosConFiltros(
            String query,
            AlcanceBusquedaTurno alcance,
            EstadoTurno estado,
            LocalDate fechaDesde,
            LocalDate fechaHasta,
            UUID doctorIdFiltro,
            int page,
            int size) {

        if (query == null) {
            throw new IllegalArgumentException("Debe ingresar al menos 2 caracteres para buscar por nombre, apellido o DNI.");
        }

        String normalizado = query.trim().replaceAll("\\s+", " ");
        if (normalizado.length() < MIN_BUSQUEDA_LENGTH) {
            throw new IllegalArgumentException("Debe ingresar al menos 2 caracteres para buscar por nombre, apellido o DNI.");
        }
        if (normalizado.length() > MAX_BUSQUEDA_LENGTH) {
            throw new IllegalArgumentException("El criterio de búsqueda no puede superar los 100 caracteres.");
        }

        if (fechaDesde != null && fechaHasta != null && fechaDesde.isAfter(fechaHasta)) {
            throw new IllegalArgumentException("La fecha desde no puede ser posterior a la fecha hasta.");
        }

        AlcanceBusquedaTurno alcanceEfectivo = alcance != null ? alcance : AlcanceBusquedaTurno.PROXIMOS;
        int pageClamped = Math.max(0, page);
        int sizeClamped = Math.max(1, Math.min(size, MAX_BUSQUEDA_PAGE_SIZE));

        Sort sort = alcanceEfectivo == AlcanceBusquedaTurno.PROXIMOS
                ? Sort.by(Sort.Order.asc("fechaHora"), Sort.Order.asc("id"))
                : Sort.by(Sort.Order.desc("fechaHora"), Sort.Order.desc("id"));
        Pageable pageable = PageRequest.of(pageClamped, sizeClamped, sort);

        LocalDateTime ahora = LocalDateTime.now(clock);
        LocalDateTime desde = fechaDesde != null ? fechaDesde.atStartOfDay() : null;
        LocalDateTime hastaExclusivo = fechaHasta != null ? fechaHasta.plusDays(1).atStartOfDay() : null;

        if (alcanceEfectivo == AlcanceBusquedaTurno.PROXIMOS) {
            desde = (desde == null || desde.isBefore(ahora)) ? ahora : desde;
        } else if (alcanceEfectivo == AlcanceBusquedaTurno.PASADOS) {
            hastaExclusivo = (hastaExclusivo == null || hastaExclusivo.isAfter(ahora)) ? ahora : hastaExclusivo;
        }

        if (desde != null && hastaExclusivo != null && !desde.isBefore(hastaExclusivo)) {
            return Page.empty(pageable);
        }

        final LocalDateTime desdeFinal = desde;
        final LocalDateTime hastaExclusivoFinal = hastaExclusivo;
        final boolean esBusquedaPorDni = NUMERIC_DNI_QUERY_PATTERN.matcher(normalizado).matches();

        final Long dniExacto;
        final String dniPrefijo;
        final String textoPattern;

        if (esBusquedaPorDni) {
            String soloDigitos = normalizado.replaceAll("[^0-9]", "");
            if (soloDigitos.length() < MIN_BUSQUEDA_LENGTH) {
                throw new IllegalArgumentException("Debe ingresar al menos 2 dígitos para buscar por DNI.");
            }
            dniExacto = parseLongOrNull(soloDigitos);
            dniPrefijo = soloDigitos + "%";
            textoPattern = null;
        } else {
            String escaped = escapeLike(normalizado.toLowerCase(Locale.ROOT));
            dniExacto = null;
            dniPrefijo = null;
            textoPattern = "%" + escaped + "%";
        }

        Specification<Turno> spec = (root, cq, cb) -> {
            Join<Turno, Paciente> paciente = root.join("paciente", JoinType.INNER);
            List<Predicate> predicates = new ArrayList<>();

            if (doctorIdFiltro != null) {
                predicates.add(cb.equal(root.get("doctor").get("id"), doctorIdFiltro));
            }

            if (esBusquedaPorDni) {
                Path<Long> dniPath = paciente.get("dni");
                Expression<String> dniTexto = (cb instanceof HibernateCriteriaBuilder hcb && dniPath instanceof JpaExpression<?> jpaDni)
                        ? hcb.cast(jpaDni, String.class)
                        : dniPath.as(String.class);
                Predicate dniPrefijoPred = cb.like(dniTexto, dniPrefijo, '!');
                if (dniExacto != null) {
                    predicates.add(cb.or(cb.equal(dniPath, dniExacto), dniPrefijoPred));
                } else {
                    predicates.add(dniPrefijoPred);
                }
            } else {
                Expression<String> nombre = paciente.get("nombre");
                Expression<String> apellido = paciente.get("apellido");
                Expression<String> nombreApellido = cb.concat(cb.concat(nombre, " "), apellido);
                Expression<String> apellidoNombre = cb.concat(cb.concat(apellido, " "), nombre);

                predicates.add(cb.or(
                        cb.like(cb.lower(nombre), textoPattern, '!'),
                        cb.like(cb.lower(apellido), textoPattern, '!'),
                        cb.like(cb.lower(nombreApellido), textoPattern, '!'),
                        cb.like(cb.lower(apellidoNombre), textoPattern, '!')
                ));
            }

            if (estado != null) {
                predicates.add(cb.equal(root.get("estado"), estado));
            }
            if (desdeFinal != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("fechaHora"), desdeFinal));
            }
            if (hastaExclusivoFinal != null) {
                predicates.add(cb.lessThan(root.get("fechaHora"), hastaExclusivoFinal));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return turnoRepository.findAll(spec, pageable).map(this::mapearBusquedaSecretariaDTO);
    }

    private TurnoBusquedaSecretariaDTO mapearBusquedaSecretariaDTO(Turno turno) {
        Paciente paciente = turno.getPaciente();
        return TurnoBusquedaSecretariaDTO.builder()
                .id(turno.getId())
                .pacienteId(paciente.getId())
                .pacienteNombre(paciente.getNombre() + " " + paciente.getApellido())
                .pacienteDni(paciente.getDni())
                .pacienteTelefono(paciente.getTelefono())
                .pacienteEmail(paciente.getEmail())
                .doctorId(turno.getDoctor().getId())
                .doctorNombre(turno.getDoctor().getNombre() + " " + turno.getDoctor().getApellido())
                .especialidadId(turno.getEspecialidad() != null ? turno.getEspecialidad().getId() : null)
                .especialidadNombre(turno.getEspecialidad() != null ? turno.getEspecialidad().getNombre() : null)
                .fechaHora(turno.getFechaHora())
                .estado(turno.getEstado())
                .motivoConsulta(turno.getMotivoConsulta())
                .motivoCancelacion(turno.getMotivoCancelacion())
                .tieneObraSocial(turno.isTieneObraSocial())
                .obraSocial(turno.getObraSocial())
                .build();
    }

    private static String escapeLike(String value) {
        return value
                .replace("!", "!!")
                .replace("%", "!%")
                .replace("_", "!_");
    }

    private static Long parseLongOrNull(String digits) {
        try {
            return Long.parseLong(digits);
        } catch (NumberFormatException ex) {
            return null;
        }
    }
}
