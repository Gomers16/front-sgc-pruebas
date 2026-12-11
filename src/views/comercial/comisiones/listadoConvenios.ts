import type {
  CausaFueraListado,
  LiquidacionConvenio,
  ListadoConveniosPdf,
  TipoListadoConvenio,
} from '@/services/reportesAdminService'

// "Listado PDF" de la sección Convenios (modal Liquidación RTM).
//
// La tabla tiene una fila por convenio + asesor comercial y muestra comisiones
// de cualquier estado. El PDF tiene una fila por convenio y solo los que tienen
// algo que cancelar en el período: el backend marca cada fila con
// `en_listado` (y `causa_fuera_listado`: todas ANULADAS o $0). Chips, casillas,
// contador "Listado PDF (n)" y PDF cuentan con las mismas reglas de aquí.

export type ListaConvenioChip = 'TODAS' | TipoListadoConvenio

type Fila = Pick<LiquidacionConvenio, 'convenio_id' | 'tipo_listado'> &
  Partial<Pick<LiquidacionConvenio, 'en_listado' | 'causa_fuera_listado'>>

export const TEXTO_CAUSA_FUERA_LISTADO: Record<CausaFueraListado, string> = {
  ANULADAS: 'Todas sus comisiones del período están ANULADAS: no entra al listado PDF.',
  VALOR_CERO: 'Valor a cancelar $ 0 en el período: no entra al listado PDF.',
}

export function tipoListadoDeFila(r: Fila): TipoListadoConvenio {
  return r.tipo_listado ?? 'OTROS'
}

/** ¿El convenio de esta fila es una fila del PDF? (sin el campo: backend anterior → sí). */
export function entraAlListado(r: Fila): boolean {
  return r.en_listado !== false
}

/** Con un chip de lista, solo los convenios de esa lista que entran al PDF; "Todas" muestra todo. */
export function filaVisibleEnLista(r: Fila, activa: ListaConvenioChip): boolean {
  if (activa === 'TODAS') return true
  return entraAlListado(r) && tipoListadoDeFila(r) === activa
}

/** Convenios distintos por chip: "Todas" = todos los de la tabla; cada lista = los de su PDF. */
export function conteoListas(filas: Fila[]): Record<ListaConvenioChip, number> {
  const ids: Record<ListaConvenioChip, Set<number>> = {
    TODAS: new Set(),
    EFECTIVO: new Set(),
    TRANSFERENCIA: new Set(),
    OTROS: new Set(),
  }
  for (const r of filas) {
    ids.TODAS.add(r.convenio_id)
    if (entraAlListado(r)) ids[tipoListadoDeFila(r)].add(r.convenio_id)
  }
  return {
    TODAS: ids.TODAS.size,
    EFECTIVO: ids.EFECTIVO.size,
    TRANSFERENCIA: ids.TRANSFERENCIA.size,
    OTROS: ids.OTROS.size,
  }
}

/** Convenios distintos de la tabla que no entran a ningún listado (sin nada que cancelar). */
export function conveniosFueraDeListados(filas: Fila[]): number {
  const fuera = new Set<number>()
  const dentro = new Set<number>()
  for (const r of filas) (entraAlListado(r) ? dentro : fuera).add(r.convenio_id)
  return [...fuera].filter((id) => !dentro.has(id)).length
}

/**
 * convenio_ids que se mandan al generar: los marcados en "Exportar" que se
 * ven en la tabla (búsqueda/estado y chip activo) y entran al PDF. Con
 * "Todas" no se genera. Vacío → el backend imprime toda la lista.
 */
export function idsParaListado(
  filas: Fila[],
  marcados: Iterable<number>,
  activa: ListaConvenioChip,
  visible: (indice: number) => boolean,
): number[] {
  if (activa === 'TODAS') return []
  const ids: number[] = []
  for (const i of marcados) {
    const r = filas[i]
    if (r && visible(i) && filaVisibleEnLista(r, activa)) ids.push(r.convenio_id)
  }
  return [...new Set(ids)]
}

/** " (se omitieron 2 sin valor a cancelar)" para el aviso de generado. */
export function textoOmitidos(omitidos: number[]): string {
  if (!omitidos.length) return ''
  return omitidos.length === 1
    ? ' (se omitió 1 convenio sin valor a cancelar)'
    : ` (se omitieron ${omitidos.length} convenios sin valor a cancelar)`
}

const plural = (n: number, uno: string, varios: string) => (n === 1 ? uno : varios)

type RespuestaListado = Pick<
  ListadoConveniosPdf,
  | 'consecutivoDesde'
  | 'consecutivoHasta'
  | 'conveniosOmitidos'
  | 'liberados'
  | 'corridos'
  | 'periodoCerrado'
  | 'conveniosSinNumero'
>

/**
 * Aviso al generar el listado: rango real de números del PDF, omitidos y,
 * si aplica, la renumeración del período o que estaba cerrado.
 */
export function textoAvisoListado(nombreLista: string, r: RespuestaListado): string {
  const { consecutivoDesde: desde, consecutivoHasta: hasta } = r
  const numeros = !desde
    ? ''
    : desde === hasta || !hasta
      ? `: N.º ${desde}`
      : `: N.º ${desde} a ${hasta}`
  let texto = `Listado de ${nombreLista} generado${numeros}${textoOmitidos(r.conveniosOmitidos)}.`
  if (r.liberados || r.corridos) {
    const partes: string[] = []
    if (r.liberados) {
      partes.push(
        plural(r.liberados, '1 número quedó libre', `${r.liberados} números quedaron libres`),
      )
    }
    if (r.corridos) {
      partes.push(
        plural(
          r.corridos,
          '1 convenio bajó de número',
          `${r.corridos} convenios bajaron de número`,
        ),
      )
    }
    texto += ` Se renumeró el período (${partes.join(' y ')}): los PDF anteriores de este período ya no coinciden.`
  }
  if (r.periodoCerrado) {
    texto += ' El período ya está cerrado (hay uno posterior): se conservaron sus números.'
  }
  if (r.conveniosSinNumero.length) {
    const n = r.conveniosSinNumero.length
    texto += ` ${plural(n, '1 convenio nuevo no se imprimió', `${n} convenios nuevos no se imprimieron`)}: no tienen número en un período cerrado.`
  }
  return texto
}

/** El aviso va en amarillo si quedaron convenios sin imprimir. */
export function avisoListadoEsAdvertencia(
  r: Pick<RespuestaListado, 'conveniosSinNumero'>,
): boolean {
  return r.conveniosSinNumero.length > 0
}
