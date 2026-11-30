import { describe, expect, it } from 'vitest'
import {
  avisoSeccionTele,
  estadoSeccionTele,
  filasAsesorTele,
  filasMedioTele,
  filasOrigenTele,
  kpisEmbudoTele,
  NOTA_TURNOS_TELE,
  TEXTO_SIN_GESTIONES,
} from '../superInformeTelemercadeo'
import type { SuperInformeTelemercadeoResponse } from '@/services/reportesAdminService'

const c = (gestiones: number, dateos: number, exitosos: number, turnos: number) => {
  const t = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 1000) / 10 : null)
  return {
    gestiones,
    dateos,
    exitosos,
    turnos,
    tasa_dateo: t(dateos, gestiones),
    tasa_exito_sobre_dateos: t(exitosos, dateos),
    tasa_exito_sobre_gestiones: t(exitosos, gestiones),
    tasa_turno_sobre_gestiones: t(turnos, gestiones),
  }
}

const conDatos: SuperInformeTelemercadeoResponse = {
  fecha_inicio: '2033-06-10',
  fecha_fin: '2033-06-12',
  disponible: true,
  motivo: null,
  sin_datos: false,
  totales: c(3, 3, 1, 2),
  por_asesor: [
    { agente_id: 1, nombre: 'Ana', activo: true, ...c(2, 2, 1, 2) },
    { agente_id: 2, nombre: 'Beto', activo: false, ...c(1, 1, 0, 0) },
  ],
  por_origen: [
    { origen_id: 1, codigo: 'RECURRENCIA', nombre: 'Recurrencia', ...c(1, 1, 0, 0) },
    { origen_id: 2, codigo: 'GOOGLE_ADS', nombre: 'Google ADS', ...c(1, 2, 1, 2) },
  ],
  por_medio: [
    { medio: 'LLAMADA', ...c(1, 0, 0, 0) },
    { medio: 'SMS', ...c(1, 1, 0, 0) },
  ],
}

const vacio: SuperInformeTelemercadeoResponse = {
  ...conDatos,
  sin_datos: true,
  totales: c(0, 0, 0, 0),
  por_asesor: [{ agente_id: 1, nombre: 'Ana', activo: true, ...c(0, 0, 0, 0) }],
  por_origen: [],
  por_medio: [],
}

describe('superInformeTelemercadeo', () => {
  it('estado y aviso: con datos, sin gestiones y no disponible', () => {
    expect(estadoSeccionTele(conDatos)).toBe('CON_DATOS')
    expect(avisoSeccionTele(conDatos)).toBeNull()
    expect(estadoSeccionTele(vacio)).toBe('SIN_DATOS')
    expect(avisoSeccionTele(vacio)).toBe(TEXTO_SIN_GESTIONES)
    const noDisp = {
      ...vacio,
      disponible: false,
      totales: null,
      motivo: 'No disponible para este rango: El rango máximo es de 2 años.',
    }
    expect(estadoSeccionTele(noDisp)).toBe('NO_DISPONIBLE')
    expect(avisoSeccionTele(noDisp)).toContain('2 años')
    expect(avisoSeccionTele({ ...noDisp, motivo: null })).toBe('No disponible para este rango.')
  })

  it('embudo: 4 conteos y 4 tasas con el mismo formato que Control', () => {
    const k = kpisEmbudoTele(conDatos.totales!)
    expect(k.map((x) => x.valor)).toEqual([
      '3',
      '3',
      '1',
      '2',
      '0',
      '100%',
      '33.3%',
      '33.3%',
      '66.7%',
    ])
    expect(k.filter((x) => x.tipo === 'tasa')).toHaveLength(4)
  })

  it('tasas con denominador 0 → "—", nunca NaN', () => {
    const k = kpisEmbudoTele(c(0, 0, 0, 0))
    expect(k.slice(5).map((x) => x.valor)).toEqual(['—', '—', '—', '—'])
    expect(JSON.stringify(k)).not.toContain('NaN')
  })

  it('tablas por asesor (marca inactivo), origen y medio (etiquetas de Control)', () => {
    expect(filasAsesorTele(conDatos)).toEqual([
      { clave: 'a1', nombre: 'Ana', gestiones: 2, dateos: 2, exitosos: 1, turnos: 2 },
      { clave: 'a2', nombre: 'Beto (inactivo)', gestiones: 1, dateos: 1, exitosos: 0, turnos: 0 },
    ])
    expect(filasOrigenTele(conDatos).map((f) => [f.nombre, f.dateos])).toEqual([
      ['Recurrencia', 1],
      ['Google ADS', 2],
    ])
    expect(filasMedioTele(conDatos).map((f) => f.nombre)).toEqual(['Llamada', 'Mensaje de texto'])
  })

  it('sin dinero ni comisiones en las filas; nota de turnos visible', () => {
    const todo = JSON.stringify([
      filasAsesorTele(conDatos),
      filasOrigenTele(conDatos),
      filasMedioTele(conDatos),
    ])
    expect(todo).not.toMatch(/monto|comision|valor|pesos/i)
    expect(NOTA_TURNOS_TELE).toContain('turnos directos')
    expect(NOTA_TURNOS_TELE).not.toContain('Call Center')
  })
})
