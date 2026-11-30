<!-- src/views/reportes/SuperInformePreview.vue -->
<template>
  <div>
    <v-alert type="info" variant="tonal" density="compact" class="mb-4">
      Previsualización de los datos que traerá el PDF para el rango
      <strong>{{ datos.fechaInicio }}</strong> — <strong>{{ datos.fechaFin }}</strong>. Confirma que es
      lo esperado antes de generar el PDF.
    </v-alert>

    <!-- 1. Meta Mensual -->
    <v-card elevation="6" class="rounded-xl mb-4">
      <v-card-title class="d-flex align-center py-3">
        <v-avatar size="32" class="mr-2" color="blue-darken-3"><v-icon size="18">mdi-target</v-icon></v-avatar>
        <div>
          <div class="text-subtitle-1 font-weight-bold">1. Meta Mensual</div>
          <div class="text-caption text-medium-emphasis">
            Avance de turnos RTM (livianos + motos) contra la meta del mes, con proyección de cierre y
            comparativo contra el mismo rango del año anterior.
          </div>
        </div>
      </v-card-title>
      <v-divider />
      <v-card-text>
        <v-row dense>
          <v-col cols="6" sm="4" md="3">
            <div class="text-caption text-medium-emphasis">Real del rango</div>
            <div class="text-body-1 font-weight-bold">{{ formatNum(datos.metaMensual.real_total.total) }}</div>
          </v-col>
          <v-col cols="6" sm="4" md="3">
            <div class="text-caption text-medium-emphasis">Meta del mes completo</div>
            <div class="text-body-1 font-weight-bold">{{ formatNum(datos.metaMensual.meta_total.total) }}</div>
          </v-col>
          <v-col cols="6" sm="4" md="3">
            <div class="text-caption text-medium-emphasis">% de la meta</div>
            <div class="text-body-1 font-weight-bold" :style="{ color: semaforoColor(datos.metaMensual.semaforo) }">
              {{ formatPct(datos.metaMensual.pct_real_sobre_meta) }} ({{ semaforoLabel(datos.metaMensual.semaforo) }})
            </div>
          </v-col>
          <v-col cols="6" sm="4" md="3">
            <div class="text-caption text-medium-emphasis">Proyección de cierre</div>
            <div class="text-body-1 font-weight-bold">
              {{ datos.metaMensual.proyeccion_total ? formatNum(datos.metaMensual.proyeccion_total.total) : 'No aplica' }}
            </div>
          </v-col>
          <v-col cols="6" sm="4" md="3">
            <div class="text-caption text-medium-emphasis">Livianos (real / meta)</div>
            <div class="text-body-1 font-weight-bold">
              {{ formatNum(datos.metaMensual.real_total.livianos) }} / {{ formatNum(datos.metaMensual.meta_total.livianos) }}
            </div>
          </v-col>
          <v-col cols="6" sm="4" md="3">
            <div class="text-caption text-medium-emphasis">Motos (real / meta)</div>
            <div class="text-body-1 font-weight-bold">
              {{ formatNum(datos.metaMensual.real_total.motos) }} / {{ formatNum(datos.metaMensual.meta_total.motos) }}
            </div>
          </v-col>
          <v-col cols="6" sm="4" md="3">
            <div class="text-caption text-medium-emphasis">Mismo rango, año anterior</div>
            <div class="text-body-1 font-weight-bold">{{ formatNum(datos.metaMensual.real_anio_anterior.total) }}</div>
          </v-col>
          <v-col cols="6" sm="4" md="3">
            <div class="text-caption text-medium-emphasis">Variación interanual</div>
            <div
              class="text-body-1 font-weight-bold"
              :style="{ color: datos.metaMensual.variacion_abs >= 0 ? '#1e7e34' : '#c0392b' }"
            >
              {{ datos.metaMensual.variacion_abs >= 0 ? '+' : '' }}{{ formatNum(datos.metaMensual.variacion_abs) }}
              ({{ formatPct(datos.metaMensual.variacion_pct) }})
            </div>
          </v-col>
        </v-row>
        <v-data-table
          class="mt-4"
          density="compact"
          :headers="headersMetaMensual"
          :items="filasMetaMensual"
          hide-default-footer
        />
      </v-card-text>
    </v-card>

    <!-- 2. Meta Comercial por Asesor -->
    <v-card elevation="6" class="rounded-xl mb-4">
      <v-card-title class="d-flex align-center py-3">
        <v-avatar size="32" class="mr-2" color="blue-darken-3"><v-icon size="18">mdi-account-cash</v-icon></v-avatar>
        <div>
          <div class="text-subtitle-1 font-weight-bold">2. Meta Comercial por Asesor</div>
          <div class="text-caption text-medium-emphasis">
            Comisión ganada por asesor Comercial (sin comparar contra meta) y avance de meta comercial comparado
            contra el Ingreso RTM Generado — lo que el asesor realmente facturó, no su comisión.
          </div>
        </div>
      </v-card-title>
      <v-divider />
      <v-card-text>
        <v-alert v-if="datos.metaComercial.nota" type="warning" variant="tonal" density="compact" class="mb-3">
          {{ datos.metaComercial.nota }}
        </v-alert>
        <v-row dense>
          <v-col cols="6" sm="3">
            <div class="text-caption text-medium-emphasis">Ingreso RTM Generado / Meta</div>
            <div class="text-body-1 font-weight-bold">
              {{ formatPeso(datos.metaComercial.kpis.ingreso_rtm_generado) }} /
              {{ datos.metaComercial.kpis.meta_pesos === null ? 'Sin meta' : formatPeso(datos.metaComercial.kpis.meta_pesos) }}
            </div>
          </v-col>
          <v-col cols="6" sm="3">
            <div class="text-caption text-medium-emphasis">Convenio (Comisión)</div>
            <div class="text-body-1 font-weight-bold">{{ formatPeso(datos.metaComercial.kpis.pesos_convenio) }}</div>
          </v-col>
          <v-col cols="6" sm="3">
            <div class="text-caption text-medium-emphasis">Propio (Comisión)</div>
            <div class="text-body-1 font-weight-bold">{{ formatPeso(datos.metaComercial.kpis.pesos_comercial) }}</div>
          </v-col>
          <v-col cols="6" sm="3">
            <div class="text-caption text-medium-emphasis">Proyección de cierre (Ingreso RTM)</div>
            <div class="text-body-1 font-weight-bold">
              {{ datos.metaComercial.kpis.proyeccion_cierre_ingreso === null ? '—' : formatPeso(datos.metaComercial.kpis.proyeccion_cierre_ingreso) }}
            </div>
          </v-col>
        </v-row>

        <div class="text-caption font-weight-bold mb-1 mt-4">Comisión</div>
        <v-alert
          v-if="!datos.metaComercial.comision_estado_disponible"
          type="info"
          variant="tonal"
          density="compact"
          class="mb-2"
        >
          El desglose Comisión Pagada / Pendiente no está disponible en meses históricos ("N/D" en esos casos).
        </v-alert>
        <v-data-table
          density="compact"
          :headers="headersMetaComercial"
          :items="filasMetaComercial"
          hide-default-footer
        />
        <v-alert v-if="!datos.metaComercial.asesores.length" type="info" variant="tonal" density="compact" class="mt-3">
          Sin asesores con datos en este rango.
        </v-alert>
        <div class="text-caption text-medium-emphasis mt-1">
          Comisión ganada por el asesor — no se compara contra meta (la meta se compara contra Ingreso RTM Generado,
          ver tabla "Avance de Meta Comercial" más abajo).
        </div>

        <div class="text-caption font-weight-bold mb-1 mt-4">Unidades e Ingreso RTM Generado por Asesor</div>
        <v-data-table density="compact" :headers="headersMetaComercialVehiculos" :items="filasMetaComercialVehiculos" hide-default-footer />
        <div class="text-caption text-medium-emphasis mt-1">
          Motos/Vehículos = unidades facturadas atribuidas al asesor (facturacion_tickets), no filas de comisiones.
          Ingreso RTM Generado = unidades × Costo Base, NO comisión. Costo Base: en meses reales, config individual
          del asesor (con fallback al valor Global si no tiene override propio); en meses históricos, la tarifa real
          de ese asesor/mes. En meses históricos sin detalle por tipo de vehículo cargado, ese mes no aporta a este
          desglose (sí sigue sumando en la Comisión de arriba).
        </div>

        <div class="text-caption font-weight-bold mb-1 mt-4">Avance de Meta Comercial (Ingreso RTM)</div>
        <v-data-table density="compact" :headers="headersIngresoRtmAsesor" :items="filasIngresoRtmAsesor" hide-default-footer>
          <template #item.cumplio="{ item }">
            <v-chip
              v-if="item.cumplio !== '—'"
              size="small"
              :color="item.cumplio === 'Sí' ? 'green' : 'red'"
              variant="tonal"
            >
              {{ item.cumplio }}
            </v-chip>
            <span v-else>—</span>
          </template>
        </v-data-table>
        <div class="text-caption text-medium-emphasis mt-1">
          Meta comparada contra el Ingreso RTM Generado (lo que el asesor facturó), NO contra su comisión. "Faltante"
          se limita a 0 cuando ya se cumplió la meta.
        </div>

        <div class="text-caption font-weight-bold mb-1 mt-4">Descuentos dados por asesor (Comercial y Convenio)</div>
        <v-data-table
          v-if="datos.metaComercial.descuentosPorAsesor.length"
          density="compact"
          :headers="headersDescuentosPorAsesor"
          :items="filasDescuentosPorAsesor"
          hide-default-footer
        />
        <v-alert v-else type="info" variant="tonal" density="compact">Sin descuentos en este rango.</v-alert>
      </v-card-text>
    </v-card>

    <!-- 3. Ingresos por Canal -->
    <v-card elevation="6" class="rounded-xl mb-4">
      <v-card-title class="d-flex align-center py-3">
        <v-avatar size="32" class="mr-2" color="blue-darken-3"><v-icon size="18">mdi-chart-line</v-icon></v-avatar>
        <div>
          <div class="text-subtitle-1 font-weight-bold">3. Ingresos por Canal</div>
          <div class="text-caption text-medium-emphasis">
            Vehículos e ingresos por canal de captación, comparado contra el período inmediatamente anterior
            de igual duración ({{ datos.ingresosCanalAnterior.fecha_inicio }} — {{ datos.ingresosCanalAnterior.fecha_fin }}).
          </div>
        </div>
      </v-card-title>
      <v-divider />
      <v-card-text>
        <v-alert type="info" variant="tonal" density="compact" class="mb-4">
          <div class="text-caption font-weight-bold mb-2">Reconciliación contra turnos RTM reales</div>
          <v-row dense class="mb-2">
            <v-col cols="12" sm="4">
              <div class="text-caption text-medium-emphasis">Turnos RTM reales del rango</div>
              <div class="text-body-1 font-weight-bold">{{ formatNum(datos.reconciliacionRtm.turnos_reales_total) }}</div>
            </v-col>
            <v-col cols="12" sm="4">
              <div class="text-caption text-medium-emphasis">Con factura RTM confirmada</div>
              <div class="text-body-1 font-weight-bold">{{ formatNum(datos.reconciliacionRtm.con_factura_confirmada_rtm) }}</div>
            </v-col>
            <v-col cols="12" sm="4">
              <div class="text-caption text-medium-emphasis">Pendientes / incompletos</div>
              <div class="text-body-1 font-weight-bold">{{ formatNum(datos.reconciliacionRtm.pendientes_total) }}</div>
            </v-col>
          </v-row>
          <div v-if="datos.reconciliacionRtm.categorias.length" class="text-caption">
            <div v-for="c in datos.reconciliacionRtm.categorias" :key="c.categoria">
              • {{ c.label }}: {{ formatNum(c.cantidad) }}
            </div>
          </div>
        </v-alert>
        <AvisoCanal :aviso="datos.ingresosCanalAnterior.aviso_canal" />
        <v-data-table density="compact" :headers="headersIngresosCanal" :items="filasIngresosCanal" hide-default-footer>
          <template #item.canal="{ item }">
            <span :class="item.clase">{{ item.canal }} <span v-if="item.nota" class="text-caption">{{ item.nota }}</span></span>
          </template>
          <template #item.variacion="{ item }">
            <span :style="{ color: item.variacionAbs >= 0 ? '#1e7e34' : '#c0392b' }">{{ item.variacion }}</span>
          </template>
        </v-data-table>
        <v-alert v-if="!datos.ingresosCanal.totales.cantidad" type="info" variant="tonal" density="compact" class="mt-3">
          Sin datos en este rango.
        </v-alert>
      </v-card-text>
    </v-card>

    <!-- 4. Servicios (RTM) -->
    <v-card elevation="6" class="rounded-xl mb-4">
      <v-card-title class="d-flex align-center py-3">
        <v-avatar size="32" class="mr-2" color="blue-darken-3"><v-icon size="18">mdi-car-wrench</v-icon></v-avatar>
        <div>
          <div class="text-subtitle-1 font-weight-bold">4. Servicios (RTM)</div>
          <div class="text-caption text-medium-emphasis">
            Turnos por servicio y tipo de vehículo: valor Estimado (tarifa configurada), Costo Base (referencia)
            vs. valor Real cobrado (post-descuento, directo de la factura).
          </div>
        </div>
      </v-card-title>
      <v-divider />
      <v-card-text>
        <v-alert type="info" variant="tonal" density="compact" class="mb-3 text-caption">
          De los {{ formatNum(datos.reconciliacionRtm.turnos_reales_total) }} turnos RTM reales del rango,
          {{ formatNum(datos.reconciliacionRtm.pendientes_total) }} están pendientes de facturar o con ticket
          incompleto — ver detalle en sección 3 (Ingresos por Canal). La columna "Turnos" de esta tabla ya incluye
          el total real (no está filtrada por factura); son las columnas "Real Bruto"/"Real Neto" las que solo
          reflejan los turnos con ticket confirmado.
        </v-alert>
        <v-data-table density="compact" :headers="headersServicios" :items="filasServicios" hide-default-footer />
        <v-alert v-if="!datos.servicios.detalle.length" type="info" variant="tonal" density="compact" class="mt-3">
          Sin datos en este rango.
        </v-alert>
        <div v-else class="text-caption text-medium-emphasis mt-1">
          Costo Base = turnos × valor Global de Costo Base RTM configurado en Comisiones — referencia general,
          NO ajustada por overrides individuales de asesor. Solo aplica a filas de RTM.
        </div>
      </v-card-text>
    </v-card>

    <!-- 5. Retención de Clientes -->
    <v-card elevation="6" class="rounded-xl mb-4">
      <v-card-title class="d-flex align-center py-3">
        <v-avatar size="32" class="mr-2" color="blue-darken-3"><v-icon size="18">mdi-account-reactivate</v-icon></v-avatar>
        <div>
          <div class="text-subtitle-1 font-weight-bold">5. Retención de Clientes</div>
          <div class="text-caption text-medium-emphasis">
            Clientes Nuevos, Recurrentes y Recuperados en el rango, por canal y por mes.
          </div>
        </div>
      </v-card-title>
      <v-divider />
      <v-card-text>
        <v-alert type="info" variant="tonal" density="compact" class="mb-3 text-caption">
          De los {{ formatNum(datos.reconciliacionRtm.turnos_reales_total) }} turnos RTM reales del rango,
          {{ formatNum(datos.reconciliacionRtm.pendientes_total) }} están pendientes de facturar o con ticket
          incompleto — ver detalle en sección 3 (Ingresos por Canal).
        </v-alert>
        <v-row dense class="mb-3">
          <v-col cols="4">
            <div class="text-caption text-medium-emphasis">Nuevos</div>
            <div class="text-body-1 font-weight-bold">
              {{ formatNum(datos.retencion.resumen.nuevos.cantidad) }} ({{ formatPct(datos.retencion.resumen.nuevos.porcentaje) }})
            </div>
          </v-col>
          <v-col cols="4">
            <div class="text-caption text-medium-emphasis">Recurrentes</div>
            <div class="text-body-1 font-weight-bold">
              {{ formatNum(datos.retencion.resumen.recurrentes.cantidad) }} ({{ formatPct(datos.retencion.resumen.recurrentes.porcentaje) }})
            </div>
          </v-col>
          <v-col cols="4">
            <div class="text-caption text-medium-emphasis">Recuperaciones</div>
            <div class="text-body-1 font-weight-bold">
              {{ formatNum(datos.retencion.resumen.recuperaciones.cantidad) }} ({{ formatPct(datos.retencion.resumen.recuperaciones.porcentaje) }})
            </div>
          </v-col>
        </v-row>
        <div class="text-caption font-weight-bold mb-1">Por Canal</div>
        <AvisoCanal :aviso="datos.retencion.aviso_canal" />
        <v-data-table density="compact" :headers="headersRetencionCanal" :items="datos.retencion.por_canal" hide-default-footer class="mb-4">
          <template #item.canal="{ item }">
            <span :class="claseFilaCanal(item)">{{ nombreCanalReporte(item) }} <span v-if="item.es_informativa" class="text-caption">{{ notaFilaCanal(item) }}</span></span>
          </template>
          <template #item.total_bruto="{ item }">{{ formatPeso(item.total_bruto) }}</template>
          <template #item.porcentaje="{ item }">{{ item.es_informativa ? '—' : formatPct(item.porcentaje) }}</template>
        </v-data-table>
      </v-card-text>
    </v-card>

    <!-- 6. Descuentos -->
    <v-card elevation="6" class="rounded-xl mb-4">
      <v-card-title class="d-flex align-center py-3">
        <v-avatar size="32" class="mr-2" color="blue-darken-3"><v-icon size="18">mdi-tag-multiple</v-icon></v-avatar>
        <div>
          <div class="text-subtitle-1 font-weight-bold">6. Descuentos</div>
          <div class="text-caption text-medium-emphasis">
            Descuentos aplicados a facturación RTM confirmada, por tipo, canal y quién autorizó.
          </div>
        </div>
      </v-card-title>
      <v-divider />
      <v-card-text>
        <div class="text-caption font-weight-bold mb-1">Por Tipo</div>
        <v-data-table density="compact" :headers="headersDescuentosTipo" :items="datos.descuentosTipo.por_tipo" hide-default-footer class="mb-2">
          <template #item.total_descuentos="{ item }">{{ formatPeso(item.total_descuentos) }}</template>
          <template #item.promedio="{ item }">{{ formatPeso(item.promedio) }}</template>
        </v-data-table>
        <div v-for="t in tiposConDescripcion" :key="t.codigo" class="text-caption text-medium-emphasis mb-3">
          <strong>{{ t.nombre }}:</strong> {{ t.descripcion }}
        </div>

        <div class="text-caption font-weight-bold mb-1 mt-2">Por Canal</div>
        <AvisoCanal :aviso="datos.descuentosCanal.aviso_canal" />
        <v-data-table density="compact" :headers="headersDescuentosCanal" :items="datos.descuentosCanal.por_canal" hide-default-footer class="mb-4">
          <template #item.canal="{ item }">
            <span :class="claseFilaCanal(item)">{{ nombreCanalReporte(item) }} <span v-if="item.es_informativa" class="text-caption">{{ notaFilaCanal(item) }}</span></span>
          </template>
          <template #item.total_descuentos="{ item }">{{ formatPeso(item.total_descuentos) }}</template>
          <template #item.porcentaje="{ item }">{{ item.es_informativa ? '—' : formatPct(item.porcentaje) }}</template>
        </v-data-table>

        <div class="text-caption font-weight-bold mb-1">Por Autorizador (Top 15 por monto)</div>
        <v-data-table density="compact" :headers="headersDescuentosAutorizador" :items="filasAutorizadorTop" hide-default-footer />
      </v-card-text>
    </v-card>

    <!-- 7. Producción por Líder -->
    <v-card elevation="6" class="rounded-xl mb-4">
      <v-card-title class="d-flex align-center py-3">
        <v-avatar size="32" class="mr-2" color="blue-darken-3"><v-icon size="18">mdi-account-group</v-icon></v-avatar>
        <div>
          <div class="text-subtitle-1 font-weight-bold">7. Producción por Líder</div>
          <div class="text-caption text-medium-emphasis">
            Producción agregada por sede y líder comercial.
          </div>
        </div>
      </v-card-title>
      <v-divider />
      <v-card-text>
        <v-data-table density="compact" :headers="headersProduccionLider" :items="datos.produccionLider.por_sede" hide-default-footer>
          <template #item.total_bruto="{ item }">{{ formatPeso(item.total_bruto) }}</template>
          <template #item.total_neto="{ item }">{{ formatPeso(item.total_neto) }}</template>
        </v-data-table>
      </v-card-text>
    </v-card>

    <!-- 8. Resumen contable RTM y servicios -->
    <v-card elevation="6" class="rounded-xl mb-4">
      <v-card-title class="d-flex align-center py-3">
        <v-avatar size="32" class="mr-2" color="blue-darken-3"><v-icon size="18">mdi-calculator-variant</v-icon></v-avatar>
        <div>
          <div class="text-subtitle-1 font-weight-bold">8. Resumen contable RTM y servicios</div>
          <div class="text-caption text-medium-emphasis">
            Turnos del rango por servicio y tipo de vehículo (mismo criterio que Estadísticas de Turnos del Día):
            sin cancelados, inactivos ni placas TST; RTM separado en primera y segunda vez.
          </div>
        </div>
      </v-card-title>
      <v-divider />
      <v-card-text>
        <v-data-table
          density="compact"
          :headers="headersResumenContable"
          :items="filasResumenContable"
          :row-props="rowPropsResumenContable"
          hide-default-footer
        >
          <template #item.motos="{ item }">{{ formatNum(item.motos) }}</template>
          <template #item.livianos="{ item }">{{ formatNum(item.livianos) }}</template>
          <template #item.otros="{ item }">{{ formatNum(item.otros) }}</template>
          <template #item.total="{ item }">{{ formatNum(item.total) }}</template>
        </v-data-table>
        <v-row dense class="mt-3">
          <v-col cols="12" sm="6">
            <div class="text-caption text-medium-emphasis">% rechazo RTM primera vez</div>
            <div class="text-body-1 font-weight-bold">{{ textoRechazoApi(datos.resumenContable.rechazo.primera_vez) }}</div>
            <div class="text-caption text-medium-emphasis">
              {{ formatNum(datos.resumenContable.rechazo.primera_vez.sin_resultado) }} sin resultado
            </div>
          </v-col>
          <v-col cols="12" sm="6">
            <div class="text-caption text-medium-emphasis">% rechazo RTM segunda vez</div>
            <div class="text-body-1 font-weight-bold">{{ textoRechazoApi(datos.resumenContable.rechazo.segunda_vez) }}</div>
            <div class="text-caption text-medium-emphasis">
              {{ formatNum(datos.resumenContable.rechazo.segunda_vez.sin_resultado) }} sin resultado
            </div>
          </v-col>
        </v-row>
        <div class="text-caption text-medium-emphasis mt-2">
          {{ formatNum(datos.resumenContable.sin_finalizar) }} turnos aún sin finalizar (estado activo) están
          incluidos en esta tabla.
        </div>
        <div class="text-caption text-medium-emphasis">
          Esta sección incluye las segundas veces; por eso puede diferir de otras secciones, que las excluyen.
        </div>
      </v-card-text>
    </v-card>

    <!-- 9. Telemercadeo -->
    <v-card elevation="6" class="rounded-xl mb-4">
      <v-card-title class="d-flex align-center py-3">
        <v-avatar size="32" class="mr-2" color="blue-darken-3"><v-icon size="18">mdi-phone-in-talk</v-icon></v-avatar>
        <div>
          <div class="text-subtitle-1 font-weight-bold">9. Telemercadeo</div>
          <div class="text-caption text-medium-emphasis">
            Mismo cálculo que Control de Telemercadeo → Resumen, para el rango y la sede del informe. Sin comisiones:
            los dateos de Telemercadeo no generan comisión.
          </div>
        </div>
      </v-card-title>
      <v-divider />
      <v-card-text>
        <div v-if="avisoTele" class="text-body-2 text-medium-emphasis">{{ avisoTele }}</div>
        <template v-else>
          <div class="text-subtitle-2 font-weight-bold mb-2">Embudo</div>
          <v-row dense>
            <v-col v-for="k in kpisTele" :key="k.label" cols="6" sm="3">
              <div class="text-caption text-medium-emphasis">{{ k.label }}</div>
              <div class="font-weight-bold" :class="k.tipo === 'conteo' ? 'text-h6' : 'text-body-1'">{{ k.valor }}</div>
            </v-col>
          </v-row>

          <div class="text-subtitle-2 font-weight-bold mt-4 mb-1">Por asesor de Telemercadeo</div>
          <v-data-table density="compact" :headers="headersTele('Asesor')" :items="filasAsesoresTele" hide-default-footer :items-per-page="-1" />

          <div class="text-subtitle-2 font-weight-bold mt-4 mb-1">Por origen</div>
          <v-data-table density="compact" :headers="headersTele('Origen')" :items="filasOrigenesTele" hide-default-footer :items-per-page="-1" />

          <div class="text-subtitle-2 font-weight-bold mt-4 mb-1">Por medio</div>
          <v-data-table density="compact" :headers="headersTele('Medio')" :items="filasMediosTele" hide-default-footer :items-per-page="-1" />
        </template>
        <div v-if="estadoTele !== 'NO_DISPONIBLE'" class="text-caption text-medium-emphasis mt-3">
          {{ NOTA_TURNOS_TELE }}
        </div>
      </v-card-text>
    </v-card>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AvisoCanal from '@/components/reportes/AvisoCanal.vue'
import { claseFilaCanal, nombreCanalReporte, notaFilaCanal } from '@/services/reportesAdminService'
import type {
  SuperInformeMetaMensualResponse,
  SuperInformeMetaComercialResponse,
  IngresosCanalResponse,
  ReporteServiciosResponse,
  RetencionResponse,
  DescuentosPorTipoResponse,
  DescuentosPorCanalResponse,
  DescuentosPorAutorizadorResponse,
  ProduccionLiderResponse,
  ReconciliacionRtmResponse,
  ResumenContableResponse,
  SuperInformeTelemercadeoResponse,
} from '@/services/reportesAdminService'
import {
  filasTablaResumenContable,
  textoRechazoApi,
  type FilaTablaResumenContable,
} from './superInformeResumenContable'
import { textoMetaPesos, textoMetaVehiculos } from './superInformeMetaComercial'
import {
  NOTA_TURNOS_TELE,
  avisoSeccionTele,
  estadoSeccionTele,
  filasAsesorTele,
  filasMedioTele,
  filasOrigenTele,
  kpisEmbudoTele,
} from './superInformeTelemercadeo'

export interface SuperInformePreviewDatos {
  fechaInicio: string
  fechaFin: string
  metaMensual: SuperInformeMetaMensualResponse
  metaComercial: SuperInformeMetaComercialResponse
  ingresosCanal: IngresosCanalResponse
  ingresosCanalAnterior: IngresosCanalResponse
  servicios: ReporteServiciosResponse
  retencion: RetencionResponse
  descuentosTipo: DescuentosPorTipoResponse
  descuentosCanal: DescuentosPorCanalResponse
  descuentosAutorizador: DescuentosPorAutorizadorResponse
  produccionLider: ProduccionLiderResponse
  reconciliacionRtm: ReconciliacionRtmResponse
  resumenContable: ResumenContableResponse
  telemercadeo: SuperInformeTelemercadeoResponse
}

const props = defineProps<{ datos: SuperInformePreviewDatos }>()

/* ===== Formato ===== */
function formatPeso(v: number | null | undefined): string {
  return `$ ${new Intl.NumberFormat('es-CO').format(Math.round(v ?? 0))}`
}
function formatNum(v: number | null | undefined): string {
  return v === null || v === undefined ? '—' : new Intl.NumberFormat('es-CO').format(v)
}
function formatPct(v: number | null | undefined): string {
  return v === null || v === undefined ? '—' : `${v}%`
}

const SEMAFORO_COLOR: Record<string, string> = {
  VERDE: '#1e7e34',
  AMARILLO: '#b8860b',
  ROJO: '#c0392b',
  SIN_META: '#666666',
}
const SEMAFORO_LABEL: Record<string, string> = {
  VERDE: 'Verde',
  AMARILLO: 'Amarillo',
  ROJO: 'Rojo',
  SIN_META: 'Sin meta',
}
function semaforoColor(s: string) {
  return SEMAFORO_COLOR[s] ?? '#666666'
}
function semaforoLabel(s: string) {
  return SEMAFORO_LABEL[s] ?? s
}



const MESES_LABEL = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]

/* ===== 1. Meta Mensual ===== */
const headersMetaMensual = [
  { title: 'Mes', key: 'mes' },
  { title: 'Meta', key: 'meta' },
  { title: 'Real', key: 'real' },
  { title: '% Avance', key: 'pct' },
]
const filasMetaMensual = computed(() =>
  props.datos.metaMensual.detalle_por_mes.map((m) => ({
    mes: `${MESES_LABEL[m.mes - 1]} ${m.anio}${m.es_mes_actual ? ' (actual)' : ''}`,
    meta: formatNum(m.meta.total),
    real: formatNum(m.real.total),
    pct: m.meta.total > 0 ? formatPct(Math.round((m.real.total / m.meta.total) * 1000) / 10) : '—',
  }))
)

/* ===== 2. Meta Comercial por Asesor ===== */
/* Tabla A — Comisión (informativa, sin comparación de meta) */
const headersMetaComercial = [
  { title: 'Asesor', key: 'asesor' },
  { title: 'Total (Comisión)', key: 'total' },
  { title: 'Com. Pagada', key: 'comisionPagada' },
  { title: 'Com. Pendiente', key: 'comisionPendiente' },
]
const filasMetaComercial = computed(() =>
  props.datos.metaComercial.asesores.map((a) => ({
    asesor: a.asesor_nombre,
    total: formatPeso(a.pesos_total),
    comisionPagada: props.datos.metaComercial.comision_estado_disponible ? formatPeso(a.comision_pagada) : 'N/D',
    comisionPendiente: props.datos.metaComercial.comision_estado_disponible ? formatPeso(a.comision_pendiente) : 'N/D',
  }))
)

/* Tabla B — Unidades e Ingreso RTM Generado por Asesor */
// Meta (Veh) / Faltante (Veh) solo si algún asesor del periodo tiene meta en unidades.
const headersMetaComercialVehiculos = computed(() =>
  [
    { title: 'Asesor', key: 'asesor' },
    { title: 'Meta (Veh)', key: 'metaVeh', soloConMetaVeh: true },
    { title: 'Motos', key: 'motos' },
    { title: 'Vehículos', key: 'vehiculos' },
    { title: 'Faltante (Veh)', key: 'faltanteVeh', soloConMetaVeh: true },
    { title: 'Costo Base Moto', key: 'costoBaseMoto' },
    { title: 'Costo Base Vehículo', key: 'costoBaseVehiculo' },
    { title: 'Ingreso RTM Generado', key: 'ingreso' },
  ]
    .filter((h) => !h.soloConMetaVeh || props.datos.metaComercial.hay_meta_vehiculos)
    .map(({ title, key }) => ({ title, key }))
)
const filasMetaComercialVehiculos = computed(() =>
  props.datos.metaComercial.asesores.map((a) => ({
    asesor: a.asesor_nombre,
    metaVeh: textoMetaVehiculos(a, formatNum),
    motos: formatNum(a.logrado_motos),
    vehiculos: formatNum(a.logrado_vehiculos),
    faltanteVeh: a.faltante_vehiculos === null ? '—' : formatNum(a.faltante_vehiculos),
    costoBaseMoto: a.costo_base_moto === null ? '—' : formatPeso(a.costo_base_moto),
    costoBaseVehiculo: a.costo_base_vehiculo === null ? '—' : formatPeso(a.costo_base_vehiculo),
    ingreso: formatPeso(a.ingreso_rtm_generado),
  }))
)

/* Tabla C — Avance de Meta Comercial, comparado contra Ingreso RTM Generado */
const headersIngresoRtmAsesor = [
  { title: 'Asesor', key: 'asesor' },
  { title: 'Ingreso RTM Generado', key: 'ingreso' },
  { title: 'Meta ($)', key: 'meta' },
  { title: '% Avance', key: 'pctAvance' },
  { title: 'Cumplió', key: 'cumplio' },
  { title: 'Faltante', key: 'faltante' },
  { title: 'Proy. Cierre', key: 'proyeccion' },
]
const filasIngresoRtmAsesor = computed(() =>
  props.datos.metaComercial.asesores.map((a) => ({
    asesor: a.asesor_nombre,
    ingreso: formatPeso(a.ingreso_rtm_generado),
    meta: textoMetaPesos(a, formatPeso),
    pctAvance: a.pct_avance === null ? '—' : formatPct(a.pct_avance),
    cumplio: a.cumplio === null ? '—' : a.cumplio ? 'Sí' : 'No',
    faltante: a.faltante === null ? '—' : formatPeso(a.faltante),
    proyeccion: formatPeso(a.proyeccion_cierre_ingreso),
  }))
)

const headersDescuentosPorAsesor = [
  { title: 'Asesor', key: 'asesor' },
  { title: 'Tipo', key: 'tipo' },
  { title: 'Cantidad', key: 'cantidad' },
  { title: 'Total', key: 'total' },
]
const filasDescuentosPorAsesor = computed(() =>
  props.datos.metaComercial.descuentosPorAsesor.map((d) => ({
    asesor: d.asesor_nombre,
    tipo: d.nombre,
    cantidad: formatNum(d.cantidad),
    total: formatPeso(d.total_descuentos),
  }))
)

/* ===== 3. Ingresos por Canal ===== */
const headersIngresosCanal = [
  { title: 'Canal', key: 'canal' },
  { title: 'Vehículos', key: 'vehiculos' },
  { title: 'Total Bruto', key: 'totalBruto' },
  { title: 'Total Neto', key: 'totalNeto' },
  { title: 'Prom. Ticket', key: 'promedio' },
  { title: 'Var. vs. Anterior', key: 'variacion' },
  { title: '% del Total', key: 'pctTotal' },
]
const filasIngresosCanal = computed(() => {
  const anteriorMap = new Map(props.datos.ingresosCanalAnterior.por_canal.map((c) => [c.canal, c]))
  const totalBrutoGeneral = props.datos.ingresosCanal.totales.total_bruto
  const filas = props.datos.ingresosCanal.por_canal.map((c) => {
    const anterior = anteriorMap.get(c.canal)
    const base = anterior?.total_bruto ?? 0
    const variacionAbs = c.total_bruto - base
    const variacionPct = base > 0 ? Math.round((variacionAbs / base) * 1000) / 10 : null
    const pctTotal = totalBrutoGeneral > 0 ? Math.round((c.total_bruto / totalBrutoGeneral) * 10000) / 100 : 0
    return {
      canal: nombreCanalReporte(c),
      clase: claseFilaCanal(c),
      nota: notaFilaCanal(c),
      vehiculos: formatNum(c.cantidad),
      totalBruto: formatPeso(c.total_bruto),
      totalNeto: formatPeso(c.total_neto),
      promedio: formatPeso(c.promedio_ticket),
      variacion: `${variacionAbs >= 0 ? '+' : ''}${formatPct(variacionPct)}`,
      variacionAbs,
      pctTotal: c.es_informativa ? '—' : formatPct(pctTotal),
    }
  })
  const baseTotal = props.datos.ingresosCanalAnterior.totales.total_bruto
  const variacionAbsTotal = props.datos.ingresosCanal.totales.total_bruto - baseTotal
  const variacionPctTotal = baseTotal > 0 ? Math.round((variacionAbsTotal / baseTotal) * 1000) / 10 : null
  filas.push({
    canal: 'Totales',
    clase: 'font-weight-bold',
    nota: '',
    vehiculos: formatNum(props.datos.ingresosCanal.totales.cantidad),
    totalBruto: formatPeso(props.datos.ingresosCanal.totales.total_bruto),
    totalNeto: formatPeso(props.datos.ingresosCanal.totales.total_neto),
    promedio: formatPeso(props.datos.ingresosCanal.totales.promedio_ticket),
    variacion: `${variacionAbsTotal >= 0 ? '+' : ''}${formatPct(variacionPctTotal)}`,
    variacionAbs: variacionAbsTotal,
    pctTotal: formatPct(100),
  })
  return filas
})

/* ===== 4. Servicios (RTM) ===== */
const headersServicios = [
  { title: 'Servicio', key: 'servicio' },
  { title: 'Tipo', key: 'tipo' },
  { title: 'Turnos', key: 'turnos' },
  { title: 'Est. Bruto', key: 'estBruto' },
  { title: 'Est. Neto', key: 'estNeto' },
  { title: 'Costo Base', key: 'costoBase' },
  { title: 'Real Bruto', key: 'realBruto' },
  { title: 'Real Neto', key: 'realNeto' },
]
const filasServicios = computed(() =>
  props.datos.servicios.detalle.map((d) => ({
    servicio: `${d.codigo_servicio} - ${d.nombre_servicio}`,
    tipo: d.tipo_vehiculo === 'MOTO' ? 'Moto' : 'Vehículo',
    turnos: formatNum(d.turnos),
    estBruto: formatPeso(d.total_generado),
    estNeto: formatPeso(d.total_neto),
    costoBase: formatPeso(d.costo_base),
    realBruto: formatPeso(d.valor_real_bruto),
    realNeto: formatPeso(d.valor_real_neto),
  }))
)

/* ===== 5. Retención de Clientes ===== */
const headersRetencionCanal = [
  { title: 'Canal', key: 'canal' },
  { title: 'Nuevos', key: 'nuevos' },
  { title: 'Recurrentes', key: 'recurrentes' },
  { title: 'Recuperaciones', key: 'recuperaciones' },
  { title: 'Total', key: 'total' },
  { title: 'Total Bruto', key: 'total_bruto' },
  { title: '% del Total', key: 'porcentaje' },
]
/* ===== 6. Descuentos ===== */
const headersDescuentosTipo = [
  { title: 'Código', key: 'codigo' },
  { title: 'Tipo', key: 'nombre' },
  { title: 'Cantidad', key: 'cantidad' },
  { title: 'Total', key: 'total_descuentos' },
  { title: 'Promedio', key: 'promedio' },
]
const headersDescuentosCanal = [
  { title: 'Canal', key: 'canal' },
  { title: 'Cantidad', key: 'cantidad' },
  { title: 'Total', key: 'total_descuentos' },
  { title: 'Tipos usados', key: 'tipos_usados' },
  { title: '% del Total', key: 'porcentaje' },
]
const headersDescuentosAutorizador = [
  { title: 'Autorizador', key: 'nombre' },
  { title: 'Cantidad', key: 'cantidad' },
  { title: 'Total', key: 'total' },
]
const tiposConDescripcion = computed(() => props.datos.descuentosTipo.por_tipo.filter((t) => t.descripcion))
const filasAutorizadorTop = computed(() => {
  const ordenados = [...props.datos.descuentosAutorizador.por_autorizador].sort(
    (a, b) => b.total_descuentos - a.total_descuentos
  )
  const top = ordenados.slice(0, 15)
  const resto = ordenados.slice(15)
  const filas = top.map((a) => ({ nombre: a.nombre, cantidad: formatNum(a.cantidad), total: formatPeso(a.total_descuentos) }))
  if (resto.length > 0) {
    filas.push({
      nombre: `Otros (${resto.length} autorizadores)`,
      cantidad: formatNum(resto.reduce((acc, a) => acc + a.cantidad, 0)),
      total: formatPeso(resto.reduce((acc, a) => acc + a.total_descuentos, 0)),
    })
  }
  return filas
})

/* ===== 7. Producción por Líder ===== */
const headersProduccionLider = [
  { title: 'Sede', key: 'sede_nombre' },
  { title: 'Líder', key: 'lider_nombre' },
  { title: 'RTM', key: 'turnos_rtm' },
  { title: 'SOAT', key: 'turnos_soat' },
  { title: 'PREV', key: 'turnos_prev' },
  { title: 'PERI', key: 'turnos_peri' },
  { title: 'Vehículos', key: 'vehiculos' },
  { title: 'Total Bruto', key: 'total_bruto' },
  { title: 'Total Neto', key: 'total_neto' },
]

/* ===== 8. Resumen contable RTM y servicios ===== */
const headersResumenContable = [
  { title: 'Servicio', key: 'servicio' },
  { title: 'Motos', key: 'motos', align: 'end' as const },
  { title: 'Livianos', key: 'livianos', align: 'end' as const },
  { title: 'Otros', key: 'otros', align: 'end' as const },
  { title: 'Total', key: 'total', align: 'end' as const },
]
const filasResumenContable = computed(() => filasTablaResumenContable(props.datos.resumenContable))
function rowPropsResumenContable({ item }: { item: FilaTablaResumenContable }) {
  return item.resaltada ? { class: 'font-weight-bold' } : {}
}

/* ===== 9. Telemercadeo ===== */
const estadoTele = computed(() => estadoSeccionTele(props.datos.telemercadeo))
const avisoTele = computed(() => avisoSeccionTele(props.datos.telemercadeo))
const kpisTele = computed(() =>
  props.datos.telemercadeo.totales ? kpisEmbudoTele(props.datos.telemercadeo.totales) : []
)
const filasAsesoresTele = computed(() => filasAsesorTele(props.datos.telemercadeo))
const filasOrigenesTele = computed(() => filasOrigenTele(props.datos.telemercadeo))
const filasMediosTele = computed(() => filasMedioTele(props.datos.telemercadeo))
function headersTele(primera: string) {
  return [
    { title: primera, key: 'nombre' },
    { title: 'Gestiones', key: 'gestiones', align: 'end' as const },
    { title: 'Dateos', key: 'dateos', align: 'end' as const },
    { title: 'Exitosos', key: 'exitosos', align: 'end' as const },
    { title: 'Turnos', key: 'turnos', align: 'end' as const },
  ]
}
</script>
