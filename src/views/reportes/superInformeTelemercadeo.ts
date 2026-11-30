// Sección 9 del Súper Informe (vista previa): adapta la respuesta de
// GET /reportes-admin/super-informe/telemercadeo (mismo cálculo que Control de
// Telemercadeo → Resumen) a KPIs y tablas. Reutiliza fmtPct y etiquetaMedio
// de los helpers de Telemercadeo para mostrar lo mismo que Control.
import { etiquetaMedio, fmtPct } from '@/views/comercial/telemercadeo/telemercadeoHelpers'
import type {
  ConteosTelemercadeo,
  SuperInformeTelemercadeoResponse,
} from '@/services/reportesAdminService'

export const NOTA_TURNOS_TELE =
  'Con dateo, el turno cuenta por el dateo (su asesor y su origen). Sin dateo, los turnos directos de Telemercadeo cuentan por el asesor y el origen del turno; los turnos viejos sin asesor ni origen no entran.'

export const TEXTO_SIN_GESTIONES = 'Sin gestiones en el período.'

export type EstadoSeccionTele = 'NO_DISPONIBLE' | 'SIN_DATOS' | 'CON_DATOS'

export function estadoSeccionTele(s: SuperInformeTelemercadeoResponse): EstadoSeccionTele {
  if (!s.disponible || !s.totales) return 'NO_DISPONIBLE'
  return s.sin_datos ? 'SIN_DATOS' : 'CON_DATOS'
}

/** Texto a mostrar en lugar de la sección cuando no hay números que enseñar. */
export function avisoSeccionTele(s: SuperInformeTelemercadeoResponse): string | null {
  const estado = estadoSeccionTele(s)
  if (estado === 'NO_DISPONIBLE') return s.motivo ?? 'No disponible para este rango.'
  if (estado === 'SIN_DATOS') return TEXTO_SIN_GESTIONES
  return null
}

export interface KpiTele {
  label: string
  valor: string
  /** Paso del embudo (conteo) o tasa entre pasos. */
  tipo: 'conteo' | 'tasa'
}

const formatoConteo = (n: number) => Number(n ?? 0).toLocaleString('es-CO')

/** Embudo: 4 conteos y las 4 tasas entre pasos ("—" si el denominador es 0). */
export function kpisEmbudoTele(t: ConteosTelemercadeo): KpiTele[] {
  return [
    { label: 'Gestiones', valor: formatoConteo(t.gestiones), tipo: 'conteo' },
    { label: 'Dateos', valor: formatoConteo(t.dateos), tipo: 'conteo' },
    { label: 'Dateos exitosos', valor: formatoConteo(t.exitosos), tipo: 'conteo' },
    { label: 'Turnos (vinieron)', valor: formatoConteo(t.turnos), tipo: 'conteo' },
    {
      label: 'De ellos, turnos directos (sin dateo)',
      valor: formatoConteo(t.turnos_directos ?? 0),
      tipo: 'conteo',
    },
    { label: 'Dateos / gestiones', valor: fmtPct(t.tasa_dateo), tipo: 'tasa' },
    { label: 'Exitosos / dateos', valor: fmtPct(t.tasa_exito_sobre_dateos), tipo: 'tasa' },
    { label: 'Exitosos / gestiones', valor: fmtPct(t.tasa_exito_sobre_gestiones), tipo: 'tasa' },
    { label: 'Turnos / gestiones', valor: fmtPct(t.tasa_turno_sobre_gestiones), tipo: 'tasa' },
  ]
}

export interface FilaConteosTele {
  clave: string
  nombre: string
  gestiones: number
  dateos: number
  exitosos: number
  turnos: number
}

const fila = (clave: string, nombre: string, c: ConteosTelemercadeo): FilaConteosTele => ({
  clave,
  nombre,
  gestiones: c.gestiones,
  dateos: c.dateos,
  exitosos: c.exitosos,
  turnos: c.turnos,
})

export function filasAsesorTele(s: SuperInformeTelemercadeoResponse): FilaConteosTele[] {
  return s.por_asesor.map((a) =>
    fila(`a${a.agente_id}`, a.activo ? a.nombre : `${a.nombre} (inactivo)`, a),
  )
}

export function filasOrigenTele(s: SuperInformeTelemercadeoResponse): FilaConteosTele[] {
  return s.por_origen.map((o) => fila(`o${o.origen_id}`, o.nombre, o))
}

export function filasMedioTele(s: SuperInformeTelemercadeoResponse): FilaConteosTele[] {
  return s.por_medio.map((m) => fila(`m${m.medio}`, etiquetaMedio(m.medio), m))
}
