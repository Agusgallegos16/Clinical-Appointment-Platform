package com.consultorio.repository;

import com.consultorio.domain.EstadoTurno;
import com.consultorio.domain.Turno;
import jakarta.persistence.LockModeType;
import jakarta.persistence.QueryHint;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.QueryHints;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

@Repository
public interface TurnoRepository extends JpaRepository<Turno, UUID>, JpaSpecificationExecutor<Turno> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @QueryHints({@QueryHint(name = "jakarta.persistence.lock.timeout", value = "3000")})
    @Query("SELECT t FROM Turno t WHERE t.id = :id")
    Optional<Turno> findByIdForUpdate(@Param("id") UUID id);

    @EntityGraph(attributePaths = {"paciente.usuario", "paciente.tutor.usuario", "doctor.usuario", "especialidad"})
    @Query("SELECT t FROM Turno t WHERE t.id = :id")
    Optional<Turno> findByIdWithRelaciones(@Param("id") UUID id);

    @EntityGraph(attributePaths = {"paciente", "doctor", "especialidad"})
    List<Turno> findByPacienteIdOrderByFechaHoraDesc(UUID pacienteId);

    @EntityGraph(attributePaths = {"paciente", "doctor", "especialidad"})
    Optional<Turno> findFirstByPacienteIdAndEstadoInAndFechaHoraAfterOrderByFechaHoraAsc(
            UUID pacienteId, Collection<EstadoTurno> estados, LocalDateTime ahora);

    @EntityGraph(attributePaths = {"paciente", "doctor", "especialidad"})
    List<Turno> findByDoctorIdAndFechaHoraBetweenOrderByFechaHoraAsc(
            UUID doctorId, LocalDateTime desde, LocalDateTime hasta);

    @EntityGraph(attributePaths = {"paciente", "doctor", "especialidad"})
    List<Turno> findByDoctorIdAndFechaHoraBetweenAndEstadoNot(
            UUID doctorId, LocalDateTime desde, LocalDateTime hasta, EstadoTurno estadoNoDeseado);

    List<Turno> findByPacienteIdAndFechaHoraBetweenAndEstadoNot(
            UUID pacienteId, LocalDateTime desde, LocalDateTime hasta, EstadoTurno estadoNoDeseado);

    List<Turno> findByDoctorIdAndFechaHoraGreaterThanEqualAndEstadoNot(
            UUID doctorId, LocalDateTime desde, EstadoTurno estadoNoDeseado);

    @EntityGraph(attributePaths = {"paciente", "doctor", "especialidad"})
    List<Turno> findByDoctorIdAndFechaHoraBetweenAndEstadoNotOrderByFechaHoraAsc(
            UUID doctorId, LocalDateTime desde, LocalDateTime hasta, EstadoTurno estadoNoDeseado);

    boolean existsByDoctorIdAndFechaHoraAndEstadoNot(
            UUID doctorId, LocalDateTime fechaHora, EstadoTurno estadoNoDeseado);

    boolean existsByDoctorIdAndFechaHoraGreaterThanEqualAndFechaHoraLessThanAndEstadoNot(
            UUID doctorId, LocalDateTime desde, LocalDateTime hastaExclusivo, EstadoTurno estadoNoDeseado);

    boolean existsByPacienteIdAndFechaHoraAndEstadoNot(
            UUID pacienteId, LocalDateTime fechaHora, EstadoTurno estadoNoDeseado);

    boolean existsByDoctorUsuarioEmailIgnoreCaseAndPacienteId(String doctorEmail, UUID pacienteId);

    @EntityGraph(attributePaths = {"paciente.usuario", "paciente.tutor.usuario", "doctor.usuario", "especialidad"})
    List<Turno> findByFechaHoraBetweenAndEstadoInAndRecordatorio48hsEnviadoFalse(
            LocalDateTime desde, LocalDateTime hasta, List<EstadoTurno> estados);

    @EntityGraph(attributePaths = {"paciente", "doctor.usuario", "especialidad"})
    List<Turno> findByFechaHoraBetweenAndEstadoNotOrderByFechaHoraAsc(
            LocalDateTime desde, LocalDateTime hasta, EstadoTurno estadoNoDeseado);

    @Query("SELECT t.fechaHora FROM Turno t " +
           "WHERE t.doctor.id = :doctorId AND t.fechaHora >= :desde AND t.estado <> :estadoExcluido")
    Set<LocalDateTime> findFechasHorasByDoctorIdAndFechaHoraGreaterThanEqualAndEstadoNot(
            @Param("doctorId") UUID doctorId,
            @Param("desde") LocalDateTime desde,
            @Param("estadoExcluido") EstadoTurno estadoExcluido);

    @Override
    @EntityGraph(attributePaths = {"paciente.usuario", "paciente.tutor.usuario", "doctor", "especialidad"})
    Page<Turno> findAll(Specification<Turno> spec, Pageable pageable);
}
