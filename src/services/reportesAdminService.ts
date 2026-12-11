import { AVISO_SOLO_LECTURA, cabecerasSede, esModoTodas, frenarEscrituraEnTodas } from '@/services/sedeActiva'
import type { Embudo, MedioGestion } from '@/services/telemercadeoService'
// src/services/reportesAdminService.ts
const BASE = import.meta.env.VITE_API_BASE_URL
  ? `${import.meta.env.VITE_API_BASE_URL.replace(/\/$/, '')}/api`
  : '/api'

function buildQuery(params?: Record<string, unknown>) {
  const q = new URLSearchParams()
  if (!params) return ''
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') return
    q.append(k, String(v))
  })
  const s = q.toString()
  return s ? `?${s}` : ''
}

async function apiFetch<T>(
  endpoint: string,
  opts: { query?: Record<string, unknown>; method?: 'GET' | 'POST'; body?: unknown } = {}
) {
  const url = `${BASE}${endpoint}${buildQuery(opts.query)}`

  const headers: HeadersInit = { 'Content-Type': 'application/json' }

  // 🔐 Usar el MISMO almacenamiento que el http.ts
  const token =
    sessionStorage.getItem('token') || localStorage.getItem('token')
  if (token) (headers as Record<string, string>).Authorization = `Bearer ${token}`
  Object.assign(headers, cabecerasSede()) // multi-sede
  if (frenarEscrituraEnTodas(opts.method)) throw new Error(AVISO_SOLO_LECTURA)

  const res = await fetch(url, {
    method: opts.method ?? 'GET',
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  })

  if (!res.ok) {
    let msg = `HTTP ${res.status}`
    try {
      const err = await res.json()
      msg = (err as Record<string, unknown>)?.message as string || JSON.stringify(err)
    } catch {}
    throw new Error(msg)
  }
  return (await res.json()) as T
}

/** Igual que apiFetch pero para respuestas binarias (ej. .xlsx generado en el backend). */
async function apiFetchBlob(endpoint: string, query?: Record<string, unknown>): Promise<Blob> {
  const url = `${BASE}${endpoint}${buildQuery(query)}`
  const token = sessionStorage.getItem('token') || localStorage.getItem('token')
  const headers: HeadersInit = {}
  if (token) (headers as Record<string, string>).Authorization = `Bearer ${token}`
  Object.assign(headers, cabecerasSede()) // multi-sede

  const res = await fetch(url, { method: 'GET', headers })
  if (!res.ok) {
    let msg = `HTTP ${res.status}`
    try {
      const err = await res.json()
      msg = (err as Record<string, unknown>)?.message as string || JSON.stringify(err)
    } catch {}
    throw new Error(msg)
  }
  return await res.blob()
}

/** Variante POST de apiFetchBlob — para exports cuyo body es demasiado
 * grande/estructurado para ir en query string (ej. listas de ids agrupadas). */
async function apiFetchBlobPost(endpoint: string, body: unknown): Promise<Blob> {
  const url = `${BASE}${endpoint}`
  const token = sessionStorage.getItem('token') || localStorage.getItem('token')
  const headers: HeadersInit = { 'Content-Type': 'application/json' }
  if (token) (headers as Record<string, string>).Authorization = `Bearer ${token}`
  Object.assign(headers, cabecerasSede()) // multi-sede
  if (frenarEscrituraEnTodas('POST')) throw new Error(AVISO_SOLO_LECTURA)

  const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) })
  if (!res.ok) {
    let msg = `HTTP ${res.status}`
    try {
      const err = await res.json()
      msg = (err as Record<string, unknown>)?.message as string || JSON.stringify(err)
    } catch {}
    throw new Error(msg)
  }
  return await res.blob()
}

/* ============================ Tipos ============================ */

/**
 * Fila de un reporte "por canal" (canal = "¿Cómo se enteró de nosotros?" del
 * turno): el backend las manda en orden fijo — Fachada, Redes Sociales, Call
 * Center, Asesor (con Asesor comercial / Asesor convenio debajo, es_subcanal)
 * y Google ADS — con su nombre ya resuelto. Debajo de Asesor comercial va la
 * línea informativa "de los cuales, por convenio" (es_informativa): ya está
 * dentro de Asesor comercial, NO suma a ningún total y no tiene % del total.
 */
export interface FilaCanalReporte {
  canal: string
  nombre?: string
  es_subcanal?: boolean
  es_informativa?: boolean
  /** Solo en la línea informativa: su % sobre Asesor comercial. */
  porcentaje_sobre_asesor_comercial?: number
}

/** Aviso de fecha confiable del desglose por canal (CANAL_CONFIABLE_DESDE). */
export interface AvisoCanal {
  confiable_desde: string | null
  aplica: boolean
  mensaje: string | null
}

const NOMBRE_CANAL_REPORTE: Record<string, string> = {
  FACHADA: 'Fachada',
  REDES: 'Redes Sociales',
  TELE: 'Telemercadeo',
  TELEMERCADEO: 'Telemercadeo',
  ASESOR: 'Asesor',
  ASESOR_COMERCIAL: 'Asesor comercial',
  ASESOR_COMERCIAL_CONVENIO: 'de los cuales, por convenio',
  ASESOR_CONVENIO: 'Asesor convenio',
  ASESOR_SIN_DETALLE: 'Asesor (sin detalle)',
  GOOGLE_ADS: 'Google ADS',
}

/** Nombre de una fila por canal (el que manda el backend, o el del código). */
export function nombreCanalReporte(fila: { canal: string; nombre?: string } | string): string {
  if (typeof fila === 'string') return NOMBRE_CANAL_REPORTE[fila] ?? fila
  return fila.nombre ?? NOMBRE_CANAL_REPORTE[fila.canal] ?? fila.canal
}

/** Título de un detalle por canal ("Asesor comercial — por convenio" para la línea informativa). */
export function tituloCanalReporte(fila: FilaCanalReporte | string): string {
  const canal = typeof fila === 'string' ? fila : fila.canal
  if (canal === 'ASESOR_COMERCIAL_CONVENIO') return 'Asesor comercial — por convenio'
  return nombreCanalReporte(fila)
}

/** Clases de la celda "Canal": subcanales sangrados; la línea informativa, en cursiva gris. */
export function claseFilaCanal(fila: FilaCanalReporte): string {
  if (fila.es_informativa) return 'pl-10 font-italic text-medium-emphasis'
  return fila.es_subcanal ? 'pl-6 text-medium-emphasis' : ''
}

/** "(78 % de Asesor comercial)" para la línea informativa; vacío en las demás. */
export function notaFilaCanal(fila: FilaCanalReporte): string {
  if (!fila.es_informativa) return ''
  const pct = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 }).format(
    fila.porcentaje_sobre_asesor_comercial ?? 0
  )
  return `(${pct} % de Asesor comercial)`
}

/** Nombre de la fila para Excel: sangría y "(informativa, no suma)" en la línea por convenio. */
export function nombreFilaCanalExcel(fila: FilaCanalReporte): string {
  if (fila.es_informativa) return `        ${nombreCanalReporte(fila)} (informativa, no suma)`
  return fila.es_subcanal ? `    · ${nombreCanalReporte(fila)}` : nombreCanalReporte(fila)
}

export interface IngresoCanal extends FilaCanalReporte {
  cantidad: number
  total_bruto: number
  total_neto: number
  promedio_ticket: number
}
export interface IngresosCanalResponse {
  fecha_inicio: string
  fecha_fin: string
  aviso_canal?: AvisoCanal
  por_canal: IngresoCanal[]
  totales: IngresoCanal
}

export interface ProduccionLider {
  sede_nombre: string
  lider_nombre: string
  vehiculos: number
  total_bruto: number
  total_neto: number
  turnos_rtm: number
  turnos_soat: number
  turnos_prev: number
  turnos_peri: number
}
export interface ProduccionLiderResponse {
  fecha_inicio: string
  fecha_fin: string
  por_sede: ProduccionLider[]
}

export interface ReporteAsesor {
  agente_id: number
  nombre: string
  canal: string
  vehiculos_directos: number
  vehiculos_convenio: number
  total_vehiculos: number
  total_bruto: number
  total_neto: number
}
export interface ConvenioResumenAPI {
  convenio_nombre: string
  asesores: string
  total_vehiculos: number
  total_bruto: number
  total_neto: number
}
export interface ReporteAsesoresResponse {
  fecha_inicio: string
  fecha_fin: string
  asesores: ReporteAsesor[]
  convenios: ConvenioResumenAPI[]
}

/**
 * `subtotal` solo viene poblado en el detalle por asesor (detalle-asesor);
 * el detalle por canal (detalle-canal) no lo selecciona en el backend.
 * `tipo_vehiculo` es nullable en la tabla `facturacion_tickets`.
 */
export interface DetalleTicket {
  placa: string
  fecha: string
  total: number
  subtotal?: number
  tipo_vehiculo: string | null
  convenio_nombre: string | null
  agente_comercial_nombre?: string | null
  asesor_convenio_nombre?: string | null
  cliente_nombre?: string | null
  cliente_documento?: string | null
}

export interface DetalleAsesorResponse {
  agente_id: number
  nombre: string
  canal: string
  total_vehiculos: number
  total_bruto: number
  detalle: DetalleTicket[]
}

export interface DetalleCanalResponse {
  canal: string
  nombre?: string
  total_vehiculos: number
  total_bruto: number
  detalle: DetalleTicket[]
}

export interface ResumenRetencion {
  cantidad: number
  total_bruto: number
  porcentaje: number
}

export interface RetencionPorCanal extends FilaCanalReporte {
  nuevos: number
  recurrentes: number
  recuperaciones: number
  total: number
  total_bruto: number
  /** null en la línea informativa. */
  porcentaje: number | null
}

export interface RetencionPorMes {
  mes: string
  nuevos: number
  recurrentes: number
  recuperaciones: number
  total: number
}

export interface RetencionResponse {
  fecha_inicio: string
  fecha_fin: string
  meses_minimos: number
  aviso_canal?: AvisoCanal
  resumen: {
    nuevos: ResumenRetencion
    recurrentes: ResumenRetencion
    recuperaciones: ResumenRetencion
    total: { cantidad: number; total_bruto: number }
  }
  por_canal: RetencionPorCanal[]
  por_mes: RetencionPorMes[]
}

/**
 * `asesor_convenio_nombre` no está en la especificación original del backend,
 * pero el endpoint sí lo devuelve (se necesita para la columna "Asesor/Convenio"
 * cuando el canal es ASESOR_CONVENIO, igual que en detalle-canal/detalle-asesor).
 */
export interface DetalleRetencionTicket {
  placa: string
  fecha: string
  tipo_vehiculo: string | null
  total: number
  /** Canal del reporte ("¿Cómo se enteró de nosotros?"); captacion_canal es el del dateo. */
  canal?: string
  canal_nombre?: string
  captacion_canal: string
  agente_comercial_nombre: string | null
  asesor_convenio_nombre?: string | null
  convenio_nombre: string | null
  meses_desde_ultima_visita: number | null
  cliente_nombre: string | null
  cliente_documento: string | null
}

export interface DetalleRetencionResponse {
  categoria: string
  canal: string
  total_vehiculos: number
  total_bruto: number
  detalle: DetalleRetencionTicket[]
}

/* ============================ Helpers de fecha ============================ */

/** Formatea un Date a 'YYYY-MM-DD' */
export function formatFecha(d: Date): string {
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

/** Devuelve { inicio, fin } del mes actual en formato 'YYYY-MM-DD' */
export function getRangoMesActual(): { inicio: string; fin: string } {
  const now = new Date()
  const primerDia = new Date(now.getFullYear(), now.getMonth(), 1)
  const ultimoDia = new Date(now.getFullYear(), now.getMonth() + 1, 0)
  return { inicio: formatFecha(primerDia), fin: formatFecha(ultimoDia) }
}

/* ============================ Funciones ============================ */

export async function getIngresosPorCanal(
  fechaInicio: string,
  fechaFin: string
): Promise<IngresosCanalResponse> {
  return apiFetch<IngresosCanalResponse>('/reportes-admin/ingresos-canal', {
    query: { fecha_inicio: fechaInicio, fecha_fin: fechaFin },
  })
}

export async function getProduccionPorLider(
  fechaInicio: string,
  fechaFin: string
): Promise<ProduccionLiderResponse> {
  return apiFetch<ProduccionLiderResponse>('/reportes-admin/produccion-lider', {
    query: { fecha_inicio: fechaInicio, fecha_fin: fechaFin },
  })
}

export interface ReconciliacionRtmCategoria {
  categoria: string
  label: string
  cantidad: number
}

export interface ReconciliacionRtmResponse {
  fecha_inicio: string
  fecha_fin: string
  turnos_reales_total: number
  con_factura_confirmada_rtm: number
  pendientes_total: number
  categorias: ReconciliacionRtmCategoria[]
}

export async function getReconciliacionRtm(
  fechaInicio: string,
  fechaFin: string
): Promise<ReconciliacionRtmResponse> {
  return apiFetch<ReconciliacionRtmResponse>('/reportes-admin/super-informe/reconciliacion-rtm', {
    query: { fecha_inicio: fechaInicio, fecha_fin: fechaFin },
  })
}

/** Sección 8 del Súper Informe: mismo cálculo que Turnos del Día → Estadísticas, sobre el rango. */
export interface ResumenContableFila {
  clave: string
  etiqueta: string
  motos: number
  livianos: number
  otros: number
  total: number
  tipo: 'detalle' | 'subtotal' | 'total'
}

export interface ResumenContableRechazo {
  aprobadas: number
  rechazadas: number
  sin_resultado: number
  /** null si no hay ningún turno con resultado (denominador 0). */
  porcentaje: number | null
}

export interface ResumenContableResponse {
  fecha_inicio: string
  fecha_fin: string
  filas: ResumenContableFila[]
  rechazo: { primera_vez: ResumenContableRechazo; segunda_vez: ResumenContableRechazo }
  /** Turnos incluidos que siguen en estado activo. */
  sin_finalizar: number
}

export async function getResumenContable(
  fechaInicio: string,
  fechaFin: string
): Promise<ResumenContableResponse> {
  return apiFetch<ResumenContableResponse>('/reportes-admin/super-informe/resumen-contable', {
    query: { fecha_inicio: fechaInicio, fecha_fin: fechaFin },
  })
}

/**
 * Sección 9 del Súper Informe: mismo cálculo que Control de Telemercadeo →
 * Resumen (GET /api/telemercadeo/resumen), sin metas ni dinero.
 */
export type ConteosTelemercadeo = Embudo

export interface SuperInformeTelemercadeoResponse {
  fecha_inicio: string
  fecha_fin: string
  /** false si el rango no se puede calcular (mismo tope que Control: 2 años). */
  disponible: boolean
  motivo: string | null
  /** true si gestiones, dateos, exitosos y turnos son 0 en el período. */
  sin_datos: boolean
  totales: ConteosTelemercadeo | null
  por_asesor: (ConteosTelemercadeo & { agente_id: number; nombre: string; activo: boolean })[]
  por_origen: (ConteosTelemercadeo & { origen_id: number; codigo: string; nombre: string })[]
  por_medio: (ConteosTelemercadeo & { medio: MedioGestion })[]
}

export async function getSuperInformeTelemercadeo(
  fechaInicio: string,
  fechaFin: string
): Promise<SuperInformeTelemercadeoResponse> {
  return apiFetch<SuperInformeTelemercadeoResponse>('/reportes-admin/super-informe/telemercadeo', {
    query: { fecha_inicio: fechaInicio, fecha_fin: fechaFin },
  })
}

export async function getReporteAsesores(
  fechaInicio: string,
  fechaFin: string
): Promise<ReporteAsesoresResponse> {
  return apiFetch<ReporteAsesoresResponse>('/reportes-admin/asesores', {
    query: { fecha_inicio: fechaInicio, fecha_fin: fechaFin },
  })
}

export async function getDetalleAsesor(
  fechaInicio: string,
  fechaFin: string,
  agenteId: number,
  canal: string
): Promise<DetalleAsesorResponse> {
  return apiFetch<DetalleAsesorResponse>('/reportes-admin/detalle-asesor', {
    query: { fecha_inicio: fechaInicio, fecha_fin: fechaFin, agente_id: agenteId, canal },
  })
}

export async function getDetalleCanal(
  fechaInicio: string,
  fechaFin: string,
  canal: string
): Promise<DetalleCanalResponse> {
  return apiFetch<DetalleCanalResponse>('/reportes-admin/detalle-canal', {
    query: { fecha_inicio: fechaInicio, fecha_fin: fechaFin, canal },
  })
}

export async function getRetencionClientes(
  fechaInicio: string,
  fechaFin: string
): Promise<RetencionResponse> {
  return apiFetch<RetencionResponse>('/reportes-admin/retencion', {
    query: { fecha_inicio: fechaInicio, fecha_fin: fechaFin },
  })
}

export async function getDetalleRetencion(
  fechaInicio: string,
  fechaFin: string,
  categoria: string,
  canal?: string
): Promise<DetalleRetencionResponse> {
  return apiFetch<DetalleRetencionResponse>('/reportes-admin/detalle-retencion', {
    query: { fecha_inicio: fechaInicio, fecha_fin: fechaFin, categoria, canal },
  })
}

export interface ReporteServicioDetalle {
  codigo_servicio: string
  nombre_servicio: string
  tipo_vehiculo: string
  turnos: number
  valor_unitario: number
  total_generado: number
  total_neto: number
  /**
   * Valor REAL cobrado (post-descuento), directo de facturacion_tickets —
   * puede diferir de total_generado/total_neto (estimados por tarifa
   * configurada). Opcional porque las filas de subtotal que construye
   * ReporteServicios.vue no lo calculan (esa vista no lo usa todavía).
   */
  valor_real_bruto?: number
  valor_real_neto?: number
  /**
   * Costo Base RTM = turnos × valor Global de comisiones (es_config, asesor_id
   * IS NULL) — referencia de costo base, NO ajustada por overrides individuales
   * de asesor. Solo aplica a filas de RTM (0 para otros servicios).
   */
  costo_base: number
}

export interface ReporteServiciosResponse {
  fecha_inicio: string
  fecha_fin: string
  detalle: ReporteServicioDetalle[]
  totales: {
    turnos: number
    total_generado: number
    total_neto: number
    valor_real_bruto: number
    valor_real_neto: number
    costo_base: number
  }
}

export async function getReporteServicios(
  fechaInicio: string,
  fechaFin: string
): Promise<ReporteServiciosResponse> {
  return apiFetch<ReporteServiciosResponse>('/reportes-admin/servicios', {
    query: { fecha_inicio: fechaInicio, fecha_fin: fechaFin },
  })
}

/* ======================= Reporte de descuentos ======================= */

export interface TotalesDescuentos {
  cantidad: number
  total_descuentos: number
}

export interface DescuentoPorTipo {
  codigo: string
  nombre: string
  descripcion: string | null
  cantidad: number
  total_descuentos: number
  promedio: number
}
export interface DescuentosPorTipoResponse {
  fecha_inicio: string
  fecha_fin: string
  por_tipo: DescuentoPorTipo[]
  totales: TotalesDescuentos
}

export interface DescuentoPorCanal extends FilaCanalReporte {
  cantidad: number
  total_descuentos: number
  tipos_usados: number
  /** null en la línea informativa. */
  porcentaje: number | null
}
export interface DescuentosPorCanalResponse {
  fecha_inicio: string
  fecha_fin: string
  aviso_canal?: AvisoCanal
  por_canal: DescuentoPorCanal[]
  totales: TotalesDescuentos
}

export interface DescuentoPorAutorizador {
  usuario_id: number
  nombre: string
  cantidad: number
  total_descuentos: number
}
export interface DescuentosPorAutorizadorResponse {
  fecha_inicio: string
  fecha_fin: string
  por_autorizador: DescuentoPorAutorizador[]
  totales: TotalesDescuentos
}

export async function getDescuentosPorTipo(
  fechaInicio: string,
  fechaFin: string
): Promise<DescuentosPorTipoResponse> {
  return apiFetch<DescuentosPorTipoResponse>('/reportes-admin/descuentos-por-tipo', {
    query: { fecha_inicio: fechaInicio, fecha_fin: fechaFin },
  })
}

export async function getDescuentosPorCanal(
  fechaInicio: string,
  fechaFin: string
): Promise<DescuentosPorCanalResponse> {
  return apiFetch<DescuentosPorCanalResponse>('/reportes-admin/descuentos-por-canal', {
    query: { fecha_inicio: fechaInicio, fecha_fin: fechaFin },
  })
}

export async function getDescuentosPorAutorizador(
  fechaInicio: string,
  fechaFin: string
): Promise<DescuentosPorAutorizadorResponse> {
  return apiFetch<DescuentosPorAutorizadorResponse>('/reportes-admin/descuentos-por-autorizador', {
    query: { fecha_inicio: fechaInicio, fecha_fin: fechaFin },
  })
}

export interface DetalleDescuento {
  placa: string
  fecha: string
  canal?: string
  canal_nombre?: string
  captacion_canal: string
  tipo_vehiculo: string | null
  total: number
  total_sin_descuento: number
  descuento_monto_aplicado: number
  descuento_codigo: string
  descuento_nombre: string
  /** 🆕 Consecutivo del descuento (facturacion_tickets.consecutivo_descuento) */
  consecutivo_descuento: string | null
  agente_comercial_nombre: string | null
  asesor_convenio_nombre: string | null
  convenio_nombre: string | null
  autorizador_nombre: string | null
  cliente_nombre: string | null
  cliente_documento: string | null
}

export interface DetalleDescuentosResponse {
  filtros: { tipo: string | null; canal: string | null }
  total_vehiculos: number
  total_descuentos: number
  detalle: DetalleDescuento[]
}

export async function getDetalleDescuentos(
  fechaInicio: string,
  fechaFin: string,
  tipo?: string,
  canal?: string
): Promise<DetalleDescuentosResponse> {
  return apiFetch<DetalleDescuentosResponse>('/reportes-admin/detalle-descuentos', {
    query: { fecha_inicio: fechaInicio, fecha_fin: fechaFin, tipo, canal },
  })
}

/* ======================= Reporte de comisiones y pagos ======================= */

export interface ComisionComercial {
  asesor_id: number
  asesor_nombre: string
  cantidad_vehiculos: number
  total_asesor: number
  estados: string
}

export interface ComisionAsesorConvenio {
  asesor_id: number
  asesor_nombre: string
  convenio_nombre: string | null
  cantidad_vehiculos: number
  total_asesor: number
  total_convenio: number
  total_comision: number
  estados: string
}

export interface ComisionConvenio {
  convenio_id: number
  convenio_nombre: string
  asesor_comercial_nombre: string
  cantidad_vehiculos: number
  total_convenio: number
  estados: string
}

export interface ComisionesResponse {
  fecha_inicio: string
  fecha_fin: string
  resumen: {
    total_comisiones: number
    total_monto: number
    por_estado: {
      PENDIENTE: { cantidad: number; monto: number }
      APROBADA: { cantidad: number; monto: number }
      PAGADA: { cantidad: number; monto: number }
      ANULADA: { cantidad: number; monto: number }
    }
  }
  comerciales: ComisionComercial[]
  asesores_convenio: ComisionAsesorConvenio[]
  convenios: ComisionConvenio[]
}

export interface DetalleComisionItem {
  placa: string
  fecha: string
  asesor_nombre: string
  estado: string
  monto_asesor: number
  monto_convenio: number
  total_comision: number
  convenio_nombre: string | null
  tipo_cliente: string | null
  pagado_at: string | null
  cliente_nombre: string | null
  cliente_documento: string | null
}

export interface DetalleComisionesResponse {
  asesor_id: number | null
  asesor_nombre: string | null
  convenio_id: number | null
  convenio_nombre: string | null
  total_vehiculos: number
  total_asesor: number
  total_convenio: number
  total_comision: number
  detalle: DetalleComisionItem[]
}

export async function getReporteComisiones(
  fechaInicio: string,
  fechaFin: string,
  estado?: string
): Promise<ComisionesResponse> {
  return apiFetch<ComisionesResponse>('/reportes-admin/comisiones', {
    query: { fecha_inicio: fechaInicio, fecha_fin: fechaFin, estado },
  })
}

export async function getDetalleComisiones(
  fechaInicio: string,
  fechaFin: string,
  asesorId: number,
  estado?: string
): Promise<DetalleComisionesResponse> {
  return apiFetch<DetalleComisionesResponse>('/reportes-admin/detalle-comisiones', {
    query: { fecha_inicio: fechaInicio, fecha_fin: fechaFin, asesor_id: asesorId, estado },
  })
}

export async function getDetalleComisionesPorConvenio(
  fechaInicio: string,
  fechaFin: string,
  convenioId: number
): Promise<DetalleComisionesResponse> {
  return apiFetch<DetalleComisionesResponse>('/reportes-admin/detalle-comisiones', {
    query: { fecha_inicio: fechaInicio, fecha_fin: fechaFin, convenio_id: convenioId },
  })
}

/* ======================= Liquidación RTM ======================= */

export interface LiquidacionPorCanal extends FilaCanalReporte {
  cantidad: number
  monto: number
  /** null en la línea informativa. */
  porcentaje: number | null
}

export interface LiquidacionComercial extends ComisionComercial {
  comision_ids: number[]
  comision_ids_pagables: number[]
  monto_pagable: number
}

/**
 * Cédula del convenio (convenios.doc_numero, por convenio_id). Solo la traen
 * /liquidacion-rtm, /trazabilidad-rtm y /liquidacion-rtm/detalle-placas — no
 * /comisiones (ReporteComisiones), por eso no va en ComisionAsesorConvenio /
 * ComisionConvenio. Se muestra con formatearCedulaConvenio() (@/utils/cedulaConvenio).
 */
export interface ConCedulaConvenio {
  convenio_doc_numero: string | null
}

export interface LiquidacionAsesorConvenio extends ComisionAsesorConvenio, ConCedulaConvenio {
  asesor_id: number
  comision_ids: number[]
  comision_ids_pagables: number[]
  monto_pagable: number
}

export interface LiquidacionConvenio extends ComisionConvenio, ConCedulaConvenio {
  comision_ids: number[]
  comision_ids_pagables: number[]
  monto_pagable: number
  /** convenios.metodo_pago tal cual (null = sin método). */
  convenio_metodo_pago: string | null
  /** Lista del "Listado PDF": EFECTIVO, TRANSFERENCIA u OTROS (NULL/TARJETA/CHEQUE/otro). */
  tipo_listado: TipoListadoConvenio
  /**
   * El convenio es una fila del "Listado PDF" del período (tiene algo que
   * cancelar). false → todas sus comisiones ANULADAS o valor $0: sale en la
   * tabla ("Todas") pero no en los chips ni en el PDF. Ausente en backends
   * anteriores (se toma como true).
   */
  en_listado?: boolean
  causa_fuera_listado?: CausaFueraListado | null
}

/** Por qué un convenio de la tabla no entra al "Listado PDF". */
export type CausaFueraListado = 'ANULADAS' | 'VALOR_CERO'

export interface LiquidacionDescuentoTipo {
  codigo: string
  nombre: string
  descripcion: string | null
  cantidad: number
  total_descuentos: number
  promedio: number
}

export interface LiquidacionRtmResponse {
  fecha_inicio: string
  fecha_fin: string
  resumen: { total_comisiones: number; total_monto: number }
  aviso_canal?: AvisoCanal
  por_canal: LiquidacionPorCanal[]
  descuentos: LiquidacionDescuentoTipo[]
  comerciales: LiquidacionComercial[]
  asesores_convenio: LiquidacionAsesorConvenio[]
  convenios: LiquidacionConvenio[]
}

export async function getLiquidacionRtm(
  fechaInicio: string,
  fechaFin: string
): Promise<LiquidacionRtmResponse> {
  return apiFetch<LiquidacionRtmResponse>('/reportes-admin/liquidacion-rtm', {
    query: { fecha_inicio: fechaInicio, fecha_fin: fechaFin },
  })
}

/* ======================= Drill-down a placa (modal Liquidación RTM) ======================= */

export interface LiquidacionPlacaComision {
  comision_id: number
  placa: string | null
  tipo_vehiculo: string | null
  estado: string
  fecha_calculo: string | null
  monto: number
  monto_asesor: number
  monto_convenio: number
  escenario: 'NUEVO' | 'RECURRENTE' | 'RECUPERACION'
  con_convenio: boolean
  estado_continuidad: 'CONTINUA' | 'ROTA' | 'SIN_EVIDENCIA' | null
  asesor_nombre: string | null
  convenio_nombre: string | null
  convenio_doc_numero: string | null
}

export interface LiquidacionPlacaCanal {
  ticket_id: number
  placa: string | null
  tipo_vehiculo: string | null
  fecha_pago: string | null
  monto: number
  agente_comercial_nombre: string | null
  asesor_convenio_nombre: string | null
  convenio_nombre: string | null
}

/** Cruce descuento → comisión real de esa placa: tiene_comision=false
 * distingue "nunca hubo comisión" (hubo_comision_anulada=false) de "hubo
 * una comisión pero quedó anulada sin reemplazo" (hubo_comision_anulada=true). */
export interface LiquidacionPlacaDescuento {
  ticket_id: number
  placa: string | null
  tipo_vehiculo: string | null
  fecha_pago: string | null
  monto_descuento: number
  /** 🆕 Consecutivo del descuento del ticket (null en tickets anteriores) */
  consecutivo_descuento: string | null
  tiene_comision: boolean
  hubo_comision_anulada: boolean
  comision_estado: string | null
  monto_asesor: number | null
  monto_convenio: number | null
  regla_aplicada: string | null
  agente_comercial_nombre: string | null
  asesor_convenio_nombre: string | null
  convenio_nombre: string | null
}

export async function getLiquidacionRtmDetallePlacas(
  comisionIds: number[]
): Promise<{ placas: LiquidacionPlacaComision[] }> {
  return apiFetch('/reportes-admin/liquidacion-rtm/detalle-placas', {
    query: { comision_ids: comisionIds.join(',') },
  })
}

export async function getLiquidacionRtmDetallePlacasCanal(
  canal: string,
  fechaInicio: string,
  fechaFin: string
): Promise<{ placas: LiquidacionPlacaCanal[] }> {
  return apiFetch('/reportes-admin/liquidacion-rtm/detalle-placas-canal', {
    query: { canal, fecha_inicio: fechaInicio, fecha_fin: fechaFin },
  })
}

/** Clave de negocio de dónde aparece una placa dentro del modal — no un
 * índice de array (frágil), el frontend la resuelve buscando la clave en
 * los arrays ya cargados de liquidacion.value.data. */
export interface LiquidacionBuscarPlacaMatch {
  seccion: 'canal' | 'descuentos' | 'comerciales' | 'asesoresConvenio' | 'convenios'
  canal?: string
  codigo?: string
  asesor_id?: number
  convenio_id?: number
}

export async function getLiquidacionRtmBuscarPlaca(
  placa: string,
  fechaInicio: string,
  fechaFin: string
): Promise<{ matches: LiquidacionBuscarPlacaMatch[] }> {
  return apiFetch('/reportes-admin/liquidacion-rtm/buscar-placa', {
    query: { placa, fecha_inicio: fechaInicio, fecha_fin: fechaFin },
  })
}

export async function getLiquidacionRtmDetallePlacasDescuento(
  codigo: string,
  fechaInicio: string,
  fechaFin: string
): Promise<{ placas: LiquidacionPlacaDescuento[] }> {
  return apiFetch('/reportes-admin/liquidacion-rtm/detalle-placas-descuento', {
    query: { codigo, fecha_inicio: fechaInicio, fecha_fin: fechaFin },
  })
}

/** Body del export transversal: cualquiera de las 4 claves puede venir
 * vacía/ausente si el usuario no seleccionó nada en esa sección. */
export interface ExportarPlacasBody {
  fecha_inicio: string
  fecha_fin: string
  secciones: {
    canal?: { nombre: string; canal: string }[]
    descuentos?: { nombre: string; codigo: string }[]
    comerciales?: { nombre: string; comision_ids: number[] }[]
    asesoresConvenio?: { nombre: string; comision_ids: number[] }[]
    convenios?: { nombre: string; comision_ids: number[] }[]
  }
}

export async function exportarLiquidacionRtmPlacas(body: ExportarPlacasBody): Promise<Blob> {
  return apiFetchBlobPost('/reportes-admin/liquidacion-rtm/exportar-placas', body)
}

/* ============== Listado PDF de convenios (sección Convenios del modal) ============== */

export type TipoListadoConvenio = 'EFECTIVO' | 'TRANSFERENCIA' | 'OTROS'

export interface ListadoConveniosPdfBody {
  fecha_inicio: string
  fecha_fin: string
  tipo: TipoListadoConvenio
  /** Sin ids (o vacío) → toda la lista de ese tipo en el período. */
  convenio_ids?: number[]
}

export interface ListadoConveniosPdf {
  blob: Blob
  /** Menor y mayor consecutivo de las filas del PDF ("001" … "026"); null si no llegan los encabezados. */
  consecutivoDesde: string | null
  consecutivoHasta: string | null
  listadoId: number | null
  nombreArchivo: string
  /** Ids pedidos de la lista sin nada que cancelar, que el backend omitió (X-Convenios-Omitidos). */
  conveniosOmitidos: number[]
  /** Renumeración del período abierto: números liberados y convenios que bajaron de número. */
  liberados: number
  corridos: number
  /** El período ya tiene uno posterior: conservó sus números (X-Periodo-Cerrado). */
  periodoCerrado: boolean
  /** Nuevos en un período cerrado: no tienen número y no se imprimieron (X-Convenios-Sin-Numero). */
  conveniosSinNumero: number[]
}

/** "1,2,3" → [1, 2, 3] (solo enteros positivos). */
function idsDeEncabezado(valor: string | null): number[] {
  return (valor ?? '')
    .split(',')
    .map((v) => Number(v))
    .filter((n) => Number.isInteger(n) && n > 0)
}

/** Entero ≥ 0 de un encabezado; 0 si falta o no es válido. */
function enteroDeEncabezado(valor: string | null): number {
  const n = Number(valor)
  return Number.isInteger(n) && n > 0 ? n : 0
}

/** Error del listado con el status y el code del backend (400 sede "todas", 422 …). */
export class ListadoConveniosError extends Error {
  constructor(
    message: string,
    public status: number,
    public code: string | null = null
  ) {
    super(message)
    this.name = 'ListadoConveniosError'
  }
}

export const AVISO_LISTADO_SIN_SEDE =
  'Para generar el listado escoge una sede en el encabezado (no "Todas las sedes"). No se asignó ningún consecutivo.'

/**
 * Genera un PDF NUEVO. Cada fila (convenio) lleva su consecutivo de la serie
 * única (sede, año), compartida por las tres listas: el backend numera el
 * período entero (efectivo, transferencia, otros) y, si es el último período
 * del año, lo renumera sin huecos cuando un convenio sale o cambia de lista.
 * Un período anterior conserva sus números. No usa
 * apiFetchBlobPost porque aquí hacen falta el status, el code del 422 y los
 * encabezados de la respuesta. Con "Todas las sedes" no se llama al backend.
 */
export async function generarListadoConveniosPdf(
  body: ListadoConveniosPdfBody
): Promise<ListadoConveniosPdf> {
  if (esModoTodas()) throw new ListadoConveniosError(AVISO_LISTADO_SIN_SEDE, 400)

  const token = sessionStorage.getItem('token') || localStorage.getItem('token')
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  Object.assign(headers, cabecerasSede()) // multi-sede

  const res = await fetch(`${BASE}/reportes-admin/liquidacion-rtm/convenios-listado/pdf`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    let message = `HTTP ${res.status}`
    let code: string | null = null
    try {
      const err = (await res.json()) as Record<string, unknown>
      if (typeof err?.message === 'string') message = err.message
      if (typeof err?.code === 'string') code = err.code
    } catch {}
    if (res.status === 400 && esModoTodas()) message = AVISO_LISTADO_SIN_SEDE
    throw new ListadoConveniosError(message, res.status, code)
  }

  const disposicion = res.headers.get('Content-Disposition') ?? ''
  const nombreArchivo =
    /filename="?([^";]+)"?/i.exec(disposicion)?.[1] ??
    `Listado_convenios_${body.tipo.toLowerCase()}.pdf`
  const id = Number(res.headers.get('X-Listado-Id'))
  return {
    blob: await res.blob(),
    consecutivoDesde: res.headers.get('X-Consecutivo-Desde'),
    consecutivoHasta: res.headers.get('X-Consecutivo-Hasta'),
    listadoId: Number.isInteger(id) && id > 0 ? id : null,
    nombreArchivo,
    conveniosOmitidos: idsDeEncabezado(res.headers.get('X-Convenios-Omitidos')),
    liberados: enteroDeEncabezado(res.headers.get('X-Consecutivos-Liberados')),
    corridos: enteroDeEncabezado(res.headers.get('X-Consecutivos-Corridos')),
    periodoCerrado: res.headers.get('X-Periodo-Cerrado') === '1',
    conveniosSinNumero: idsDeEncabezado(res.headers.get('X-Convenios-Sin-Numero')),
  }
}

/* ======================= Historial de Liquidaciones ======================= */

export type HistorialLiquidacionOrigen = 'MODAL_LIQUIDAR' | 'TABLA_GENERAL' | 'PANEL_ASESOR'
export type HistorialLiquidacionPeriodo = 'DIARIO' | 'SEMANAL' | 'QUINCENAL' | 'MENSUAL' | null

export interface HistorialLiquidacionItem {
  id: number
  fecha_evento: string
  fecha_inicio: string
  fecha_fin: string
  tipo_origen: HistorialLiquidacionOrigen
  tipo_periodo: HistorialLiquidacionPeriodo
  monto_total: number
  cantidad_comisiones: number
  usuario: string | null
}

export interface HistorialLiquidacionesResponse {
  data: HistorialLiquidacionItem[]
  total: number
  page: number
  perPage: number
}

export async function getHistorialLiquidaciones(params: {
  page?: number
  perPage?: number
  fechaInicio?: string
  fechaFin?: string
}): Promise<HistorialLiquidacionesResponse> {
  return apiFetch<HistorialLiquidacionesResponse>('/reportes-admin/historial-liquidaciones', {
    query: {
      page: params.page,
      per_page: params.perPage,
      fecha_inicio: params.fechaInicio,
      fecha_fin: params.fechaFin,
    },
  })
}

export interface HistorialLiquidacionDetalleFila {
  comision_id: number
  tipo_vehiculo: string | null
  fecha_calculo: string
  estado: string
  asesor_nombre: string | null
  convenio_nombre: string | null
  monto: number
}

export interface HistorialLiquidacionDetalleResponse {
  liquidacion: HistorialLiquidacionItem
  detalle: HistorialLiquidacionDetalleFila[]
}

export async function getHistorialLiquidacionDetalle(
  id: number
): Promise<HistorialLiquidacionDetalleResponse> {
  return apiFetch<HistorialLiquidacionDetalleResponse>(`/reportes-admin/historial-liquidaciones/${id}`)
}

/* ======================= Trazabilidad RTM (histórica, PAGADA) ======================= */

export interface TrazabilidadRtmResponse {
  fecha_inicio: string
  fecha_fin: string
  resumen: { total_comisiones: number; total_monto: number }
  aviso_canal?: AvisoCanal
  por_canal: LiquidacionPorCanal[]
  comerciales: ComisionComercial[]
  asesores_convenio: (ComisionAsesorConvenio & ConCedulaConvenio)[]
  convenios: (ComisionConvenio & ConCedulaConvenio)[]
}

export async function getTrazabilidadRtm(
  fechaInicio: string,
  fechaFin: string
): Promise<TrazabilidadRtmResponse> {
  return apiFetch<TrazabilidadRtmResponse>('/reportes-admin/trazabilidad-rtm', {
    query: { fecha_inicio: fechaInicio, fecha_fin: fechaFin },
  })
}

/* ======================= Descargas Excel (.xlsx generado en backend con exceljs) ======================= */

export async function descargarLiquidacionRtmExcel(fechaInicio: string, fechaFin: string): Promise<Blob> {
  return apiFetchBlob('/reportes-admin/liquidacion-rtm/excel', {
    fecha_inicio: fechaInicio,
    fecha_fin: fechaFin,
  })
}

export async function descargarTrazabilidadRtmExcel(fechaInicio: string, fechaFin: string): Promise<Blob> {
  return apiFetchBlob('/reportes-admin/trazabilidad-rtm/excel', {
    fecha_inicio: fechaInicio,
    fecha_fin: fechaFin,
  })
}

export async function descargarHistorialLiquidacionesExcel(params?: {
  fechaInicio?: string
  fechaFin?: string
}): Promise<Blob> {
  return apiFetchBlob('/reportes-admin/historial-liquidaciones/excel', {
    fecha_inicio: params?.fechaInicio,
    fecha_fin: params?.fechaFin,
  })
}

/* ======================= Discrepancias RTM (SGC vs Tecnoingeniería) ======================= */

export interface DiscrepanciasRtmResumen {
  totalTecnoValido: number
  totalSgcFinalizados: number
  totalCoinciden: number
  totalTipo1PlacaMalDigitada: number
  totalTipo2ActivoDebeFinalizar: number
  totalTipo3TurnoFantasma: number
  totalTipo4ServicioMalAsignado: number
  totalTipo5FaltaEnSgc: number
  totalTipo6AlertaCobroNoRegistrado: number
  totalTipo7FinalizadoSinRastroTecno: number
  totalDuplicadosFinalizado: number
  totalAmbiguosRevisarManual: number
}

export interface DiscrepanciasRtmItem {
  id: number
  fechaInicio: string
  fechaFin: string
  archivoNombre: string | null
  filasCsvTotal: number | null
  generadoAt: string
  generadoPor: string | null
  resumen: DiscrepanciasRtmResumen
}

export interface DiscrepanciasRtmHistorialResponse {
  data: DiscrepanciasRtmItem[]
  total: number
  page: number
  perPage: number
}

export async function getDiscrepanciasRtmHistorial(params: {
  page?: number
  perPage?: number
  fechaInicio?: string
  fechaFin?: string
}): Promise<DiscrepanciasRtmHistorialResponse> {
  return apiFetch<DiscrepanciasRtmHistorialResponse>('/reportes-admin/discrepancias-rtm', {
    query: {
      page: params.page,
      per_page: params.perPage,
      fecha_inicio: params.fechaInicio,
      fecha_fin: params.fechaFin,
    },
  })
}

export async function descargarDiscrepanciasRtmExcel(id: number): Promise<Blob> {
  return apiFetchBlob(`/reportes-admin/discrepancias-rtm/${id}/excel`)
}

/* ======================= Súper Informe (PDF generado en backend con pdfkit) ======================= */

export async function descargarSuperInformePdf(fechaInicio: string, fechaFin: string): Promise<Blob> {
  return apiFetchBlob('/reportes-admin/super-informe/pdf', {
    fecha_inicio: fechaInicio,
    fecha_fin: fechaFin,
  })
}

/**
 * Previsualización del Súper Informe — usan /super-informe/meta-mensual y
 * /super-informe/meta-comercial (rango libre) en vez de /meta-mensual/resumen
 * y /meta-comercial/resumen (solo mes/año calendario completo), porque son
 * los mismos compute*() que arma el PDF y son los únicos que dan un
 * resultado correcto para los 4 modos de filtro (Día/Semana/Mes/Personalizado).
 */
export interface SuperInformeTotales {
  livianos: number
  motos: number
  total: number
}
export interface SuperInformeMetaMensualDetalleMes {
  mes: number
  anio: number
  es_mes_actual: boolean
  meta: SuperInformeTotales
  real: SuperInformeTotales
}
export interface SuperInformeMetaMensualResponse {
  caso: 'un_mes_actual' | 'cruce_con_mes_actual' | 'solo_cerrados'
  fecha_inicio: string
  fecha_fin: string
  meses_tocados: { mes: number; anio: number }[]
  meta_total: SuperInformeTotales
  real_total: SuperInformeTotales
  pct_real_sobre_meta: number | null
  semaforo: SemaforoColor
  proyeccion_total: SuperInformeTotales | null
  pct_proyeccion_sobre_meta: number | null
  real_anio_anterior: SuperInformeTotales
  variacion_abs: number
  variacion_pct: number | null
  detalle_por_mes: SuperInformeMetaMensualDetalleMes[]
}

export interface SuperInformeMetaComercialAsesor {
  asesor_id: number
  asesor_nombre: string
  pesos_convenio: number
  pesos_comercial: number
  pesos_total: number
  /** meta_pesos/pct_avance/cumplio/faltante se comparan contra ingreso_rtm_generado (abajo), NO contra pesos_total (comisión). */
  meta_pesos: number | null
  /** Hay fila en meta_comercial_asesor en al menos un mes del periodo. */
  tiene_meta: boolean
  /** Todos los meses del periodo tienen fila; si no, meta_pesos/meta_vehiculos vienen en null (no se suma parcial). */
  meta_completa: boolean
  pct_avance: number | null
  cumplio: boolean | null
  faltante: number | null
  /** Proyección de cierre en COMISIÓN — ya no se usa en el KPI card ni en la Tabla A, ver proyeccion_cierre_ingreso. */
  proyeccion_cierre: number
  /** Proyección de cierre en INGRESO RTM GENERADO — la que se compara contra meta_pesos (Tabla C). */
  proyeccion_cierre_ingreso: number
  comision_pagada: number
  comision_pendiente: number
  meta_vehiculos: number | null
  /** Unidades logradas por tipo de vehículo (facturacion_tickets), NO sumadas entre sí. */
  logrado_motos: number
  logrado_vehiculos: number
  faltante_vehiculos: number | null
  /**
   * Costo Base RTM del asesor para el último mes tocado del rango — en meses
   * reales, config individual (con fallback a Global si no tiene override);
   * en meses históricos, la tarifa real de ese asesor/mes.
   */
  costo_base_moto: number | null
  costo_base_vehiculo: number | null
  /** Ingreso real que el asesor trajo al negocio (unidades × Costo Base), NO su comisión. */
  ingreso_rtm_generado: number
}
/** Fila plana para la tabla "Descuentos dados por asesor" — universo AMPLIADO (Comercial + Convenio), distinto de `asesores` arriba (solo Comercial). */
export interface SuperInformeDescuentoAsesorFila {
  asesor_id: number
  asesor_nombre: string
  codigo: string
  nombre: string
  cantidad: number
  total_descuentos: number
}
export interface SuperInformeMetaComercialResponse {
  caso: 'un_mes_actual' | 'cruce_con_mes_actual' | 'solo_cerrados'
  fecha_inicio: string
  fecha_fin: string
  meses_tocados: { mes: number; anio: number }[]
  nota: string | null
  comision_estado_disponible: boolean
  kpis: {
    pesos_total: number
    meta_pesos: number | null
    pct_avance: number | null
    pesos_convenio: number
    pesos_comercial: number
    ingreso_rtm_generado: number
    proyeccion_cierre: number | null
    proyeccion_cierre_ingreso: number | null
    pct_proyeccion: number | null
  }
  asesores: SuperInformeMetaComercialAsesor[]
  /** Algún asesor tiene meta en unidades; si no, se ocultan Meta (Veh) y Faltante (Veh). */
  hay_meta_vehiculos: boolean
  descuentosPorAsesor: SuperInformeDescuentoAsesorFila[]
}

export async function getSuperInformeMetaMensual(
  fechaInicio: string,
  fechaFin: string
): Promise<SuperInformeMetaMensualResponse> {
  return apiFetch<SuperInformeMetaMensualResponse>('/reportes-admin/super-informe/meta-mensual', {
    query: { fecha_inicio: fechaInicio, fecha_fin: fechaFin },
  })
}

export async function getSuperInformeMetaComercial(
  fechaInicio: string,
  fechaFin: string
): Promise<SuperInformeMetaComercialResponse> {
  return apiFetch<SuperInformeMetaComercialResponse>('/reportes-admin/super-informe/meta-comercial', {
    query: { fecha_inicio: fechaInicio, fecha_fin: fechaFin },
  })
}

/* ======================= Reporte Meta Mensual ======================= */

export type FuenteMetaMensual = 'real' | 'historico' | 'sin_datos'
export type SemaforoColor = 'VERDE' | 'AMARILLO' | 'ROJO' | 'SIN_META'

export interface MetaMensualConfig {
  mes: number
  anio: number
  meta_livianos: number
  meta_motos: number
  meta_total: number
  pct_crecimiento_referencia: number
}

export interface MetaMensualKpi {
  meta: number
  avance: number
  pct_avance: number | null
  proyeccion_cierre: number
  pct_proyeccion: number | null
}

export interface MetaMensualResumenResponse {
  mes: number
  anio: number
  fuente_datos: FuenteMetaMensual
  dias_transcurridos: number
  dias_del_mes: number
  kpis: {
    total_general: MetaMensualKpi
    livianos: MetaMensualKpi
    motos: MetaMensualKpi
  }
  semaforo: {
    general: SemaforoColor
    diario: SemaforoColor
    semanal: SemaforoColor
    meta: SemaforoColor
    proyectado: SemaforoColor
  }
}

export interface MetaMensualDiarioDia {
  fecha: string
  livianos: number
  motos: number
  total: number
  acumulado_livianos: number
  acumulado_motos: number
  acumulado_total: number
  pct_vs_meta: number | null
  total_anio_anterior: number | null
  diferencia_vs_anio_anterior: number | null
}

export interface MetaMensualDiarioResponse {
  mes: number
  anio: number
  fuente_datos: FuenteMetaMensual
  fuente_datos_anio_anterior: FuenteMetaMensual
  meta_total: number
  dias: MetaMensualDiarioDia[]
}

export interface MetaMensualSemana {
  inicio: string
  fin: string
  livianos: number
  motos: number
  total: number
  pct_livianos: number | null
  pct_motos: number | null
}

export interface MetaMensualSemanalResponse {
  mes: number
  anio: number
  fuente_datos: FuenteMetaMensual
  meta_livianos: number
  meta_motos: number
  meta_total: number
  semanas: MetaMensualSemana[]
}

export interface MetaMensualProyectadoDia {
  fecha: string
  acumulado_livianos: number
  acumulado_motos: number
  promedio_diario_livianos: number
  promedio_diario_motos: number
  proyeccion_cierre_livianos: number
  proyeccion_cierre_motos: number
  proyeccion_cierre_total: number
}

export interface MetaMensualProyectadoResponse {
  mes: number
  anio: number
  fuente_datos: FuenteMetaMensual
  dias_transcurridos: number
  dias_del_mes: number
  meta_livianos: number
  meta_motos: number
  meta_total: number
  resumen: {
    promedio_diario_livianos: number
    promedio_diario_motos: number
    proyeccion_cierre_livianos: number
    proyeccion_cierre_motos: number
    proyeccion_cierre_total: number
    pct_proyeccion_total: number | null
  } | null
  dias: MetaMensualProyectadoDia[]
}

export interface MetaMensualRangoResponse {
  mes: number
  anio: number
  fecha_inicio: string
  fecha_fin: string
  dias_del_rango: number
  dias_del_rango_transcurridos: number
  fuente_datos: FuenteMetaMensual
  real: { livianos: number; motos: number; total: number }
  meta_mes: { livianos: number; motos: number; total: number }
  pct_real_sobre_meta_mes: number | null
  proyeccion: { livianos: number; motos: number; total: number }
  pct_proyeccion_sobre_meta_mes: number | null
}

export async function getMetaMensualConfig(
  mes: number,
  anio: number
): Promise<MetaMensualConfig> {
  return apiFetch<MetaMensualConfig>('/reportes-admin/meta-mensual/config', {
    query: { mes, anio },
  })
}

export async function putMetaMensualConfig(payload: {
  mes: number
  anio: number
  meta_livianos: number
  meta_motos: number
  pct_crecimiento_referencia: number
}): Promise<MetaMensualConfig> {
  return apiFetch<MetaMensualConfig>('/reportes-admin/meta-mensual/config', {
    method: 'POST',
    body: payload,
  })
}

export async function getMetaMensualResumen(
  mes: number,
  anio: number
): Promise<MetaMensualResumenResponse> {
  return apiFetch<MetaMensualResumenResponse>('/reportes-admin/meta-mensual/resumen', {
    query: { mes, anio },
  })
}

export async function getMetaMensualDiario(
  mes: number,
  anio: number
): Promise<MetaMensualDiarioResponse> {
  return apiFetch<MetaMensualDiarioResponse>('/reportes-admin/meta-mensual/diario', {
    query: { mes, anio },
  })
}

export async function getMetaMensualSemanal(
  mes: number,
  anio: number
): Promise<MetaMensualSemanalResponse> {
  return apiFetch<MetaMensualSemanalResponse>('/reportes-admin/meta-mensual/semanal', {
    query: { mes, anio },
  })
}

export async function getMetaMensualProyectado(
  mes: number,
  anio: number
): Promise<MetaMensualProyectadoResponse> {
  return apiFetch<MetaMensualProyectadoResponse>('/reportes-admin/meta-mensual/proyectado', {
    query: { mes, anio },
  })
}

export async function getMetaMensualRango(
  fechaInicio: string,
  fechaFin: string
): Promise<MetaMensualRangoResponse> {
  return apiFetch<MetaMensualRangoResponse>('/reportes-admin/meta-mensual/rango', {
    query: { fecha_inicio: fechaInicio, fecha_fin: fechaFin },
  })
}

/* ======================= Meta Comercial por Asesor ======================= */
// Pesos ESTIMADOS con tarifa plana para meses históricos (antes de agosto/2026,
// ver nota del backend) — no es cálculo de nómina, solo comparación vs. meta.

export type FuenteMetaComercial = 'real' | 'historico'
export type FuenteMetaComercialDiario = 'real' | 'historico_sin_detalle_diario'

export interface MetaComercialAsesorResumen {
  asesor_id: number
  asesor_nombre: string
  fuente: FuenteMetaComercial
  es_estimado: boolean
  cantidad_convenio: number | null
  cantidad_comercial: number | null
  /** Comisión Ganada — dinero pagado/a pagar al asesor. NO se compara contra la meta. */
  pesos_convenio: number
  pesos_comercial: number
  pesos_total: number
  /** Ingreso RTM Generado — lo que el asesor generó en facturación RTM real (cantidad × Costo Base). Esto SÍ se compara contra meta_pesos. */
  ingreso_rtm_generado_convenio: number
  ingreso_rtm_generado_comercial: number
  ingreso_rtm_generado_total: number
  meta_pesos: number | null
  /** pct_avance/semaforo ya están calculados contra ingreso_rtm_generado_total, no contra la comisión. */
  pct_avance: number | null
  semaforo: SemaforoColor
  /** Meta en cantidad de vehículos (independiente de meta_pesos) — null si no está definida. */
  meta_vehiculos?: number | null
  /** Vehículos/motos facturados en el mes (real: facturacion_tickets; histórico: detalle reconciliado o estimado). */
  logrado_vehiculos?: number | null
}

export interface MetaComercialResumenResponse {
  mes: number
  anio: number
  fuente: FuenteMetaComercial
  es_estimado: boolean
  nota: string | null
  asesores: MetaComercialAsesorResumen[]
}

export interface MetaComercialDiarioDia {
  fecha: string
  cantidad_total: number
  cantidad_motos: number
  cantidad_carros: number
  cantidad_convenio: number
  cantidad_comercial: number
  pesos_convenio: number
  pesos_comercial: number
  pesos_total: number
  acumulado_convenio: number
  acumulado_comercial: number
  acumulado_total: number
  pct_vs_meta: number | null
}

export interface MetaComercialDiarioResponse {
  mes: number
  anio: number
  asesor_id: number | null
  asesor_nombre: string | null
  fuente: FuenteMetaComercialDiario
  nota: string | null
  meta_pesos: number | null
  dias: MetaComercialDiarioDia[]
}

export interface MetaComercialSemana {
  inicio: string
  fin: string
  cantidad_convenio: number | null
  cantidad_comercial: number | null
  cantidad_total: number | null
  cantidad_motos: number | null
  cantidad_carros: number | null
  pesos_convenio: number
  pesos_comercial: number
  pesos_total: number
  pct_vs_meta: number | null
  acumulado_convenio: number
  acumulado_comercial: number
  acumulado_total: number
  pct_acumulado_vs_meta: number | null
}

export interface MetaComercialSemanalResponse {
  mes: number
  anio: number
  asesor_id: number | null
  asesor_nombre: string | null
  fuente: FuenteMetaComercial
  es_estimado: boolean
  cantidad_vehiculo_estimada: boolean
  meta_pesos: number | null
  semanas: MetaComercialSemana[]
}

export interface MetaComercialProyectadoPeriodo {
  etiqueta: string
  acumulado: number
  promedio: number
  proyeccion: number
}

export interface MetaComercialProyectadoResponse {
  mes: number
  anio: number
  asesor_id: number | null
  asesor_nombre: string | null
  fuente: FuenteMetaComercial
  granularidad: 'diaria' | 'semanal'
  es_estimado?: boolean
  nota?: string | null
  meta_pesos: number | null
  periodos_transcurridos: number
  periodos_totales: number
  resumen: {
    promedio_por_periodo: number
    proyeccion_cierre: number
    pct_proyeccion: number | null
  } | null
  periodos: MetaComercialProyectadoPeriodo[]
}

export async function getMetaComercialResumen(
  mes: number,
  anio: number
): Promise<MetaComercialResumenResponse> {
  return apiFetch<MetaComercialResumenResponse>('/reportes-admin/meta-comercial/resumen', {
    query: { mes, anio },
  })
}

export interface MetaComercialConfigResponse {
  mes: number
  anio: number
  asesor_id: number
  asesor_nombre: string
  meta_pesos: number | null
  meta_vehiculos: number | null
}

export async function getMetaComercialConfig(
  mes: number,
  anio: number,
  asesorId: number
): Promise<MetaComercialConfigResponse> {
  return apiFetch<MetaComercialConfigResponse>('/reportes-admin/meta-comercial/config', {
    query: { mes, anio, asesor_id: asesorId },
  })
}

export async function guardarMetaComercialConfig(payload: {
  asesor_id: number
  mes: number
  anio: number
  meta_pesos: number
  meta_vehiculos: number | null
}): Promise<MetaComercialConfigResponse> {
  return apiFetch<MetaComercialConfigResponse>('/reportes-admin/meta-comercial/config', {
    method: 'POST',
    body: payload,
  })
}

export async function getMetaComercialDiario(
  mes: number,
  anio: number,
  asesorId?: number | null
): Promise<MetaComercialDiarioResponse> {
  return apiFetch<MetaComercialDiarioResponse>('/reportes-admin/meta-comercial/diario', {
    query: { mes, anio, asesor_id: asesorId ?? undefined },
  })
}

export async function getMetaComercialSemanal(
  mes: number,
  anio: number,
  asesorId?: number | null
): Promise<MetaComercialSemanalResponse> {
  return apiFetch<MetaComercialSemanalResponse>('/reportes-admin/meta-comercial/semanal', {
    query: { mes, anio, asesor_id: asesorId ?? undefined },
  })
}

export async function getMetaComercialProyectado(
  mes: number,
  anio: number,
  asesorId?: number | null
): Promise<MetaComercialProyectadoResponse> {
  return apiFetch<MetaComercialProyectadoResponse>('/reportes-admin/meta-comercial/proyectado', {
    query: { mes, anio, asesor_id: asesorId ?? undefined },
  })
}

export interface MetaComercialDetalleVehiculoCategoria {
  categoria: string
  cantidad: number
  tarifa: number
  pesos: number
}

export interface MetaComercialDetalleVehiculoResponse {
  mes: number
  anio: number
  asesor_id: number
  asesor_nombre: string
  disponible: boolean
  categorias: MetaComercialDetalleVehiculoCategoria[] | null
  total: { cantidad: number; pesos: number } | null
  meta_pesos: number | null
}

export async function getMetaComercialDetalleVehiculo(
  mes: number,
  anio: number,
  asesorId: number
): Promise<MetaComercialDetalleVehiculoResponse> {
  return apiFetch<MetaComercialDetalleVehiculoResponse>('/reportes-admin/meta-comercial/detalle-vehiculo', {
    query: { mes, anio, asesor_id: asesorId },
  })
}

export interface MetaComercialIngresoRealDateoItem {
  dateo_id: number
  fecha: string
  tipo_captacion: 'NUEVO_DIRECTO' | 'CONVENIO'
  tipo_vehiculo: 'CARRO' | 'MOTO' | null
  ingreso_real: number
  tuvo_descuento: boolean
  descuento_nombre: string | null
  descuento_monto: number
  descuento_verificado: number
  /** 🆕 Consecutivo del descuento del ticket (null en tickets anteriores) */
  consecutivo_descuento: string | null
  placa: string | null
  comision_asesor: number | null
  comision_anulada: boolean
}

export interface MetaComercialIngresoRealDateoBucket {
  cantidad: number
  ingreso_real: number
  comision_asesor_total: number
}

export interface MetaComercialResumenDescuentoPorTipo {
  descuento_nombre: string
  cantidad: number
  monto_total: number
}

export interface MetaComercialResumenDescuentos {
  por_tipo: MetaComercialResumenDescuentoPorTipo[]
  total: { cantidad: number; monto_total: number }
}

export interface MetaComercialIngresoRealDateoResponse {
  mes: number
  anio: number
  asesor_id: number
  asesor_nombre: string
  detalle: MetaComercialIngresoRealDateoItem[]
  acumulado: {
    nuevo_directo: MetaComercialIngresoRealDateoBucket
    convenio: MetaComercialIngresoRealDateoBucket
    total: MetaComercialIngresoRealDateoBucket
  }
  resumen_descuentos: MetaComercialResumenDescuentos
}

export async function getMetaComercialIngresoRealDateo(
  mes: number,
  anio: number,
  asesorId: number
): Promise<MetaComercialIngresoRealDateoResponse> {
  return apiFetch<MetaComercialIngresoRealDateoResponse>(
    '/reportes-admin/meta-comercial/ingreso-real-dateo',
    { query: { mes, anio, asesor_id: asesorId } }
  )
}

/* ======================= Segunda vez (Entrega C2, solo conteos) ======================= */

export type EstadoVentanaSegundaVez = 'ABIERTA' | 'USADA' | 'VENCIDA' | 'SUPERADA' | 'ANULADA'

export interface FiltrosReporteSegundaVez {
  fecha_inicio: string
  fecha_fin: string
  servicio?: 'RTM' | 'PREV' | null
  sede_id?: number | null
  placa?: string | null
  estado?: EstadoVentanaSegundaVez | null
}

export interface FilaReporteSegundaVez {
  turno_origen_id: number
  placa: string
  servicio: string
  sede: string | null
  turno_origen_codigo: string
  turno_origen_fecha: string | null
  rechazado_at: string | null
  certificado_por: string | null
  resultado_actual: 'APROBADA' | 'RECHAZADA' | null
  rechazo_corregido: boolean
  ventana_hasta: string | null
  estado: EstadoVentanaSegundaVez | 'NO_APLICA'
  segunda_vez_codigo: string | null
  segunda_vez_resultado: 'APROBADA' | 'RECHAZADA' | 'PENDIENTE' | null
  horas_transcurridas: number | null
  regreso_tras_vencer_pagando: boolean
  turno_posterior_codigo: string | null
}

export interface ReporteSegundaVezResponse {
  fecha_inicio: string
  fecha_fin: string
  generado_at: string
  aviso: string | null
  indicadores: {
    rechazos: number
    abiertas: number
    usadas: number
    vencidas: number
    superadas: number
    anuladas: number
    tasa_regreso_pct: number | null
    segundas_veces: { aprobadas: number; rechazadas: number; pendientes: number }
    horas_promedio_hasta_regreso: number | null
    regresaron_tras_vencer_pagando: number
  }
  detalle: FilaReporteSegundaVez[]
}

export async function getReporteSegundaVez(
  filtros: FiltrosReporteSegundaVez
): Promise<ReporteSegundaVezResponse> {
  return apiFetch<ReporteSegundaVezResponse>('/reportes-admin/segunda-vez', {
    query: { ...filtros },
  })
}

export async function descargarReporteSegundaVezExcel(
  filtros: FiltrosReporteSegundaVez
): Promise<Blob> {
  return apiFetchBlob('/reportes-admin/segunda-vez/excel', { ...filtros })
}
