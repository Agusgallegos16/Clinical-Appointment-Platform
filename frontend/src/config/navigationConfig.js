import {
  Dashboard as DashboardIcon,
  CalendarMonth as CalendarIcon,
  EventNote as EventNoteIcon,
  Schedule as ScheduleIcon,
  FolderCopy as TemplateIcon,
  LocalHospital as HospitalIcon,
  MedicalServices as MedicalIcon,
  PersonAdd as PersonAddIcon,
  Assessment as ReportIcon,
  ManageAccounts as ManageAccountsIcon,
  ChildCare as ChildIcon,
  Search as SearchIcon,
} from '@mui/icons-material';

const NAVIGATION_BY_ROLE = {
  PACIENTE: [
    { text: 'Inicio', Icon: DashboardIcon, path: '/paciente' },
    { text: 'Reservar Turno', Icon: EventNoteIcon, path: '/paciente/reservar' },
    { text: 'Mis Turnos', Icon: CalendarIcon, path: '/paciente/turnos' },
    { text: 'Menores a cargo', Icon: ChildIcon, path: '/paciente/menores' },
  ],
  DOCTOR: [
    { text: 'Inicio', Icon: DashboardIcon, path: '/doctor' },
    { text: 'Agenda', Icon: CalendarIcon, path: '/doctor/agenda' },
    { text: 'Buscar Turnos', Icon: SearchIcon, path: '/doctor/buscar-turnos' },
    { text: 'Mis Horarios', Icon: ScheduleIcon, path: '/doctor/horarios' },
    { text: 'Plantillas', Icon: TemplateIcon, path: '/doctor/plantillas' },
  ],
  SECRETARIA: [
    { text: 'Inicio', Icon: DashboardIcon, path: '/secretaria' },
    { text: 'Agenda Médica', Icon: CalendarIcon, path: '/secretaria/agenda' },
    { text: 'Buscar Turnos', Icon: SearchIcon, path: '/secretaria/buscar-turnos' },
  ],
  ADMIN: [
    { text: 'Inicio', Icon: DashboardIcon, path: '/admin' },
    { text: 'Gestionar Usuarios', Icon: ManageAccountsIcon, path: '/admin/usuarios' },
    { text: 'Especialidades', Icon: MedicalIcon, path: '/admin/especialidades' },
    { text: 'Doctores', Icon: HospitalIcon, path: '/admin/doctores' },
    { text: 'Registrar Usuario', Icon: PersonAddIcon, path: '/admin/usuarios/nuevo' },
    { text: 'Reportes y Notificaciones', Icon: ReportIcon, path: '/admin/reportes' },
  ],
};

const EDITABLE_PROFILE_ROLES = new Set(['PACIENTE', 'DOCTOR', 'SECRETARIA']);

export const getNavigationItemsByRole = (role) => NAVIGATION_BY_ROLE[role] || [];

export const canEditProfile = (role) => EDITABLE_PROFILE_ROLES.has(role);
