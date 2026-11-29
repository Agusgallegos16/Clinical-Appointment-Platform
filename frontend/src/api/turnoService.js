import axiosClient from './axiosClient';

export const turnoService = {
  reservar: async (turnoData) => {
    const response = await axiosClient.post('/turnos', turnoData);
    return response.data;
  },

  obtenerPorPaciente: async (pacienteId, options = {}) => {
    const response = await axiosClient.get(`/turnos/paciente/${pacienteId}`, options);
    return response.data;
  },

  obtenerProximoPorPaciente: async (pacienteId, options = {}) => {
    const response = await axiosClient.get(`/turnos/paciente/${pacienteId}/proximo`, options);
    if (response.status === 204 || !response.data) {
      return null;
    }
    return response.data;
  },

  cancelar: async (turnoId, motivo = null) => {
    const payload = motivo ? { motivo } : {};
    const response = await axiosClient.put(`/turnos/${turnoId}/cancelar`, payload);
    return response.data;
  },

  cancelarPorDoctor: async (turnoId, motivo) => {
    const response = await axiosClient.put(
      `/turnos/${turnoId}/cancelar-doctor`,
      { motivo },
      { params: { motivo } }
    );
    return response.data;
  },

  cambiarEstado: async (turnoId, nuevoEstado) => {
    const response = await axiosClient.put(`/turnos/${turnoId}/estado`, null, {
      params: { nuevoEstado },
    });
    return response.data;
  },

  buscarSecretaria: async (params, options = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params || {}).filter(([, value]) => value !== '' && value !== null && value !== undefined)
    );
    const response = await axiosClient.get('/turnos/secretaria/buscar', {
      ...options,
      params: cleanParams,
    });
    return response.data;
  },
};
