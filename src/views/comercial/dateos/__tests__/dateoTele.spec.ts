import { describe, expect, it } from 'vitest'
import {
  CANAL_ITEMS_LISTADO,
  CANAL_LISTADO_DEFAULT,
  CAMPOS_BLOQUEADOS_TELE,
  CHIP_SIN_COMISION_TELE,
  esDateoTele,
  etiquetaCanalDateo,
  medioGestionTele,
  puedeFiltrarOrigenTele,
  rutaGestionTele,
  textoCicloTele,
} from '../dateoTele'
import type { GestionDelDateo } from '@/services/dateosService'

const gestion: GestionDelDateo = {
  id: 41,
  created_at: '2026-11-30T10:00:00.000Z',
  usuario_id: 9,
  usuario_nombre: 'Ana Pérez',
  agente_id: 7,
  medio: 'WHATSAPP',
  resultado: 'DATEADO',
  numero_en_ciclo: 2,
  placa: 'ABC123',
  ciclo: {
    id: 5,
    numero_gestiones: 3,
    abierto: false,
    cerrado_motivo: 'DATEADO',
    cerrado_at: null,
  },
}

const usuario = (rol: string, agenteTipo: string | null = null) => ({
  rol: { nombre: rol },
  agenteTipo,
})

describe('dateoTele', () => {
  it('filtro de canal: Asesor por defecto (lo de siempre) y Telemercadeo', () => {
    expect(CANAL_LISTADO_DEFAULT).toBe('ASESOR')
    expect(CANAL_ITEMS_LISTADO.map((c) => c.value)).toEqual(['ASESOR', 'TELE'])
  })

  it('etiqueta del canal real', () => {
    expect(etiquetaCanalDateo('ASESOR')).toBe('Asesor')
    expect(etiquetaCanalDateo('TELE')).toBe('Telemercadeo')
    expect(etiquetaCanalDateo('FACHADA')).toBe('Fachada')
    expect(etiquetaCanalDateo(null)).toBe('—')
  })

  it('esDateoTele: marca del backend; si no viene, canal o agente', () => {
    expect(esDateoTele({ canal: 'ASESOR', es_telemercadeo: true })).toBe(true)
    expect(esDateoTele({ canal: 'TELE', es_telemercadeo: false })).toBe(false)
    expect(esDateoTele({ canal: 'TELE' })).toBe(true)
    expect(
      esDateoTele({ canal: 'ASESOR', agente: { id: 1, nombre: 'x', tipo: 'ASESOR_TELEMERCADEO' } }),
    ).toBe(true)
    expect(
      esDateoTele({ canal: 'ASESOR', agente: { id: 1, nombre: 'x', tipo: 'ASESOR_COMERCIAL' } }),
    ).toBe(false)
    expect(esDateoTele(null)).toBe(false)
  })

  it('campos bloqueados y chip de sin comisión', () => {
    expect([...CAMPOS_BLOQUEADOS_TELE]).toEqual([
      'canal',
      'agente_id',
      'convenio_id',
      'descuento_id',
      'es_avance',
    ])
    expect(CHIP_SIN_COMISION_TELE).toBe('Sin comisión (Telemercadeo)')
  })

  it('filtro de origen: SUPER_ADMIN, GERENCIA y COMERCIAL; CONTABILIDAD no', () => {
    expect(puedeFiltrarOrigenTele(usuario('SUPER_ADMIN'))).toBe(true)
    expect(puedeFiltrarOrigenTele(usuario('GERENCIA'))).toBe(true)
    expect(puedeFiltrarOrigenTele(usuario('COMERCIAL'))).toBe(true)
    expect(puedeFiltrarOrigenTele(usuario('CONTABILIDAD'))).toBe(false)
    expect(puedeFiltrarOrigenTele(null)).toBe(false)
  })

  it('texto del ciclo y medio', () => {
    expect(textoCicloTele(gestion)).toBe('Seguimiento 2 de 3 · Cerrado: dateado')
    expect(textoCicloTele({ ...gestion, ciclo: { ...gestion.ciclo!, abierto: true } })).toBe(
      'Seguimiento 2 de 3 · ciclo abierto',
    )
    expect(textoCicloTele({ ...gestion, ciclo: null })).toBe('Seguimiento 2')
    expect(textoCicloTele(null)).toBe('—')
    expect(medioGestionTele(gestion)).toBe('WhatsApp')
  })

  it('enlace a la gestión según quién mira', () => {
    expect(rutaGestionTele(gestion, usuario('GERENCIA'))).toEqual({
      name: 'TelemercadeoControl',
      query: { tab: 'gestiones', placa: 'ABC123' },
    })
    expect(rutaGestionTele(gestion, usuario('COMERCIAL', 'ASESOR_TELEMERCADEO'))).toEqual({
      name: 'TelemercadeoMiGestion',
      query: { placa: 'ABC123' },
    })
    expect(rutaGestionTele(gestion, usuario('COMERCIAL', 'ASESOR_COMERCIAL'))).toBeNull()
    expect(rutaGestionTele(gestion, usuario('CONTABILIDAD'))).toBeNull()
    expect(rutaGestionTele(null, usuario('GERENCIA'))).toBeNull()
  })
})
