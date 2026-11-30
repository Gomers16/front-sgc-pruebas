// src/composables/usePermissions.ts
import { useAuthStore } from '@/stores/AuthStore'
import {
  esAsesorTelemercadeo,
  puedeControlTelemercadeo,
  puedeVerTelemercadeo,
} from '@/utils/permisosTelemercadeo'

/**
 * Composable de permisos basado en roles
 */
export function usePermissions() {
  const auth = useAuthStore()

  return {
    can: {
      // ==================== DASHBOARD ====================
      verDashboard: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'OPERATIVO_TURNOS',
        'TRAMITADOR'
      ]),

      // ==================== TURNOS ====================
      verTurnos: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'OPERATIVO_TURNOS'
      ]),

      crearTurno: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'OPERATIVO_TURNOS',
        'GERENCIA',
        'TRAMITADOR'
      ]),

      editarTurno: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'OPERATIVO_TURNOS'
      ]),

      cerrarTurno: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'OPERATIVO_TURNOS'
      ]),

      // Llamar un turno certificado a un módulo (integración TurneroCDAPro)
      verTurnosParaLlamar: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'OPERATIVO_TURNOS'
      ]),

      // Pantalla de exhibición del Turnero (/turnero). Distinto de
      // verTurnosParaLlamar: OPERATIVO_TURNOS llama turnos a un módulo pero
      // no necesita ver la pantalla de sala de espera — el router (roles en
      // router/index.ts) solo admite TURNERO, SUPER_ADMIN y GERENCIA.
      verTurnero: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA'
      ]),

      // Configuración del Turnero: multimedia del panel central + mensajes
      // de la cinta (ConfiguracionTurnero.vue). Mismo alcance que verTurnero.
      verConfiguracionTurnero: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA'
      ]),

      // ==================== TRÁMITES ====================
      verTramites: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'TRAMITADOR'
      ]),

      // ==================== FACTURACIÓN ====================
      verHistoricoFacturacion: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'CONTABILIDAD',
        'OPERATIVO_TURNOS'
      ]),

      crearFacturacion: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'OPERATIVO_TURNOS'
      ]),

      confirmarFacturacion: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'CONTABILIDAD'
      ]),

      // ==================== CERTIFICACIONES ====================
      crearCertificacion: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'OPERATIVO_TURNOS'
      ]),

      verCertificaciones: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'OPERATIVO_TURNOS'
      ]),

      // ==================== REP GENERAL ====================
      importarRepGeneral: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'OPERATIVO_TURNOS'
      ]),

      // ==================== COMERCIAL ====================
      verComercial: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'CONTABILIDAD'
      ]),

      // Mi Ficha Comercial - Solo comerciales ven SU propia ficha (/me)
      verMiFichaComercial: () => auth.hasRole('COMERCIAL'),

      // Ver listado de agentes (tabla general)
      verListadoAgentes: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'CONTABILIDAD'
      ]),

      // Ver ficha individual de agente (detalle) - ✅ CONTABILIDAD SÍ PUEDE
      verFichaAsesor: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'CONTABILIDAD',
        'COMERCIAL'
      ]),

      // Gestionar agentes (crear/editar/eliminar)
      gestionarAgentes: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA'
      ]),

      // ==================== PROSPECTOS ====================
      verProspectos: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'CONTABILIDAD',
        'COMERCIAL'
      ]),

      // ❌ CONTABILIDAD NO puede crear prospectos
      crearProspecto: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'COMERCIAL'
      ]),

      gestionarProspectos: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'CONTABILIDAD',
        'COMERCIAL'
      ]),

      // ==================== DATEOS ====================
      verDateos: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'CONTABILIDAD',
        'COMERCIAL'
      ]),

      // ❌ CONTABILIDAD NO puede crear dateos
      crearDateo: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'COMERCIAL'
      ]),

      // ❌ CONTABILIDAD NO puede editar/eliminar dateos
      gestionarDateos: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA'
      ]),

      // ==================== TELEMERCADEO ====================
      // Cola de trabajo (solo lectura): SUPER_ADMIN, GERENCIA y COMERCIAL con
      // agente ASESOR_TELEMERCADEO (igual que la ruta /comercial/telemercadeo).
      // Ojo: GET /api/telemercadeo/cola aún deja pasar a cualquier COMERCIAL.
      verTelemercadeo: () => puedeVerTelemercadeo(auth.user),

      // Grupo "Telemercadeo" del menú: visible si se ve alguno de sus links.
      verMenuTelemercadeo: () =>
        esAsesorTelemercadeo(auth.user) ||
        puedeVerTelemercadeo(auth.user) ||
        puedeControlTelemercadeo(auth.user),

      // Gestiones de Telemercadeo ("Mi gestión"): solo COMERCIAL cuyo agente
      // es ASESOR_TELEMERCADEO (agenteTipo de login / me). El backend exige
      // lo mismo en POST /telemercadeo/gestiones y /mi-resumen.
      // Reglas en utils/permisosTelemercadeo.ts (con tests).
      gestionarTelemercadeo: () => esAsesorTelemercadeo(auth.user),

      // Control de Telemercadeo: resumen, gestiones de todos, autorizar
      // seguimientos extra. Mismos roles que los endpoints de control.
      // SUPER_ADMIN/GERENCIA no registran gestiones.
      controlTelemercadeo: () => puedeControlTelemercadeo(auth.user),

      // Metas por asesor y máximo de seguimientos / vigencia del ciclo.
      configurarSeguimientosTele: () => puedeControlTelemercadeo(auth.user),

      // Configurar límite global / overrides por asesor de re-dateos
      configurarRedateos: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA'
      ]),

      // ==================== TICKETS ====================
      // Configurar ventana global / overrides por asesor del ticket de
      // Excepción de Dateo sin penalización
      configurarVentanaTicket: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA'
      ]),

      // Estadísticas, exportación y contador de pendientes de tickets
      // (refuerzo server-side: 403 en /tickets/estadisticas|exportar|pendientes/contador)
      verEstadisticasTickets: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA'
      ]),

      // ==================== COMISIONES ====================
      verComisiones: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'CONTABILIDAD',
        'COMERCIAL'
      ]),

      gestionarComisiones: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'CONTABILIDAD'
      ]),

      aprobarComisiones: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'CONTABILIDAD'
      ]),

      pagarComisiones: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'CONTABILIDAD'
      ]),

      // ❌ Config de comisiones - CONTABILIDAD NO puede
      configurarComisiones: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA'
      ]),

      // ==================== CONVENIOS ====================
      verConvenios: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'CONTABILIDAD'
      ]),

      crearConvenio: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'CONTABILIDAD'
      ]),

      editarConvenio: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'CONTABILIDAD'
      ]),

      // ==================== GESTIÓN DOCUMENTAL ====================
      verGestionDocumental: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'TALENTO_HUMANO'
      ]),

      verContratos: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'TALENTO_HUMANO'
      ]),

      crearContrato: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'TALENTO_HUMANO'
      ]),

      editarContrato: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'TALENTO_HUMANO'
      ]),

      eliminarContrato: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'TALENTO_HUMANO'
      ]),

      // ==================== USUARIOS ====================
      verUsuarios: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'TALENTO_HUMANO'
      ]),

      crearUsuario: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'TALENTO_HUMANO'
      ]),

      editarUsuario: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'TALENTO_HUMANO'
      ]),

      eliminarUsuario: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA'
      ]),

      // ==================== REPORTES ADMINISTRATIVOS ====================
      verReportesAdmin: () => auth.hasAnyRole([
        'SUPER_ADMIN',
        'GERENCIA',
        'CONTABILIDAD'
      ]),
    }
  }
}
