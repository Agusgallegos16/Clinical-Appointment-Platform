package com.consultorio.controller;

import com.consultorio.domain.AlcanceBusquedaTurno;
import com.consultorio.domain.EstadoTurno;
import com.consultorio.dto.CancelarTurnoDTO;
import com.consultorio.dto.TurnoBusquedaSecretariaDTO;
import com.consultorio.dto.TurnoReservaDTO;
import com.consultorio.dto.TurnoReservaSecretariaDTO;
import com.consultorio.dto.TurnoResponseDTO;
import com.consultorio.service.TurnoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/turnos")
@Tag(name = "Gestión de Turnos", description = "Endpoints para reserva, cancelación y actualización del estado de turnos médicos.")
public class TurnoController {

    private final TurnoService turnoService;

    @Autowired
    public TurnoController(TurnoService turnoService) {
        this.turnoService = turnoService;
    }

    @PostMapping
    @PreAuthorize("hasRole('PACIENTE') or hasRole('ADMIN')")
    @Operation(summary = "Reservar un nuevo turno médico (PACIENTE / ADMIN)")
    public ResponseEntity<TurnoResponseDTO> reservarTurno(@Valid @RequestBody TurnoReservaDTO dto) {
        TurnoResponseDTO nuevoTurno = turnoService.reservarTurno(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(nuevoTurno);
    }

    @PostMapping("/secretaria")
    @PreAuthorize("hasRole('SECRETARIA') or hasRole('ADMIN')")
    @Operation(summary = "Reservar turno a nombre de paciente registrado o no registrado (SECRETARIA / ADMIN)")
    public ResponseEntity<TurnoResponseDTO> reservarTurnoSecretaria(@Valid @RequestBody TurnoReservaSecretariaDTO dto) {
        TurnoResponseDTO nuevoTurno = turnoService.reservarTurnoSecretaria(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(nuevoTurno);
    }

    @GetMapping("/secretaria/buscar")
    @PreAuthorize("hasRole('SECRETARIA') or hasRole('ADMIN')")
    @Operation(summary = "Buscar turnos por nombre, apellido o DNI del paciente para consultas puntuales (SECRETARIA / ADMIN)")
    public ResponseEntity<Page<TurnoBusquedaSecretariaDTO>> buscarTurnosSecretaria(
            @RequestParam(value = "q", required = false) String q,
            @RequestParam(value = "alcance", defaultValue = "PROXIMOS") AlcanceBusquedaTurno alcance,
            @RequestParam(value = "estado", required = false) EstadoTurno estado,
            @RequestParam(value = "fechaDesde", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaDesde,
            @RequestParam(value = "fechaHasta", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaHasta,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size) {
        return ResponseEntity.ok(turnoService.buscarTurnosSecretaria(
                q, alcance, estado, fechaDesde, fechaHasta, page, size));
    }

    @GetMapping("/doctor/buscar")
    @PreAuthorize("hasRole('DOCTOR')")
    @Operation(summary = "Buscar turnos propios por nombre, apellido o DNI del paciente (DOCTOR)")
    public ResponseEntity<Page<TurnoBusquedaSecretariaDTO>> buscarTurnosDoctor(
            @RequestParam(value = "q", required = false) String q,
            @RequestParam(value = "alcance", defaultValue = "PROXIMOS") AlcanceBusquedaTurno alcance,
            @RequestParam(value = "estado", required = false) EstadoTurno estado,
            @RequestParam(value = "fechaDesde", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaDesde,
            @RequestParam(value = "fechaHasta", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaHasta,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size) {
        return ResponseEntity.ok(turnoService.buscarTurnosDoctor(
                q, alcance, estado, fechaDesde, fechaHasta, page, size));
    }

    @GetMapping("/paciente/{pacienteId}")
    @PreAuthorize("@securityUtils.puedeAccederAPaciente(#pacienteId)")
    @Operation(summary = "Consultar el historial y turnos agendados de un paciente (PACIENTE / ADMIN / SECRETARIA / DOCTOR con relación asistencial)")
    public ResponseEntity<List<TurnoResponseDTO>> obtenerTurnosPorPaciente(@PathVariable UUID pacienteId) {
        return ResponseEntity.ok(turnoService.obtenerTurnosPorPaciente(pacienteId));
    }

    @GetMapping("/paciente/{pacienteId}/proximo")
    @PreAuthorize("@securityUtils.puedeAccederAPaciente(#pacienteId)")
    @Operation(summary = "Consultar el próximo turno vigente (futuro y activo) de un paciente (PACIENTE / ADMIN / SECRETARIA / DOCTOR con relación asistencial)")
    public ResponseEntity<TurnoResponseDTO> obtenerProximoTurnoPorPaciente(@PathVariable UUID pacienteId) {
        return turnoService.obtenerProximoTurnoPorPaciente(pacienteId)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PutMapping("/{id}/cancelar")
    @PreAuthorize("hasRole('PACIENTE') or hasRole('DOCTOR') or hasRole('ADMIN') or hasRole('SECRETARIA')")
    @Operation(summary = "Cancelar un turno agendado (PACIENTE / DOCTOR / ADMIN / SECRETARIA)")
    public ResponseEntity<TurnoResponseDTO> cancelarTurno(
            @PathVariable UUID id,
            @Valid @RequestBody(required = false) CancelarTurnoDTO dto) {
        return ResponseEntity.ok(turnoService.cancelarTurno(id, dto));
    }

    @PutMapping("/{id}/cancelar-doctor")
    @PreAuthorize("hasRole('DOCTOR') or hasRole('ADMIN') or hasRole('SECRETARIA')")
    @Operation(summary = "Cancelar un turno por parte del médico o secretaría con justificación obligatoria (DOCTOR / ADMIN / SECRETARIA)")
    public ResponseEntity<TurnoResponseDTO> cancelarTurnoPorDoctor(
            @PathVariable UUID id,
            @RequestParam(value = "motivo", required = false) String motivoParam,
            @Valid @RequestBody(required = false) CancelarTurnoDTO dto) {
        String motivoFinal = (dto != null && dto.getMotivo() != null && !dto.getMotivo().isBlank())
                ? dto.getMotivo()
                : motivoParam;
        return ResponseEntity.ok(turnoService.cancelarTurno(id, new CancelarTurnoDTO(motivoFinal)));
    }

    @PutMapping("/{id}/estado")
    @PreAuthorize("hasRole('DOCTOR') or hasRole('ADMIN')")
    @Operation(summary = "Actualizar el estado de un turno (ej. COMPLETADO, AUSENTE) (DOCTOR / ADMIN)")
    public ResponseEntity<TurnoResponseDTO> cambiarEstadoTurno(
            @PathVariable UUID id,
            @RequestParam EstadoTurno nuevoEstado) {
        return ResponseEntity.ok(turnoService.cambiarEstadoTurno(id, nuevoEstado));
    }
}
