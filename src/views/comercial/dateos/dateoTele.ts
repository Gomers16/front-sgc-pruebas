// Dateos de Telemercadeo en Dateos (listado y detalle), 2026-11-30. Helpers
// puros (sin Vue ni red), con tests en __tests__/dateoTele.spec.ts.
//
// Un dateo es de Telemercadeo si es canal TELE, si su agente es
// ASESOR_TELEMERCADEO o si salió de una gestión (el backend lo marca con
// `es_telemercadeo`). Esos dateos no generan comisión, no se re-datean y no
// cambian canal, agente, convenio, descuento ni avance (409
// TELE_DATEO_NO_EDITABLE en el backend).
import type { Dateo, GestionDelDateo } from '@/services/dateosService'
import {
  esAsesorTelemercadeo,
  puedeControlTelemercadeo,
  TIPO_AGENTE_TELE,
  type UsuarioPermisos,
} from '@/utils/permisosTelemercadeo'
import {
  MOTIVO_CIERRE_LABEL,
  etiquetaMedio,
} from '@/views/comercial/telemercadeo/telemercadeoHelpers'

export const CHIP_SIN_COMISION_TELE = 'Sin comisión (Telemercadeo)'

export const NOTA_SIN_COMISION_TELE =
  'Los dateos de Telemercadeo no generan comisión: el dateo cuenta en "Mi gestión" y en la ficha del asesor.'

/** Campos del formulario de detalle que no se editan en un dateo de Telemercadeo. */
export const CAMPOS_BLOQUEADOS_TELE = [
  'canal',
  'agente_id',
  'convenio_id',
  'descuento_id',
  'es_avance',
] as const

/** Opciones del filtro de canal del listado. "Asesor" es el valor por defecto (lo de siempre). */
export const CANAL_ITEMS_LISTADO = [
  { title: 'Asesor', value: 'ASESOR' as const },
  { title: 'Telemercadeo', value: 'TELE' as const },
]
export type CanalListado = (typeof CANAL_ITEMS_LISTADO)[number]['value']
export const CANAL_LISTADO_DEFAULT: CanalListado = 'ASESOR'

const ETIQUETA_CANAL: Record<string, string> = {
  ASESOR: 'Asesor',
  TELE: 'Telemercadeo',
  FACHADA: 'Fachada',
  REDES: 'Redes sociales',
}

/** Texto del chip de canal (valor real del dateo). */
export function etiquetaCanalDateo(canal: string | null | undefined): string {
  if (!canal) return '—'
  return ETIQUETA_CANAL[canal] ?? canal
}

/** ¿El dateo es de Telemercadeo? Usa la marca del backend; si no viene, canal o agente. */
export function esDateoTele(
  d: Pick<Dateo, 'canal' | 'es_telemercadeo' | 'agente'> | null | undefined,
): boolean {
  if (!d) return false
  if (typeof d.es_telemercadeo === 'boolean') return d.es_telemercadeo
  return d.canal === 'TELE' || d.agente?.tipo === TIPO_AGENTE_TELE
}

/** El filtro de origen usa /telemercadeo/catalogos (SUPER_ADMIN, GERENCIA, COMERCIAL). */
export function puedeFiltrarOrigenTele(user: UsuarioPermisos | null | undefined): boolean {
  const rol = user?.rol?.nombre
  return rol === 'SUPER_ADMIN' || rol === 'GERENCIA' || rol === 'COMERCIAL'
}

/** "Seguimiento 2 de 3 · Cerrado: dateado" (o "ciclo abierto"). */
export function textoCicloTele(g: GestionDelDateo | null | undefined): string {
  if (!g) return '—'
  const base = g.ciclo
    ? `Seguimiento ${g.numero_en_ciclo} de ${g.ciclo.numero_gestiones}`
    : `Seguimiento ${g.numero_en_ciclo}`
  if (!g.ciclo) return base
  if (g.ciclo.abierto) return `${base} · ciclo abierto`
  const motivo = g.ciclo.cerrado_motivo
    ? (MOTIVO_CIERRE_LABEL[g.ciclo.cerrado_motivo] ?? g.ciclo.cerrado_motivo)
    : 'Cerrado'
  return `${base} · ${motivo}`
}

export const medioGestionTele = (g: GestionDelDateo | null | undefined) =>
  g ? etiquetaMedio(g.medio) : '—'

export interface RutaGestion {
  name: string
  query: Record<string, string>
}

/**
 * Enlace a la gestión desde el detalle del dateo: Control (gerencia) o
 * "Mi gestión" (asesor de Telemercadeo), filtrado por la placa. null para
 * quien no tiene acceso a esas pantallas (p. ej. CONTABILIDAD).
 */
export function rutaGestionTele(
  g: Pick<GestionDelDateo, 'placa'> | null | undefined,
  user: UsuarioPermisos | null | undefined,
): RutaGestion | null {
  if (!g?.placa) return null
  if (puedeControlTelemercadeo(user)) {
    return { name: 'TelemercadeoControl', query: { tab: 'gestiones', placa: g.placa } }
  }
  if (esAsesorTelemercadeo(user)) {
    return { name: 'TelemercadeoMiGestion', query: { placa: g.placa } }
  }
  return null
}
