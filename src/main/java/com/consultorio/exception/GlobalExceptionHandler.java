package com.consultorio.exception;

import com.consultorio.dto.ApiErrorDTO;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.LockedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @Value("${app.clinic.phone:+54 11 1234-5678}")
    private String clinicPhone = "+54 11 1234-5678";

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiErrorDTO> handleValidationErrors(MethodArgumentNotValidException ex) {
        Map<String, String> errores = new HashMap<>();
        ex.getBindingResult().getFieldErrors().forEach(error ->
                errores.put(error.getField(), error.getDefaultMessage())
        );

        ApiErrorDTO errorDTO = ApiErrorDTO.builder()
                .timestamp(LocalDateTime.now())
                .status(HttpStatus.BAD_REQUEST.value())
                .error("Error de validación")
                .mensaje("La solicitud contiene campos inválidos.")
                .detalles(errores)
                .build();

        return ResponseEntity.badRequest().body(errorDTO);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiErrorDTO> handleIllegalArgument(IllegalArgumentException ex) {
        log.warn("Petición inválida: {}", ex.getMessage());

        ApiErrorDTO errorDTO = ApiErrorDTO.builder()
                .timestamp(LocalDateTime.now())
                .status(HttpStatus.BAD_REQUEST.value())
                .error("Petición inválida")
                .mensaje(ex.getMessage())
                .build();

        return ResponseEntity.badRequest().body(errorDTO);
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ApiErrorDTO> handleMethodArgumentTypeMismatch(MethodArgumentTypeMismatchException ex) {
        String paramName = ex.getName() != null ? ex.getName() : "parámetro";
        log.warn("Parámetro de consulta con formato o valor inválido: {}", paramName);

        ApiErrorDTO errorDTO = ApiErrorDTO.builder()
                .timestamp(LocalDateTime.now())
                .status(HttpStatus.BAD_REQUEST.value())
                .error("Parámetro inválido")
                .mensaje("El parámetro '" + paramName + "' tiene un valor o formato inválido.")
                .build();

        return ResponseEntity.badRequest().body(errorDTO);
    }

    @ExceptionHandler(PerfilIncompletoException.class)
    public ResponseEntity<Map<String, Object>> handlePerfilIncompleto(PerfilIncompletoException ex) {
        log.warn("Solicitud bloqueada por perfil incompleto: {}", ex.getMessage());

        Map<String, Object> response = new HashMap<>();
        response.put("timestamp", LocalDateTime.now());
        response.put("status", 428);
        response.put("error", "PERFIL_INCOMPLETO");
        response.put("mensaje", ex.getMessage());
        response.put("camposFaltantes", ex.getCamposFaltantes());

        return ResponseEntity.status(428).body(response);
    }

    @ExceptionHandler(CancelacionTardiaException.class)
    public ResponseEntity<Map<String, Object>> handleCancelacionTardia(CancelacionTardiaException ex) {
        log.warn("Cancelación fuera de término rechazada: {}", ex.getMessage());

        Map<String, Object> response = new HashMap<>();
        response.put("type", "about:blank");
        response.put("title", "Cancelación fuera de término");
        response.put("status", HttpStatus.CONFLICT.value());
        response.put("detail", ex.getMessage());
        response.put("mensaje", ex.getMessage());
        response.put("code", ex.getCodigo());
        response.put("telefonoContacto", clinicPhone);
        response.put("timestamp", LocalDateTime.now());

        return ResponseEntity.status(HttpStatus.CONFLICT).body(response);
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<ApiErrorDTO> handleIllegalState(IllegalStateException ex) {
        log.warn("Conflicto en solicitud: {}", ex.getMessage());

        ApiErrorDTO errorDTO = ApiErrorDTO.builder()
                .timestamp(LocalDateTime.now())
                .status(HttpStatus.CONFLICT.value())
                .error("Conflicto en la solicitud")
                .mensaje(ex.getMessage())
                .build();

        return ResponseEntity.status(HttpStatus.CONFLICT).body(errorDTO);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiErrorDTO> handleDataIntegrityViolation(DataIntegrityViolationException ex) {
        String errorMsg = ex.getMessage() != null ? ex.getMessage().toLowerCase() : "";
        String mensaje = "Error de integridad de datos. Verifique que los campos ingresados sean válidos y no dupliquen datos existentes.";
        HttpStatus status = HttpStatus.BAD_REQUEST;

        if (errorMsg.contains("delete") || errorMsg.contains("foreign key")) {
            mensaje = "No se puede eliminar el registro porque posee elementos asociados (doctores o turnos activos).";
        } else if (errorMsg.contains("dni")) {
            mensaje = "El DNI ingresado ya pertenece a otro registro en la base de datos.";
        } else if (errorMsg.contains("email") || errorMsg.contains("usuarios_email_key")) {
            mensaje = "El correo electrónico ingresado ya pertenece a otra cuenta registrada en el sistema.";
        } else if (errorMsg.contains("uk_turnos_doctor_fecha") || errorMsg.contains("turnos")) {
            mensaje = "El horario seleccionado acaba de ser reservado por otro usuario. Por favor elija otro turno disponible.";
            status = HttpStatus.CONFLICT;
        } else if (errorMsg.contains("usuarios_rol_check")) {
            mensaje = "La restricción SQL de roles en la base de datos está siendo actualizada. Por favor reintente la operación.";
        }

        log.warn("Restricción de integridad: {}", mensaje);

        ApiErrorDTO errorDTO = ApiErrorDTO.builder()
                .timestamp(LocalDateTime.now())
                .status(status.value())
                .error(status == HttpStatus.CONFLICT ? "Conflicto de Integridad" : "Restricción de integridad")
                .mensaje(mensaje)
                .build();

        return ResponseEntity.status(status).body(errorDTO);
    }

    @ExceptionHandler(TransicionEstadoTurnoException.class)
    public ResponseEntity<ApiErrorDTO> handleTransicionEstadoTurno(TransicionEstadoTurnoException ex) {
        log.warn("Transición de estado inválida: {}", ex.getMessage());

        ApiErrorDTO errorDTO = ApiErrorDTO.builder()
                .timestamp(LocalDateTime.now())
                .status(HttpStatus.UNPROCESSABLE_ENTITY.value())
                .error("Transición de estado inválida")
                .mensaje(ex.getMessage())
                .build();

        return ResponseEntity.status(HttpStatus.UNPROCESSABLE_ENTITY).body(errorDTO);
    }

    @ExceptionHandler(ReglaNegocioTurnoException.class)
    public ResponseEntity<ApiErrorDTO> handleReglaNegocioTurno(ReglaNegocioTurnoException ex) {
        log.warn("Regla de negocio infringida: {}", ex.getMessage());

        ApiErrorDTO errorDTO = ApiErrorDTO.builder()
                .timestamp(LocalDateTime.now())
                .status(HttpStatus.UNPROCESSABLE_ENTITY.value())
                .error("Regla de negocio infringida")
                .mensaje(ex.getMessage())
                .build();

        return ResponseEntity.status(HttpStatus.UNPROCESSABLE_ENTITY).body(errorDTO);
    }

    @ExceptionHandler({
            org.springframework.dao.PessimisticLockingFailureException.class,
            org.springframework.dao.CannotAcquireLockException.class,
            jakarta.persistence.PessimisticLockException.class,
            jakarta.persistence.LockTimeoutException.class,
            org.springframework.orm.ObjectOptimisticLockingFailureException.class,
            jakarta.persistence.OptimisticLockException.class
    })
    public ResponseEntity<ApiErrorDTO> handleConcurrencyConflicts(Exception ex) {
        log.warn("Conflicto de concurrencia: {}", ex.getMessage());

        ApiErrorDTO errorDTO = ApiErrorDTO.builder()
                .timestamp(LocalDateTime.now())
                .status(HttpStatus.CONFLICT.value())
                .error("Conflicto de concurrencia")
                .mensaje("El horario o turno seleccionado está siendo modificado o acaba de ser reservado por otro usuario. Por favor recargue y reintente.")
                .build();

        return ResponseEntity.status(HttpStatus.CONFLICT).body(errorDTO);
    }

    @ExceptionHandler({LockedException.class, DisabledException.class})
    public ResponseEntity<ApiErrorDTO> handleUserLockedOrDisabled(Exception ex) {
        log.warn("Intento de acceso de usuario bloqueado o inhabilitado: {}", ex.getMessage());

        ApiErrorDTO errorDTO = ApiErrorDTO.builder()
                .timestamp(LocalDateTime.now())
                .status(HttpStatus.FORBIDDEN.value())
                .error("Cuenta bloqueada")
                .mensaje("Error: Su cuenta ha sido bloqueada por el administrador.")
                .build();

        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(errorDTO);
    }

    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<ApiErrorDTO> handleBadCredentials(BadCredentialsException ex) {
        log.warn("Intento de autenticación con credenciales inválidas.");

        ApiErrorDTO errorDTO = ApiErrorDTO.builder()
                .timestamp(LocalDateTime.now())
                .status(HttpStatus.UNAUTHORIZED.value())
                .error("No autorizado")
                .mensaje("Credenciales inválidas. Email o contraseña incorrectos.")
                .build();

        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(errorDTO);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiErrorDTO> handleAccessDenied(AccessDeniedException ex) {
        log.warn("Acceso denegado a recurso restringido.");

        ApiErrorDTO errorDTO = ApiErrorDTO.builder()
                .timestamp(LocalDateTime.now())
                .status(HttpStatus.FORBIDDEN.value())
                .error("Acceso denegado")
                .mensaje("No tiene los permisos suficientes para acceder a este recurso.")
                .build();

        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(errorDTO);
    }

    @ExceptionHandler({
            com.google.api.client.googleapis.json.GoogleJsonResponseException.class,
            com.google.api.client.auth.oauth2.TokenResponseException.class
    })
    public ResponseEntity<ApiErrorDTO> handleGoogleApiExceptions(Exception ex) {
        log.warn("⚠️ Excepción de Google API capturada defensivamente: {}", ex.getMessage());

        ApiErrorDTO errorDTO = ApiErrorDTO.builder()
                .timestamp(LocalDateTime.now())
                .status(HttpStatus.UNPROCESSABLE_ENTITY.value())
                .error("Error de Integración externa (Google)")
                .mensaje("Ocurrió un inconveniente al comunicarse con Google Calendar. Su sesión en la aplicación permanece activa.")
                .build();

        return ResponseEntity.status(HttpStatus.UNPROCESSABLE_ENTITY).body(errorDTO);
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ApiErrorDTO> handleMaxUploadSizeExceeded(MaxUploadSizeExceededException ex) {
        log.warn("Archivo rechazado por superar el tamaño máximo permitido.");

        ApiErrorDTO errorDTO = ApiErrorDTO.builder()
                .timestamp(LocalDateTime.now())
                .status(HttpStatus.PAYLOAD_TOO_LARGE.value())
                .error("Archivo demasiado grande")
                .mensaje("La imagen supera el tamaño máximo permitido de 5 MB.")
                .build();

        return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE).body(errorDTO);
    }
}
