import { describe, expect, it } from 'vitest'
import type { LiquidacionConvenio } from '@/services/reportesAdminService'
import {
  conteoListas,
  conveniosFueraDeListados,
  entraAlListado,
  filaVisibleEnLista,
  idsParaListado,
  avisoListadoEsAdvertencia,
  textoAvisoListado,
  textoOmitidos,
} from '../listadoConvenios'

type Fila = Pick<
  LiquidacionConvenio,
  'convenio_id' | 'tipo_listado' | 'en_listado' | 'causa_fuera_listado'
>

const f = (convenio_id: number, tipo_listado: Fila['tipo_listado'], en_listado = true): Fila => ({
  convenio_id,
  tipo_listado,
  en_listado,
  causa_fuera_listado: en_listado ? null : 'ANULADAS',
})

// Caso de producción (2026-12-10): 773 de transferencia con todas sus
// comisiones ANULADAS salía en el chip Transferencia, con casilla, y el
// backend lo rechazaba al generar.
const filas: Fila[] = [
  f(10, 'EFECTIVO'),
  f(10, 'EFECTIVO'), // mismo convenio, otro asesor
  f(20, 'TRANSFERENCIA'),
  f(773, 'TRANSFERENCIA', false),
  f(30, 'OTROS'),
  f(40, 'TRANSFERENCIA', false), // $0
]

describe('conteo de los chips', () => {
  it('cada lista cuenta los convenios de su PDF; "Todas" los de la tabla', () => {
    expect(conteoListas(filas)).toEqual({ TODAS: 5, EFECTIVO: 1, TRANSFERENCIA: 1, OTROS: 1 })
  })

  it('convenios de la tabla que no entran a ningún listado', () => {
    expect(conveniosFueraDeListados(filas)).toBe(2)
  })

  it('sin en_listado (backend anterior) cuenta como dentro', () => {
    const vieja = { convenio_id: 5, tipo_listado: 'EFECTIVO' } as Fila
    expect(entraAlListado(vieja)).toBe(true)
    expect(conteoListas([vieja]).EFECTIVO).toBe(1)
  })
})

describe('visibilidad por chip', () => {
  it('con un chip, el convenio sin nada que cancelar no se ve ni es seleccionable', () => {
    expect(filaVisibleEnLista(filas[3], 'TRANSFERENCIA')).toBe(false)
    expect(filaVisibleEnLista(filas[2], 'TRANSFERENCIA')).toBe(true)
  })

  it('"Todas" muestra todo (también lo anulado)', () => {
    expect(filas.every((r) => filaVisibleEnLista(r, 'TODAS'))).toBe(true)
  })
})

describe('convenio_ids que se mandan', () => {
  const todosVisibles = () => true

  it('solo los marcados del chip activo que entran al PDF, sin repetir', () => {
    expect(idsParaListado(filas, [0, 1, 2, 3, 4, 5], 'TRANSFERENCIA', todosVisibles)).toEqual([20])
    expect(idsParaListado(filas, [0, 1], 'EFECTIVO', todosVisibles)).toEqual([10])
  })

  it('el 773 marcado (todas ANULADAS) no se manda', () => {
    expect(idsParaListado(filas, [3], 'TRANSFERENCIA', todosVisibles)).toEqual([])
  })

  it('los marcados ocultos por búsqueda o estado no se mandan', () => {
    const soloLaPrimera = (i: number) => i === 0
    expect(idsParaListado(filas, [0, 2], 'TRANSFERENCIA', soloLaPrimera)).toEqual([])
    expect(idsParaListado(filas, [0, 2], 'EFECTIVO', soloLaPrimera)).toEqual([10])
  })

  it('con "Todas" no se manda nada (no se genera)', () => {
    expect(idsParaListado(filas, [0, 2], 'TODAS', todosVisibles)).toEqual([])
  })

  it('índices que ya no existen se ignoran', () => {
    expect(idsParaListado(filas, [99], 'EFECTIVO', todosVisibles)).toEqual([])
  })
})

describe('aviso de omitidos', () => {
  it('singular, plural y vacío', () => {
    expect(textoOmitidos([])).toBe('')
    expect(textoOmitidos([773])).toBe(' (se omitió 1 convenio sin valor a cancelar)')
    expect(textoOmitidos([773, 40])).toBe(' (se omitieron 2 convenios sin valor a cancelar)')
  })
})

describe('aviso al generar el listado (serie única por sede y año)', () => {
  const base = {
    consecutivoDesde: '024' as string | null,
    consecutivoHasta: '027' as string | null,
    conveniosOmitidos: [] as number[],
    liberados: 0,
    corridos: 0,
    periodoCerrado: false,
    conveniosSinNumero: [] as number[],
  }

  it('rango real del PDF: transferencia empieza donde terminó efectivo', () => {
    expect(textoAvisoListado('Transferencia', base)).toBe(
      'Listado de Transferencia generado: N.º 024 a 027.',
    )
    expect(textoAvisoListado('Efectivo', { ...base, consecutivoHasta: '024' })).toBe(
      'Listado de Efectivo generado: N.º 024.',
    )
    expect(textoAvisoListado('Otros', { ...base, consecutivoDesde: null })).toBe(
      'Listado de Otros generado.',
    )
    expect(avisoListadoEsAdvertencia(base)).toBe(false)
  })

  it('dice si hubo renumeración (133 → 132: uno libre y los de después bajan)', () => {
    expect(textoAvisoListado('Transferencia', { ...base, liberados: 1, corridos: 96 })).toBe(
      'Listado de Transferencia generado: N.º 024 a 027. Se renumeró el período (1 número quedó libre y 96 convenios bajaron de número): los PDF anteriores de este período ya no coinciden.',
    )
    expect(textoAvisoListado('Efectivo', { ...base, corridos: 1 })).toContain(
      '(1 convenio bajó de número)',
    )
    expect(textoAvisoListado('Efectivo', { ...base, liberados: 2 })).toContain(
      '(2 números quedaron libres)',
    )
  })

  it('período cerrado y convenios nuevos sin número: aviso en amarillo', () => {
    const r = { ...base, periodoCerrado: true, conveniosSinNumero: [8, 9] }
    expect(textoAvisoListado('Efectivo', r)).toBe(
      'Listado de Efectivo generado: N.º 024 a 027. El período ya está cerrado (hay uno posterior): se conservaron sus números. 2 convenios nuevos no se imprimieron: no tienen número en un período cerrado.',
    )
    expect(avisoListadoEsAdvertencia(r)).toBe(true)
  })

  it('con omitidos sin valor a cancelar', () => {
    expect(textoAvisoListado('Efectivo', { ...base, conveniosOmitidos: [773] })).toBe(
      'Listado de Efectivo generado: N.º 024 a 027 (se omitió 1 convenio sin valor a cancelar).',
    )
  })
})
