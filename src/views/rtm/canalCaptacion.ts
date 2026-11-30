// src/views/rtm/canalCaptacion.ts
// Desplegable "¿Cómo se enteró de nosotros?" de Crear/Editar turno: opciones,
// mapeo opción ↔ canal del backend y qué canal/asesor se envía al crear.
//
// 🆕 (2026-11-30) El canal TELE se muestra como "Telemercadeo" (antes "Call
// Center"). Solo cambia el texto: el valor interno sigue siendo `call_center`,
// el canal `TELE` y medio_entero guardado "Call Center". Con Telemercadeo el
// turno lleva asesor de Telemercadeo y origen (obligatorios).

export type MedioEntero = 'redes_sociales' | 'google_ads' | 'call_center' | 'fachada' | 'asesor'
export type CanalAtrib = 'FACHADA' | 'ASESOR' | 'TELE' | 'REDES' | 'GOOGLE_ADS'

export const medioEnteroItems: ReadonlyArray<{ title: string; value: MedioEntero }> = [
  { title: 'Redes Sociales', value: 'redes_sociales' },
  { title: 'Telemercadeo', value: 'call_center' },
  { title: 'Fachada', value: 'fachada' },
  { title: 'Asesor', value: 'asesor' },
  { title: 'Google ADS', value: 'google_ads' },
] as const

/** Canal del backend → opción del desplegable (desconocido → Fachada). */
export function canalToMedio(canal: string | null | undefined): MedioEntero {
  const c = (canal || '').toUpperCase()
  if (c === 'REDES') return 'redes_sociales'
  if (c === 'GOOGLE_ADS') return 'google_ads'
  if (c === 'TELE') return 'call_center'
  if (c === 'ASESOR') return 'asesor'
  return 'fachada'
}

/** Texto visible del canal TELE (antes "Call Center"). */
export const ETIQUETA_TELEMERCADEO = 'Telemercadeo'

/**
 * Etiqueta visible de un medio_entero guardado: "Call Center" (valor de la BD,
 * que no cambia) se muestra como "Telemercadeo". El resto, igual.
 */
export function etiquetaMedioEntero(valor: string | null | undefined): string {
  if (!valor) return ''
  return valor === 'Call Center' ? ETIQUETA_TELEMERCADEO : valor
}

/** Opción del desplegable → canal del backend (vacío → FACHADA). */
export function medioToCanal(medio: MedioEntero | null | undefined): CanalAtrib {
  switch (medio) {
    case 'redes_sociales': return 'REDES'
    case 'google_ads':     return 'GOOGLE_ADS'
    case 'call_center':    return 'TELE'
    case 'asesor':         return 'ASESOR'
    case 'fachada':
    default:               return 'FACHADA'
  }
}

/**
 * Lo que el operador deja elegido en el desplegable es lo que se guarda,
 * aunque la búsqueda haya sugerido otro canal. El asesor sugerido solo viaja
 * si el operador mantuvo el canal sugerido (si lo cambió, ese asesor ya no
 * corresponde).
 */
export function resolverCaptacion(
  medio: MedioEntero | null | undefined,
  sugerido: { canal?: CanalAtrib | null; agenteId?: number | null } = {}
): { canal: CanalAtrib; agenteCaptacionId: number | null } {
  const canal = medioToCanal(medio)
  const mantuvoSugerencia = !!sugerido.canal && sugerido.canal === canal
  return { canal, agenteCaptacionId: mantuvoSugerencia ? (sugerido.agenteId ?? null) : null }
}

export interface ElegidoTelemercadeo {
  agenteId?: number | null
  origenId?: number | null
}

/**
 * Lo que se envía al crear/editar el turno. Con Telemercadeo, el asesor y el
 * origen elegidos en sus selectores (precargados desde el dateo si lo había);
 * con los demás canales, igual que resolverCaptacion (sin origen).
 */
export function resolverCaptacionTurno(
  medio: MedioEntero | null | undefined,
  sugerido: { canal?: CanalAtrib | null; agenteId?: number | null } = {},
  tele: ElegidoTelemercadeo = {}
): { canal: CanalAtrib; agenteCaptacionId: number | null; telemercadeoOrigenId: number | null } {
  const canal = medioToCanal(medio)
  if (canal === 'TELE') {
    return {
      canal,
      agenteCaptacionId: tele.agenteId ?? null,
      telemercadeoOrigenId: tele.origenId ?? null,
    }
  }
  return { ...resolverCaptacion(medio, sugerido), telemercadeoOrigenId: null }
}

/**
 * Editar turno: con Telemercadeo, asesor y origen se exigen SOLO si el canal
 * cambia a Telemercadeo o cambia el asesor (un turno viejo "Call Center" sin
 * asesor ni origen se sigue editando en lo demás). Misma regla que update().
 */
export function exigeDatosTeleAlEditar(p: {
  canalOriginal: string | null | undefined
  medio: MedioEntero | null | undefined
  agenteOriginal: number | null | undefined
  agenteNuevo: number | null | undefined
}): boolean {
  if (medioToCanal(p.medio) !== 'TELE') return false
  const cambiaCanal = (p.canalOriginal || '').toUpperCase() !== 'TELE'
  const cambiaAsesor = (p.agenteNuevo ?? null) !== (p.agenteOriginal ?? null)
  return cambiaCanal || cambiaAsesor
}

/** ¿Falta el asesor o el origen con Telemercadeo? (el backend responde 400 igual). */
export function faltaDatosTelemercadeo(
  medio: MedioEntero | null | undefined,
  tele: ElegidoTelemercadeo
): boolean {
  return medioToCanal(medio) === 'TELE' && (!tele.agenteId || !tele.origenId)
}
