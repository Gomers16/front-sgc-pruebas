import { describe, expect, it } from 'vitest'
import {
  calcularResumenContable,
  grupoVehiculo,
  resumenComoTabla,
  resumenComoTexto,
  resumenCompacto,
  textoRechazo,
  traerTodasLasPaginas,
  crearSecuenciaDeCargas,
  estadoAlIniciarCarga,
  estadoCargaVacio,
  estadoTrasCarga,
  MAX_PAGINAS,
  TopeDePaginasError,
  type ResultadoCargaDia,
  type TurnoParaResumen,
} from '../resumenContable'

const turno = (over: Partial<TurnoParaResumen>): TurnoParaResumen => ({
  servicioCodigo: 'RTM',
  tipoVehiculo: 'Liviano Particular',
  estado: 'finalizado',
  esSegundaVez: 0,
  resultadoCertificacion: null,
  ...over,
})

const fila = (r: ReturnType<typeof calcularResumenContable>, clave: string) =>
  r.filas.find((f) => f.clave === clave)!

describe('grupoVehiculo', () => {
  it('clasifica los 4 valores reales y deja lo demás en Otros', () => {
    expect(grupoVehiculo('Motocicleta')).toBe('motos')
    expect(grupoVehiculo('Liviano Particular')).toBe('livianos')
    expect(grupoVehiculo('Liviano Taxi')).toBe('livianos')
    expect(grupoVehiculo('Liviano Público')).toBe('livianos')
    expect(grupoVehiculo(null)).toBe('otros')
    expect(grupoVehiculo('Desconocido')).toBe('otros')
  })
})

describe('calcularResumenContable', () => {
  it('sin segunda vez: la fila existe en 0 y su rechazo es "—"', () => {
    const r = calcularResumenContable([turno({}), turno({ tipoVehiculo: 'Motocicleta' })])
    expect(fila(r, 'RTM_SEGUNDA').total).toBe(0)
    expect(fila(r, 'RTM_PRIMERA')).toMatchObject({ motos: 1, livianos: 1, otros: 0, total: 2 })
    expect(fila(r, 'RTM_TOTAL').total).toBe(2)
    expect(r.rechazo.segundaVez.porcentaje).toBeNull()
    expect(textoRechazo(r.rechazo.segundaVez)).toBe('—')
  })

  it('denominador 0 → "—", nunca 0% ni NaN', () => {
    const r = calcularResumenContable([])
    expect(r.rechazo.primeraVez.porcentaje).toBeNull()
    expect(textoRechazo(r.rechazo.primeraVez)).toBe('—')
    expect(fila(r, 'TOTAL').total).toBe(0)
  })

  it('turnos sin resultado van aparte y no entran al denominador', () => {
    const r = calcularResumenContable([
      turno({ resultadoCertificacion: 'RECHAZADA' }),
      turno({ resultadoCertificacion: 'APROBADA' }),
      turno({ resultadoCertificacion: 'APROBADA' }),
      turno({ resultadoCertificacion: 'APROBADA' }),
      turno({ resultadoCertificacion: null }),
      turno({ resultadoCertificacion: null }),
    ])
    expect(r.rechazo.primeraVez).toMatchObject({ aprobadas: 3, rechazadas: 1, sinResultado: 2, porcentaje: 25 })
    expect(textoRechazo(r.rechazo.primeraVez)).toBe('25,0% (1 de 4)')
  })

  it('separa RTM primera/segunda vez (0/1 o boolean) y cada uno tiene su rechazo', () => {
    const r = calcularResumenContable([
      turno({ esSegundaVez: 1, resultadoCertificacion: 'APROBADA' }),
      turno({ esSegundaVez: true, resultadoCertificacion: 'RECHAZADA', tipoVehiculo: 'Motocicleta' }),
      turno({ esSegundaVez: 0, resultadoCertificacion: 'APROBADA' }),
    ])
    expect(fila(r, 'RTM_SEGUNDA')).toMatchObject({ motos: 1, livianos: 1, total: 2 })
    expect(fila(r, 'RTM_PRIMERA').total).toBe(1)
    expect(r.rechazo.segundaVez.porcentaje).toBe(50)
    expect(r.rechazo.primeraVez.porcentaje).toBe(0)
  })

  it('mezcla de tipos y servicios: filas por servicio y total general', () => {
    const r = calcularResumenContable([
      turno({}),
      turno({ servicioCodigo: 'SOAT', tipoVehiculo: 'Motocicleta' }),
      turno({ servicioCodigo: 'PREV', tipoVehiculo: 'Liviano Taxi', esSegundaVez: 1 }),
      turno({ servicioCodigo: 'peri', tipoVehiculo: null }),
    ])
    expect(fila(r, 'SOAT')).toMatchObject({ motos: 1, total: 1 })
    expect(fila(r, 'PREV')).toMatchObject({ livianos: 1, total: 1 })
    expect(fila(r, 'PERI')).toMatchObject({ otros: 1, total: 1 })
    expect(fila(r, 'TOTAL')).toMatchObject({ motos: 1, livianos: 2, otros: 1, total: 4 })
  })

  it('un servicio no previsto tiene su propia fila después de los fijos', () => {
    const r = calcularResumenContable([
      turno({ servicioCodigo: 'LAVADO' }),
      turno({ servicioCodigo: null }),
    ])
    expect(r.filas.map((f) => f.clave)).toEqual([
      'RTM_PRIMERA',
      'RTM_SEGUNDA',
      'RTM_TOTAL',
      'SOAT',
      'PREV',
      'PERI',
      'LAVADO',
      'SIN SERVICIO',
      'TOTAL',
    ])
    expect(fila(r, 'LAVADO').total).toBe(1)
    expect(fila(r, 'TOTAL').total).toBe(2)
  })

  it('excluye cancelados e inactivos de conteos y de rechazo', () => {
    const r = calcularResumenContable([
      turno({ estado: 'cancelado', resultadoCertificacion: 'RECHAZADA' }),
      turno({ estado: 'inactivo' }),
      turno({ estado: 'activo' }),
    ])
    expect(fila(r, 'TOTAL').total).toBe(1)
    expect(r.rechazo.primeraVez).toMatchObject({ rechazadas: 0, sinResultado: 1 })
  })
})

describe('exportación', () => {
  it('la tabla lleva fecha, filtros, encabezado, filas e indicadores', () => {
    const r = calcularResumenContable([turno({ resultadoCertificacion: 'RECHAZADA' })])
    const tabla = resumenComoTabla(r, '2026-10-23', 'Servicio RTM')
    expect(tabla[1]).toEqual(['Fecha', '2026-10-23'])
    expect(tabla[2]).toEqual(['Filtros', 'Servicio RTM'])
    expect(tabla).toContainEqual(['Servicio', 'Motos', 'Livianos', 'Otros', 'Total'])
    expect(tabla).toContainEqual(['TOTAL GENERAL', 0, 1, 0, 1])
    expect(tabla).toContainEqual(['% rechazo RTM primera vez', '100,0% (1 de 1)', '0 sin resultado'])
  })

  it('el texto va tabulado, una línea por fila', () => {
    const texto = resumenComoTexto(calcularResumenContable([]), '2026-10-23')
    expect(texto).toContain('Servicio\tMotos\tLivianos\tOtros\tTotal')
    expect(texto).toContain('RTM · Primera vez\t0\t0\t0\t0')
    expect(texto).not.toContain('Filtros')
  })
})

describe('resumenCompacto', () => {
  it('sin turnos: sinTurnos, sin columna Otros y filas fijas en 0', () => {
    const c = resumenCompacto(calcularResumenContable([]))
    expect(c.sinTurnos).toBe(true)
    expect(c.mostrarOtros).toBe(false)
    expect(c.filas.map((f) => f.etiqueta)).toEqual(['RTM 1ª vez', 'RTM 2ª vez', 'SOAT', 'PREV', 'PERI', 'Total'])
  })

  it('solo cancelados o inactivos cuenta como sin turnos', () => {
    const c = resumenCompacto(calcularResumenContable([turno({ estado: 'cancelado' }), turno({ estado: 'inactivo' })]))
    expect(c.sinTurnos).toBe(true)
  })

  it('quita el subtotal RTM, agrega servicios no previstos con datos y el total cuadra', () => {
    const c = resumenCompacto(
      calcularResumenContable([
        turno({}),
        turno({ esSegundaVez: 1, tipoVehiculo: 'Motocicleta' }),
        turno({ servicioCodigo: 'LAVADO', tipoVehiculo: null }),
      ])
    )
    expect(c.sinTurnos).toBe(false)
    expect(c.mostrarOtros).toBe(true)
    expect(c.filas.map((f) => f.clave)).toEqual(['RTM_PRIMERA', 'RTM_SEGUNDA', 'SOAT', 'PREV', 'PERI', 'LAVADO', 'TOTAL'])
    const detalle = c.filas.filter((f) => f.tipo === 'detalle').reduce((s, f) => s + f.total, 0)
    expect(c.filas.at(-1)).toMatchObject({ etiqueta: 'Total', total: 3 })
    expect(detalle).toBe(3)
  })

  it('no modifica las etiquetas del resumen completo (modal y Excel)', () => {
    const r = calcularResumenContable([turno({})])
    resumenCompacto(r)
    expect(fila(r, 'RTM_PRIMERA').etiqueta).toBe('RTM · Primera vez')
    expect(fila(r, 'TOTAL').etiqueta).toBe('TOTAL GENERAL')
  })
})

describe('más de 100 turnos en el día (caso 2026-12-05)', () => {
  // 144 turnos activos/finalizados (números 1..144) + 5 cancelados. Como en
  // producción, cancelar() deja el número en negativo (-N) y ese número puede
  // reutilizarse por un turno nuevo: -27 convive con el 27 activo.
  type TurnoNumerado = TurnoParaResumen & { id: number; turnoNumero: number }
  const bloques: [number, Partial<TurnoParaResumen>][] = [
    [74, { servicioCodigo: 'RTM', tipoVehiculo: 'Liviano Particular', esSegundaVez: 0 }],
    [9, { servicioCodigo: 'RTM', tipoVehiculo: 'Liviano Taxi', esSegundaVez: 1 }],
    [3, { servicioCodigo: 'PREV', tipoVehiculo: 'Liviano Particular' }],
    [19, { servicioCodigo: 'SOAT', tipoVehiculo: 'Liviano Público' }],
    [29, { servicioCodigo: 'RTM', tipoVehiculo: 'Motocicleta', esSegundaVez: 0 }],
    [1, { servicioCodigo: 'RTM', tipoVehiculo: 'Motocicleta', esSegundaVez: 1 }],
    [9, { servicioCodigo: 'SOAT', tipoVehiculo: 'Motocicleta' }],
  ]
  const dia: TurnoNumerado[] = []
  for (const [n, over] of bloques) {
    for (let i = 0; i < n; i++) {
      const num = dia.length + 1
      dia.push({ ...turno(over), id: 1000 + num, turnoNumero: num })
    }
  }
  const NUMEROS_CANCELADOS = [3, 27, 50, 99, 120]
  NUMEROS_CANCELADOS.forEach((num, i) =>
    dia.push({
      ...turno({ servicioCodigo: 'RTM', tipoVehiculo: 'Liviano Particular', estado: 'cancelado' }),
      id: 2000 + i,
      turnoNumero: -num,
    })
  )

  // Como index(): ORDER BY fecha DESC, turno_numero DESC (un solo día) y
  // páginas de perPage. Los cancelados (negativos) quedan al final.
  const ordenarComoIndex = (filas: TurnoNumerado[]) =>
    [...filas].sort((a, b) => b.turnoNumero - a.turnoNumero || b.id - a.id)
  const ordenado = ordenarComoIndex(dia)
  const paginador = (filas: TurnoNumerado[], llamadas: number[] = []) =>
    async (page: number, perPage: number) => {
      llamadas.push(page)
      return filas.slice((page - 1) * perPage, page * perPage)
    }

  const esperar144 = (r: ReturnType<typeof calcularResumenContable>) => {
    expect(fila(r, 'RTM_PRIMERA')).toMatchObject({ livianos: 74, motos: 29, total: 103 })
    expect(fila(r, 'RTM_SEGUNDA')).toMatchObject({ livianos: 9, motos: 1, total: 10 })
    expect(fila(r, 'PREV')).toMatchObject({ livianos: 3, motos: 0, total: 3 })
    expect(fila(r, 'SOAT')).toMatchObject({ livianos: 19, motos: 9, total: 28 })
    expect(fila(r, 'TOTAL')).toMatchObject({ livianos: 105, motos: 39, otros: 0, total: 144 })
  }

  it('el orden de index() deja los cancelados (negativos) al final', () => {
    expect(ordenado.slice(-5).map((t) => t.turnoNumero)).toEqual([-3, -27, -50, -99, -120])
    expect(ordenado.slice(-5).every((t) => t.estado === 'cancelado')).toBe(true)
  })

  it('con solo la primera página no se cuenta el día completo (el error)', () => {
    // Página 1 = turnos 144..45, todos activos; faltan 44 activos y los 5 cancelados.
    const r = calcularResumenContable(ordenado.slice(0, 100))
    expect(fila(r, 'TOTAL').total).toBe(100)
  })

  it('recorre las páginas hasta una incompleta y cuenta los 144', async () => {
    const llamadas: number[] = []
    const todos = await traerTodasLasPaginas(paginador(ordenado, llamadas), (t) => t.id, 100)
    expect(llamadas).toEqual([1, 2])
    expect(todos).toHaveLength(149)
    expect(todos.filter((t) => t.estado === 'cancelado')).toHaveLength(5)
    esperar144(calcularResumenContable(todos))
  })

  it('el filtro de servicio de la pantalla se aplica sobre el día completo', async () => {
    const todos = await traerTodasLasPaginas(paginador(ordenado), (t) => t.id, 100)
    const soat = calcularResumenContable(todos.filter((t) => t.servicioCodigo === 'SOAT'))
    expect(fila(soat, 'TOTAL')).toMatchObject({ livianos: 19, motos: 9, total: 28 })
  })

  it('día con 0 turnos: una sola petición y lista vacía', async () => {
    const llamadas: number[] = []
    const todos = await traerTodasLasPaginas(paginador([], llamadas), (t) => t.id, 100)
    expect(llamadas).toEqual([1])
    expect(todos).toEqual([])
  })

  it('exactamente 100 turnos: pide la página 2, llega vacía y corta', async () => {
    const llamadas: number[] = []
    const todos = await traerTodasLasPaginas(
      paginador(ordenado.slice(0, 100), llamadas),
      (t) => t.id,
      100
    )
    expect(llamadas).toEqual([1, 2])
    expect(todos).toHaveLength(100)
  })

  it('exactamente 200 turnos: 3 peticiones y los 200', async () => {
    const doscientos: TurnoNumerado[] = Array.from({ length: 200 }, (_, i) => ({
      ...turno({}),
      id: 5000 + i,
      turnoNumero: 200 - i,
    }))
    const llamadas: number[] = []
    const todos = await traerTodasLasPaginas(paginador(doscientos, llamadas), (t) => t.id, 100)
    expect(llamadas).toEqual([1, 2, 3])
    expect(todos).toHaveLength(200)
  })

  it('turnos que repiten turno_numero se cuentan todos (se descarta por id, no por número)', async () => {
    // "Todas las sedes": cada sede numera 1..60 el mismo día, y además dos
    // cancelados con el mismo -7 (número reutilizado y vuelto a cancelar).
    const sedes: TurnoNumerado[] = []
    for (const sede of [1, 2]) {
      for (let n = 1; n <= 60; n++) {
        sedes.push({ ...turno({}), id: sede * 10000 + n, turnoNumero: n })
      }
    }
    sedes.push({ ...turno({ estado: 'cancelado' }), id: 30001, turnoNumero: -7 })
    sedes.push({ ...turno({ estado: 'cancelado' }), id: 30002, turnoNumero: -7 })
    const llamadas: number[] = []
    const todos = await traerTodasLasPaginas(
      paginador(ordenarComoIndex(sedes), llamadas),
      (t) => t.id,
      100
    )
    expect(llamadas).toEqual([1, 2])
    expect(todos).toHaveLength(122)
    expect(new Set(todos.map((t) => t.id)).size).toBe(122)
    expect(fila(calcularResumenContable(todos), 'TOTAL').total).toBe(120)
  })

  it('descarta repetidos cuando se crea un turno entre una página y otra', async () => {
    const nuevo: TurnoNumerado = { ...turno({}), id: 9999, turnoNumero: 145 }
    const despues = [nuevo, ...ordenado] // la página 2 se corre un lugar
    const todos = await traerTodasLasPaginas(
      async (page, perPage) =>
        (page === 1 ? ordenado : despues).slice((page - 1) * perPage, page * perPage),
      (t) => t.id,
      100
    )
    expect(todos).toHaveLength(149)
    expect(new Set(todos.map((t) => t.id)).size).toBe(149)
  })

  it('si falla la página 2 falla todo: nunca devuelve un día a medias', async () => {
    const llamadas: number[] = []
    await expect(
      traerTodasLasPaginas(
        async (page, perPage) => {
          llamadas.push(page)
          if (page === 2) throw new Error('HTTP 500')
          return ordenado.slice((page - 1) * perPage, page * perPage)
        },
        (t) => t.id,
        100
      )
    ).rejects.toThrow('HTTP 500')
    expect(llamadas).toEqual([1, 2])
  })

  it(`tope de ${MAX_PAGINAS} páginas: avisa con TopeDePaginasError y lo traído`, async () => {
    const llamadas: number[] = []
    let siguienteId = 1
    const error = await traerTodasLasPaginas(
      async (page, perPage) => {
        llamadas.push(page)
        return Array.from({ length: perPage }, () => ({ id: siguienteId++ }))
      },
      (t) => t.id,
      2
    ).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(TopeDePaginasError)
    const tope = error as TopeDePaginasError<{ id: number }>
    expect(tope.paginas).toBe(MAX_PAGINAS)
    expect(tope.parciales).toHaveLength(MAX_PAGINAS * 2)
    expect(llamadas).toHaveLength(MAX_PAGINAS)
  })

  it('si la última página permitida llega incompleta no hay aviso de tope', async () => {
    const filas = Array.from({ length: MAX_PAGINAS * 2 - 1 }, (_, i) => ({ id: i + 1 }))
    const todos = await traerTodasLasPaginas(
      async (page, perPage) => filas.slice((page - 1) * perPage, page * perPage),
      (t) => t.id,
      2
    )
    expect(todos).toHaveLength(MAX_PAGINAS * 2 - 1)
  })
})

describe('carga del día en Turnos del Día (cargaId, errores, fechas)', () => {
  type T = { id: number; fecha: string }
  const de = (fecha: string, n: number, base = 0): T[] =>
    Array.from({ length: n }, (_, i) => ({ id: base + i + 1, fecha }))

  /** Promesa que se resuelve o rechaza a mano, para ordenar las respuestas. */
  const diferida = <V>() => {
    let resolver!: (v: V) => void
    let rechazar!: (e: unknown) => void
    const promesa = new Promise<V>((res, rej) => {
      resolver = res
      rechazar = rej
    })
    return { promesa, resolver, rechazar }
  }

  /**
   * Mismo flujo que loadTurnosHoy() en TurnosDelDia.vue: numera la carga,
   * prepara el estado, trae, y solo aplica el resultado si sigue vigente.
   */
  const crearPantalla = () => {
    const secuencia = crearSecuenciaDeCargas()
    const pantalla = { estado: estadoCargaVacio<T>(), cargando: false, aplicadas: 0 }
    const cargar = async (fecha: string, traer: () => Promise<T[]>) => {
      const esVigente = secuencia.nueva()
      pantalla.estado = estadoAlIniciarCarga(pantalla.estado, fecha)
      pantalla.cargando = true
      let resultado: ResultadoCargaDia<T>
      try {
        let data: T[]
        let tope = false
        try {
          data = await traer()
        } catch (e) {
          if (!(e instanceof TopeDePaginasError)) throw e
          data = e.parciales as T[]
          tope = true
        }
        resultado = { ok: true, turnos: data.filter((t) => t.fecha === fecha), topeAlcanzado: tope }
      } catch (e) {
        if (!esVigente()) return
        resultado = { ok: false, mensaje: e instanceof Error ? e.message : 'Error' }
      }
      if (!esVigente()) return
      pantalla.estado = estadoTrasCarga(pantalla.estado, fecha, resultado)
      pantalla.cargando = false
      pantalla.aplicadas++
    }
    return { pantalla, cargar }
  }

  /** Paginador sobre `filas` que falla en `paginaQueFalla`. */
  const traerConFallo = (filas: T[], paginaQueFalla?: number) => () =>
    traerTodasLasPaginas(
      async (page, perPage) => {
        if (page === paginaQueFalla) throw new Error(`HTTP 500 en página ${page}`)
        return filas.slice((page - 1) * perPage, page * perPage)
      },
      (t) => t.id,
      100
    )

  it('carga normal: turnos de la fecha y sin aviso', async () => {
    const { pantalla, cargar } = crearPantalla()
    await cargar('2026-12-05', traerConFallo(de('2026-12-05', 149)))
    expect(pantalla.estado).toMatchObject({ fechaCargada: '2026-12-05', errorCarga: null, topeAlcanzado: false })
    expect(pantalla.estado.turnos).toHaveLength(149)
    expect(pantalla.cargando).toBe(false)
  })

  it('cambio de fecha durante una carga: la respuesta vieja no pisa a la nueva', async () => {
    const { pantalla, cargar } = crearPantalla()
    const vieja = diferida<T[]>()
    const nueva = diferida<T[]>()
    const cargaVieja = cargar('2026-12-05', () => vieja.promesa)
    const cargaNueva = cargar('2026-12-06', () => nueva.promesa)
    nueva.resolver(de('2026-12-06', 3, 500))
    await cargaNueva
    vieja.resolver(de('2026-12-05', 149))
    await cargaVieja
    expect(pantalla.estado.fechaCargada).toBe('2026-12-06')
    expect(pantalla.estado.turnos).toHaveLength(3)
    expect(pantalla.estado.turnos.every((t) => t.fecha === '2026-12-06')).toBe(true)
    expect(pantalla.cargando).toBe(false)
    expect(pantalla.aplicadas).toBe(1)
  })

  it('Refrescar durante una carga: gana la última aunque la primera llegue después', async () => {
    const { pantalla, cargar } = crearPantalla()
    const primera = diferida<T[]>()
    const segunda = diferida<T[]>()
    const c1 = cargar('2026-12-05', () => primera.promesa)
    const c2 = cargar('2026-12-05', () => segunda.promesa)
    segunda.resolver(de('2026-12-05', 150))
    await c2
    primera.resolver(de('2026-12-05', 149))
    await c1
    expect(pantalla.estado.turnos).toHaveLength(150)
    expect(pantalla.aplicadas).toBe(1)
  })

  it('un error viejo tampoco pisa una carga nueva que salió bien', async () => {
    const { pantalla, cargar } = crearPantalla()
    const vieja = diferida<T[]>()
    const cargaVieja = cargar('2026-12-05', () => vieja.promesa)
    await cargar('2026-12-06', async () => de('2026-12-06', 4))
    vieja.rechazar(new Error('timeout'))
    await cargaVieja
    expect(pantalla.estado).toMatchObject({ fechaCargada: '2026-12-06', errorCarga: null })
    expect(pantalla.estado.turnos).toHaveLength(4)
  })

  it('error en la página 2: conserva lo anterior y marca errorCarga; reintento bien lo quita', async () => {
    const { pantalla, cargar } = crearPantalla()
    const dia = de('2026-12-05', 149)
    await cargar('2026-12-05', traerConFallo(dia))
    const anteriores = pantalla.estado.turnos

    await cargar('2026-12-05', traerConFallo([...dia, ...de('2026-12-05', 10, 1000)], 2))
    expect(pantalla.estado.turnos).toBe(anteriores)
    expect(pantalla.estado.fechaCargada).toBe('2026-12-05')
    expect(pantalla.estado.errorCarga).toBe('HTTP 500 en página 2')
    expect(pantalla.cargando).toBe(false)

    await cargar('2026-12-05', traerConFallo([...dia, ...de('2026-12-05', 10, 1000)]))
    expect(pantalla.estado.errorCarga).toBeNull()
    expect(pantalla.estado.turnos).toHaveLength(159)
  })

  it('error en la primera carga (página 1): sin turnos y con error, no un día vacío', async () => {
    const { pantalla, cargar } = crearPantalla()
    await cargar('2026-12-05', traerConFallo(de('2026-12-05', 149), 1))
    expect(pantalla.estado).toEqual({
      turnos: [],
      fechaCargada: null,
      errorCarga: 'HTTP 500 en página 1',
      topeAlcanzado: false,
    })
  })

  it('error al pasar a otra fecha: no deja turnos de la fecha anterior', async () => {
    const { pantalla, cargar } = crearPantalla()
    await cargar('2026-12-05', traerConFallo(de('2026-12-05', 149)))
    await cargar('2026-12-06', traerConFallo(de('2026-12-06', 120), 2))
    expect(pantalla.estado.turnos).toEqual([])
    expect(pantalla.estado.fechaCargada).toBeNull()
    expect(pantalla.estado.errorCarga).toBe('HTTP 500 en página 2')
  })

  it('al empezar a cargar otra fecha se quitan los turnos de la anterior; misma fecha se conservan', async () => {
    const { pantalla, cargar } = crearPantalla()
    await cargar('2026-12-05', traerConFallo(de('2026-12-05', 5)))
    const pendiente = diferida<T[]>()
    const misma = cargar('2026-12-05', () => pendiente.promesa)
    expect(pantalla.estado.turnos).toHaveLength(5)
    const otra = cargar('2026-12-06', () => pendiente.promesa)
    expect(pantalla.estado.turnos).toEqual([])
    expect(pantalla.estado.fechaCargada).toBeNull()
    pendiente.resolver(de('2026-12-06', 2))
    await Promise.all([misma, otra])
    expect(pantalla.estado.turnos).toHaveLength(2)
  })

  it('tope de páginas: muestra lo traído con topeAlcanzado', async () => {
    const { pantalla, cargar } = crearPantalla()
    await cargar('2026-12-05', async () => {
      throw new TopeDePaginasError(de('2026-12-05', 7), MAX_PAGINAS)
    })
    expect(pantalla.estado).toMatchObject({ fechaCargada: '2026-12-05', errorCarga: null, topeAlcanzado: true })
    expect(pantalla.estado.turnos).toHaveLength(7)
  })
})
