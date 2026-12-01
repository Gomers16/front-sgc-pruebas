import { describe, expect, it } from 'vitest'
import {
  camposConAdvertencia,
  sugerenciaVigente,
  totalesCuadran,
  type ValidacionTotalesOcr,
} from '../totalesTicketOcr'

// Ticket FV POS1 - 10525 (Bogotá): el OCR leyó 294.388 y 244.316.
const leidoPos1 = { subtotal: 294388, iva: 244316, totalFactura: 338696 }
const ocrPos1: ValidacionTotalesOcr = {
  cuadra: false,
  diferencia: 294388 + 244316 - 338696,
  camposRevisar: ['subtotal', 'iva'],
  sugerencia: {
    subtotal: 294380,
    iva: 44316,
    totalFactura: 338696,
    cambios: [
      { campo: 'subtotal', leido: 294388, propuesto: 294380 },
      { campo: 'iva', leido: 244316, propuesto: 44316 },
    ],
  },
  mensaje: 'no cuadra',
}

describe('totalesCuadran', () => {
  it('ticket POS1 bien leído cuadra', () => {
    expect(totalesCuadran({ subtotal: 294380, iva: 44316, totalFactura: 338696 })).toBe(true)
  })
  it('ticket FE cuadra', () => {
    expect(totalesCuadran({ subtotal: 294820, iva: 44400, totalFactura: 339220 })).toBe(true)
  })
  it('subtotal e IVA mal leídos no cuadran', () => {
    expect(totalesCuadran(leidoPos1)).toBe(false)
  })
  it('tolera diferencias de redondeo', () => {
    expect(totalesCuadran({ subtotal: 294382, iva: 44316, totalFactura: 338696 })).toBe(true)
  })
  it('resta las retenciones', () => {
    expect(
      totalesCuadran({ subtotal: 294380, iva: 44316, retenciones: 1000, totalFactura: 337696 })
    ).toBe(true)
  })
  it('sin subtotal o sin total no valida', () => {
    expect(totalesCuadran({ subtotal: 0, iva: 44316, totalFactura: 338696 })).toBeNull()
    expect(totalesCuadran({ subtotal: 294380, iva: 44316, totalFactura: 0 })).toBeNull()
  })
})

describe('sugerencia del OCR', () => {
  it('se ofrece mientras los valores siguen siendo los leídos', () => {
    expect(sugerenciaVigente(leidoPos1, ocrPos1)).toEqual(ocrPos1.sugerencia)
    expect(camposConAdvertencia(leidoPos1, ocrPos1)).toEqual(['subtotal', 'iva'])
  })

  it('deja de ofrecerse si la cajera editó un campo, y se marcan los tres', () => {
    const editado = { ...leidoPos1, iva: 44300 }
    expect(sugerenciaVigente(editado, ocrPos1)).toBeNull()
    expect(camposConAdvertencia(editado, ocrPos1)).toEqual(['subtotal', 'iva', 'totalFactura'])
  })

  it('al aplicar la sugerencia los totales cuadran y no queda advertencia', () => {
    const s = ocrPos1.sugerencia!
    const aplicado = { subtotal: s.subtotal, iva: s.iva, totalFactura: s.totalFactura }
    expect(totalesCuadran(aplicado)).toBe(true)
    expect(camposConAdvertencia(aplicado, ocrPos1)).toEqual([])
    expect(sugerenciaVigente(aplicado, ocrPos1)).toBeNull()
  })

  it('sin validación del backend marca los tres campos', () => {
    expect(camposConAdvertencia(leidoPos1, null)).toEqual(['subtotal', 'iva', 'totalFactura'])
  })
})
