// src/views/facturacion/totalesTicketOcr.ts
//
// Coherencia de los totales del ticket en "Subir ticket": subtotal + IVA −
// retenciones debe ser igual al total factura (± tolerancia de redondeo).
// El backend (POST /api/ocr/parse-ticket → validacion.totales) hace la misma
// cuenta sobre lo que leyó el OCR y, si puede, propone una corrección; aquí se
// vuelve a revisar en vivo mientras la cajera edita los campos.

export const TOLERANCIA_TOTALES = 2 // pesos

export type CampoTotal = 'subtotal' | 'iva' | 'totalFactura'

export interface ValoresTotales {
  subtotal: number
  iva: number
  totalFactura: number
  retenciones?: number
}

/** Lo que devuelve el backend en validacion.totales. */
export interface ValidacionTotalesOcr {
  cuadra: boolean | null
  diferencia: number
  camposRevisar: CampoTotal[]
  sugerencia: {
    subtotal: number
    iva: number
    totalFactura: number
    cambios: { campo: CampoTotal; leido: number; propuesto: number }[]
  } | null
  mensaje: string | null
}

/** null si falta subtotal o total (no hay con qué comparar). */
export function totalesCuadran(v: ValoresTotales): boolean | null {
  const sub = Number(v.subtotal) || 0
  const tot = Number(v.totalFactura) || 0
  if (!sub || !tot) return null
  const diferencia = sub + (Number(v.iva) || 0) - (Number(v.retenciones) || 0) - tot
  return Math.abs(diferencia) <= TOLERANCIA_TOTALES
}

/**
 * Campos a marcar con advertencia. Si el backend propuso una corrección y los
 * valores siguen siendo los que leyó el OCR, se marcan solo los que cambiarían;
 * si no, los tres.
 */
export function camposConAdvertencia(
  v: ValoresTotales,
  ocr: ValidacionTotalesOcr | null
): CampoTotal[] {
  if (totalesCuadran(v) !== false) return []
  const sug = sugerenciaVigente(v, ocr)
  return sug ? sug.cambios.map((c) => c.campo) : ['subtotal', 'iva', 'totalFactura']
}

/**
 * La corrección del backend solo se ofrece mientras los campos que cambiaría
 * conservan el valor que leyó el OCR (si la cajera ya los editó, no aplica).
 */
export function sugerenciaVigente(
  v: ValoresTotales,
  ocr: ValidacionTotalesOcr | null
): ValidacionTotalesOcr['sugerencia'] {
  const sug = ocr?.sugerencia
  if (!sug || totalesCuadran(v) !== false) return null
  return sug.cambios.every((c) => Number(v[c.campo]) === c.leido) ? sug : null
}
