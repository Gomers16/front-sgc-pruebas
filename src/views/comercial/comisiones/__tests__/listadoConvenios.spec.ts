import { describe, expect, it } from 'vitest'
import type { LiquidacionConvenio } from '@/services/reportesAdminService'
import {
  conteoListas,
  conveniosFueraDeListados,
  entraAlListado,
  filaVisibleEnLista,
  idsParaListado,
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
