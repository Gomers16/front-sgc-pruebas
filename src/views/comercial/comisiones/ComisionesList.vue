<template>
  <v-container class="py-6">
    <v-card elevation="8" class="rounded-xl">

      <!-- ── CABECERA ─────────────────────────────────────────── -->
      <v-card-title class="py-4 px-4 px-sm-6 d-flex align-center justify-space-between flex-wrap gap-2">
        <div class="text-h5 font-weight-bold d-flex align-center gap-2">
          💸 Comisiones
        </div>
        <div class="d-flex gap-2 flex-wrap">
          <v-btn
            color="success"
            size="small"
            prepend-icon="mdi-plus"
            @click="abrirCrear"
          >
            Nueva comisión
          </v-btn>
          <v-btn
            variant="outlined"
            size="small"
            prepend-icon="mdi-filter-variant"
            @click="showFilters = !showFilters"
          >
            Filtros
            <v-badge v-if="activeFiltersCount > 0" :content="activeFiltersCount" color="primary" inline />
          </v-btn>
          <v-btn variant="text" size="small" :disabled="loading || metaLoading" @click="resetFilters">
            Limpiar
          </v-btn>
          <v-btn color="primary" size="small" :loading="loading || metaLoading" @click="reload" prepend-icon="mdi-refresh">
            <span class="d-none d-sm-inline">Actualizar</span>
          </v-btn>
          <v-btn
            color="deep-purple"
            size="small"
            variant="flat"
            prepend-icon="mdi-cash-check"
            @click="abrirLiquidacion"
          >
            Liquidar
          </v-btn>
        </div>
      </v-card-title>

      <!-- ── MODAL LIQUIDACIÓN RTM ─────────────────────────────── -->
      <v-dialog v-model="liquidacion.open" max-width="1100" scrollable>
        <v-card>
          <v-card-title class="d-flex align-center justify-space-between">
            <span class="d-flex align-center gap-1">
              Liquidación RTM — {{ liquidacion.desde }} a {{ liquidacion.hasta }}
              <v-tooltip
                text="Comisiones RTM del período: apruébalas/págalas por sección, exporta las placas seleccionadas a Excel (checkbox 'Exportar', independiente de 'Pagar'), o expande cualquier fila (flecha) para ver el detalle placa por placa."
                location="bottom"
                max-width="320"
              >
                <template #activator="{ props }">
                  <v-icon v-bind="props" size="16" color="medium-emphasis">mdi-help-circle-outline</v-icon>
                </template>
              </v-tooltip>
            </span>
            <div class="d-flex align-center gap-1">
              <v-btn
                v-if="liquidacion.data"
                size="small"
                variant="tonal"
                color="deep-purple"
                prepend-icon="mdi-car-multiple"
                :loading="liquidacionExportLoading"
                :disabled="!totalSeleccionadosExport"
                @click="exportarPlacasSeleccionadas"
              >
                Exportar Placas Seleccionadas{{ totalSeleccionadosExport ? ` (${totalSeleccionadosExport})` : '' }}
              </v-btn>
              <v-btn
                v-if="liquidacion.data"
                size="small"
                variant="tonal"
                color="success"
                prepend-icon="mdi-file-excel"
                :loading="modalExcelLoading"
                @click="descargarExcelModal"
              >
                Descargar Excel
              </v-btn>
              <v-btn icon="mdi-close" variant="text" size="small" @click="liquidacion.open = false" />
            </div>
          </v-card-title>
          <v-divider />
          <div v-if="liquidacion.data" class="d-flex align-center gap-1 px-4 px-sm-6 py-2" style="flex-wrap:wrap">
            <span class="text-caption text-medium-emphasis mr-1">Ir a:</span>
            <v-chip size="small" variant="outlined" @click="scrollToSeccionLiquidacion('liq-seccion-canal')">Por canal</v-chip>
            <v-chip size="small" variant="outlined" @click="scrollToSeccionLiquidacion('liq-seccion-descuentos')">Descuentos</v-chip>
            <v-chip size="small" variant="outlined" @click="scrollToSeccionLiquidacion('liq-seccion-comerciales')">Comerciales</v-chip>
            <v-chip size="small" variant="outlined" @click="scrollToSeccionLiquidacion('liq-seccion-asesoresConvenio')">Asesores Convenio</v-chip>
            <v-chip size="small" variant="outlined" @click="scrollToSeccionLiquidacion('liq-seccion-convenios')">Convenios</v-chip>
          </div>

          <!-- Filtro rápido de fecha DEL MODAL (independiente del de la vista principal) —
               vive en el header fijo (no en v-card-text, que es scrolleable) para que el
               botón activo nunca se pierda de vista al usar "Ir a". -->
          <div v-if="liquidacion.data" class="d-flex align-center gap-1 px-4 px-sm-6 pb-2" style="flex-wrap:wrap">
            <v-btn
              size="small"
              :color="liquidacionFiltroRapido === 'HOY' ? 'primary' : undefined"
              :variant="liquidacionFiltroRapido === 'HOY' ? 'flat' : 'outlined'"
              @click="aplicarFiltroHoyLiquidacion()"
            >
              Hoy
            </v-btn>

            <v-btn
              size="small"
              :color="liquidacionFiltroRapido === 'DIA_ANTERIOR' ? 'primary' : undefined"
              :variant="liquidacionFiltroRapido === 'DIA_ANTERIOR' ? 'flat' : 'outlined'"
              @click="aplicarFiltroDiaAnteriorLiquidacion()"
            >
              Día Ant.
            </v-btn>

            <v-menu v-model="liquidacionMenuSemanal" :close-on-content-click="true">
              <template #activator="{ props: menuProps }">
                <v-btn
                  v-bind="menuProps"
                  size="small"
                  append-icon="mdi-menu-down"
                  :color="liquidacionFiltroRapido === 'SEMANAL' ? 'primary' : undefined"
                  :variant="liquidacionFiltroRapido === 'SEMANAL' ? 'flat' : 'outlined'"
                  @click="onClickBotonConMenuLiquidacion('SEMANAL')"
                >
                  Semanal
                </v-btn>
              </template>
              <v-list density="compact" min-width="200">
                <v-list-item
                  v-for="op in liquidacionOpcionesSemanales"
                  :key="op.desde"
                  :active="op.desde === liquidacion.desde && op.hasta === liquidacion.hasta"
                  color="primary"
                  @click="seleccionarRangoRapidoLiquidacion('SEMANAL', op)"
                >
                  <v-list-item-title>{{ op.label }}</v-list-item-title>
                </v-list-item>
              </v-list>
            </v-menu>

            <v-menu v-model="liquidacionMenuQuincenal" :close-on-content-click="true">
              <template #activator="{ props: menuProps }">
                <v-btn
                  v-bind="menuProps"
                  size="small"
                  append-icon="mdi-menu-down"
                  :color="liquidacionFiltroRapido === 'QUINCENAL' ? 'primary' : undefined"
                  :variant="liquidacionFiltroRapido === 'QUINCENAL' ? 'flat' : 'outlined'"
                  @click="onClickBotonConMenuLiquidacion('QUINCENAL')"
                >
                  Quincenal
                </v-btn>
              </template>
              <v-list density="compact" min-width="200">
                <v-list-item
                  v-for="op in liquidacionOpcionesQuincenales"
                  :key="op.desde"
                  :active="op.desde === liquidacion.desde && op.hasta === liquidacion.hasta"
                  color="primary"
                  @click="seleccionarRangoRapidoLiquidacion('QUINCENAL', op)"
                >
                  <v-list-item-title>{{ op.label }}</v-list-item-title>
                </v-list-item>
              </v-list>
            </v-menu>

            <v-menu v-model="menuMensualLiquidacion" :close-on-content-click="true">
              <template #activator="{ props: menuProps }">
                <v-btn
                  v-bind="menuProps"
                  size="small"
                  append-icon="mdi-menu-down"
                  :color="liquidacionFiltroRapido === 'MENSUAL' ? 'primary' : undefined"
                  :variant="liquidacionFiltroRapido === 'MENSUAL' ? 'flat' : 'outlined'"
                  @click="onClickBotonMensualLiquidacion()"
                >
                  Mensual
                </v-btn>
              </template>
              <v-list density="compact" min-width="180" max-height="320" style="overflow-y:auto">
                <v-list-item
                  v-for="op in liquidacionOpcionesMensuales"
                  :key="op.desde"
                  :active="op.desde === liquidacion.desde && op.hasta === liquidacion.hasta"
                  color="primary"
                  @click="seleccionarRangoRapidoLiquidacion('MENSUAL', op)"
                >
                  <v-list-item-title>{{ op.label }}</v-list-item-title>
                </v-list-item>
              </v-list>
            </v-menu>

            <v-btn
              size="small"
              :color="liquidacionFiltroRapido === 'PERSONALIZADO' ? 'primary' : undefined"
              :variant="liquidacionFiltroRapido === 'PERSONALIZADO' ? 'flat' : 'outlined'"
              @click="abrirPersonalizadoLiquidacion()"
            >
              Personalizado
            </v-btn>

            <v-text-field
              v-model="liquidacionBusqueda"
              prepend-inner-icon="mdi-magnify"
              label="Buscar placa o nombre"
              density="compact"
              variant="outlined"
              hide-details
              clearable
              style="max-width:220px"
              class="ml-auto"
            >
              <template v-if="liquidacionBusquedaLoading" #append-inner>
                <v-progress-circular indeterminate size="16" width="2" color="primary" />
              </template>
            </v-text-field>

            <v-select
              v-model="liquidacionFiltroEstado"
              :items="OPCIONES_ESTADO_LIQUIDACION"
              item-title="title"
              item-value="value"
              label="Estado"
              density="compact"
              variant="outlined"
              hide-details
              style="max-width:150px"
            />
          </div>

          <div v-if="liquidacionFiltroRapido === 'PERSONALIZADO'" class="d-flex align-end gap-2 px-4 px-sm-6 pb-2" style="flex-wrap:wrap">
            <v-text-field
              v-model="liquidacionPersonalizadoDesde"
              label="Desde"
              type="date"
              density="compact"
              variant="outlined"
              hide-details
              style="max-width:170px"
            />
            <v-text-field
              v-model="liquidacionPersonalizadoHasta"
              label="Hasta"
              type="date"
              density="compact"
              variant="outlined"
              hide-details
              style="max-width:170px"
            />
            <v-btn
              size="small"
              color="primary"
              variant="flat"
              :disabled="!liquidacionPersonalizadoDesde || !liquidacionPersonalizadoHasta"
              @click="aplicarPersonalizadoLiquidacion()"
            >
              Aplicar
            </v-btn>
          </div>

          <div
            v-if="liquidacionBusquedaNormalizada && liquidacionBusquedaSinResultados"
            class="px-4 px-sm-6 pb-2"
          >
            <v-alert type="info" variant="tonal" density="compact" class="text-caption">
              No se encontró ninguna coincidencia para "{{ liquidacionBusqueda }}" en este período.
            </v-alert>
          </div>
          <v-divider />
          <v-card-text style="max-height: 75vh">
            <div v-if="liquidacion.loading && !liquidacion.data" class="text-center py-10">
              <v-progress-circular indeterminate color="primary" size="40" />
            </div>
            <template v-else-if="liquidacion.data">
              <v-alert
                v-if="liquidacion.error"
                type="error"
                variant="tonal"
                density="compact"
                closable
                class="mb-4"
                @click:close="liquidacion.error = ''"
              >
                {{ liquidacion.error }}
              </v-alert>
              <!--
                Al cambiar de periodo dentro del modal (Diario/Semanal/Quincenal/
                Mensual) NO se reemplaza este bloque por un spinner en blanco:
                eso colapsaba la altura del modal (tablas altas -> spinner chico
                -> tablas altas de nuevo) y el espacio liberado dejaba ver el
                scrim/fondo por una fraccion de segundo (parecia que el modal se
                cerraba y reabria). En vez de eso, el contenido anterior se
                mantiene visible (atenuado) mientras se recarga, sin cambios de
                altura ni parpadeo.
              -->
              <div :style="liquidacion.loading ? 'opacity:0.45; pointer-events:none;' : ''">
                <div v-if="liquidacion.loading" class="d-flex justify-center py-2">
                  <v-progress-circular indeterminate color="primary" size="22" width="2" />
                </div>
                <!-- Resumen general -->
                <v-card variant="tonal" color="deep-purple" class="rounded-xl mb-4">
                <v-card-text class="text-center">
                  <div class="text-overline font-weight-bold">Total generado RTM en el período</div>
                  <div class="text-h4 font-weight-bold">{{ formatCOP(liquidacion.data.resumen.total_monto) }}</div>
                  <div class="text-subtitle-2 font-weight-medium mt-1">
                    {{ liquidacion.data.resumen.total_comisiones }} comisiones RTM
                  </div>
                </v-card-text>
              </v-card>

              <!-- Por canal de captación -->
              <div id="liq-seccion-canal" class="text-caption text-medium-emphasis mb-2 d-flex align-center gap-1">
                Por canal de captación
                <v-tooltip text="Turnos y montos agrupados por cómo se enteró el cliente de nosotros (Fachada, Redes Sociales, Call Center, Asesor —Comercial / Convenio— y Google ADS)." location="top">
                  <template #activator="{ props }">
                    <v-icon v-bind="props" size="14" color="medium-emphasis">mdi-information-outline</v-icon>
                  </template>
                </v-tooltip>
              </div>
              <AvisoCanal :aviso="liquidacion.data.aviso_canal" />
              <v-table density="compact" class="mb-4">
                <thead>
                  <tr>
                    <th style="width:32px"></th>
                    <th style="width:52px" class="text-center">
                      <div class="d-flex flex-column align-center">
                        <v-tooltip text="Seleccionar para incluir en la exportación de placas a Excel" location="top">
                          <template #activator="{ props }">
                            <span v-bind="props" class="text-caption text-deep-purple font-weight-medium">Exportar</span>
                          </template>
                        </v-tooltip>
                        <v-checkbox-btn
                          density="compact"
                          :model-value="seccionTodosSeleccionadosExport('canal')"
                          @update:model-value="toggleSeleccionarTodosExport('canal')"
                        />
                      </div>
                    </th>
                    <th>Canal</th>
                    <th class="text-right">Turnos</th>
                    <th class="text-right">Monto</th>
                    <th class="text-right">%</th>
                  </tr>
                </thead>
                <tbody>
                  <template v-for="(c, i) in liquidacion.data.por_canal" :key="c.canal">
                    <tr v-show="filaVisibleBusqueda('canal', i)" style="cursor:pointer" @click="toggleExpandFilaLiquidacion('canal', i)">
                      <td>
                        <v-icon size="18">{{ liquidacionExpandido.canal.has(i) ? 'mdi-chevron-up' : 'mdi-chevron-down' }}</v-icon>
                      </td>
                      <td @click.stop>
                        <v-checkbox-btn
                          density="compact"
                          :model-value="liquidacionSeleccionExport.canal.has(i)"
                          @update:model-value="toggleFilaExport('canal', i)"
                        />
                      </td>
                      <td :class="claseFilaCanal(c)">
                        {{ nombreCanalReporte(c) }}
                        <span v-if="c.es_informativa" class="text-caption">{{ notaFilaCanal(c) }}</span>
                      </td>
                      <td class="text-right">{{ c.cantidad }}</td>
                      <td class="text-right">{{ formatCOP(c.monto) }}</td>
                      <td class="text-right">{{ c.es_informativa ? '—' : `${c.porcentaje}%` }}</td>
                    </tr>
                    <tr v-if="liquidacionExpandido.canal.has(i)" v-show="filaVisibleBusqueda('canal', i)">
                      <td colspan="6" class="pa-0">
                        <div class="pa-3" style="background:rgba(0,0,0,0.03)">
                          <div v-if="liquidacionDetalleLoading[`canal-${i}`]" class="text-center py-2">
                            <v-progress-circular indeterminate color="primary" size="20" width="2" />
                          </div>
                          <v-table v-else density="compact">
                            <thead>
                              <tr>
                                <th>Placa</th>
                                <th>Vehículo</th>
                                <th>Asesor</th>
                                <th>Convenio</th>
                                <th>Fecha pago</th>
                                <th class="text-right">Monto</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr
                                v-for="p in liquidacionDetalleFilas('canal', i)"
                                :key="p.ticket_id"
                                :class="{ 'bg-yellow-lighten-3': liquidacionPlacaResaltada && (p.placa ?? '').toUpperCase().includes(liquidacionPlacaResaltada) }"
                              >
                                <td>{{ p.placa ?? '—' }}</td>
                                <td>{{ p.tipo_vehiculo ?? '—' }}</td>
                                <td>{{ p.agente_comercial_nombre ?? p.asesor_convenio_nombre ?? '—' }}</td>
                                <td>{{ p.convenio_nombre ?? '—' }}</td>
                                <td>{{ formatDate(p.fecha_pago) }}</td>
                                <td class="text-right">{{ formatCOP(p.monto) }}</td>
                              </tr>
                              <tr v-if="!liquidacionDetalleFilas('canal', i).length">
                                <td colspan="6" class="text-center text-medium-emphasis">
                                  Sin placas en este período
                                </td>
                              </tr>
                            </tbody>
                          </v-table>
                        </div>
                      </td>
                    </tr>
                  </template>
                </tbody>
                <tfoot>
                  <tr class="font-weight-bold" style="background:rgba(0,0,0,0.06)">
                    <td colspan="3" class="text-right">TOTAL</td>
                    <td class="text-right">{{ totalesPorCanal.cantidad }}</td>
                    <td class="text-right">{{ formatCOP(totalesPorCanal.monto) }}</td>
                    <td></td>
                  </tr>
                </tfoot>
              </v-table>

              <!-- Descuentos aplicados -->
              <div id="liq-seccion-descuentos" class="text-caption text-medium-emphasis mb-2 d-flex align-center gap-1">
                Descuentos aplicados
                <v-tooltip location="top" max-width="340">
                  <template #activator="{ props }">
                    <v-icon v-bind="props" size="14" color="medium-emphasis">mdi-information-outline</v-icon>
                  </template>
                  Descuentos aplicados en caja (Informativo Policía, Avance, etc.) en el período, cruzados con la comisión real que resultó para esa placa — el tipo de descuento cambia el cálculo de la comisión, así que acá se puede verificar cuánto se pagó y por qué.
                </v-tooltip>
              </div>
              <v-table density="compact" class="mb-4">
                <thead>
                  <tr>
                    <th style="width:32px"></th>
                    <th style="width:52px" class="text-center">
                      <div class="d-flex flex-column align-center">
                        <v-tooltip text="Seleccionar para incluir en la exportación de placas a Excel" location="top">
                          <template #activator="{ props }">
                            <span v-bind="props" class="text-caption text-deep-purple font-weight-medium">Exportar</span>
                          </template>
                        </v-tooltip>
                        <v-checkbox-btn
                          density="compact"
                          :model-value="seccionTodosSeleccionadosExport('descuentos')"
                          @update:model-value="toggleSeleccionarTodosExport('descuentos')"
                        />
                      </div>
                    </th>
                    <th>Tipo de descuento</th>
                    <th class="text-right">Veces aplicado</th>
                    <th class="text-right">Monto total</th>
                  </tr>
                </thead>
                <tbody>
                  <template v-for="(d, i) in liquidacion.data.descuentos" :key="d.codigo">
                    <tr v-show="filaVisibleBusqueda('descuentos', i)" style="cursor:pointer" @click="toggleExpandFilaLiquidacion('descuentos', i)">
                      <td>
                        <v-icon size="18">{{ liquidacionExpandido.descuentos.has(i) ? 'mdi-chevron-up' : 'mdi-chevron-down' }}</v-icon>
                      </td>
                      <td @click.stop>
                        <v-checkbox-btn
                          density="compact"
                          :model-value="liquidacionSeleccionExport.descuentos.has(i)"
                          @update:model-value="toggleFilaExport('descuentos', i)"
                        />
                      </td>
                      <td>{{ d.nombre }}</td>
                      <td class="text-right">{{ d.cantidad }}</td>
                      <td class="text-right">{{ formatCOP(d.total_descuentos) }}</td>
                    </tr>
                    <tr v-if="liquidacionExpandido.descuentos.has(i)" v-show="filaVisibleBusqueda('descuentos', i)">
                      <td colspan="5" class="pa-0">
                        <div class="pa-3" style="background:rgba(0,0,0,0.03)">
                          <div v-if="liquidacionDetalleLoading[`descuentos-${i}`]" class="text-center py-2">
                            <v-progress-circular indeterminate color="primary" size="20" width="2" />
                          </div>
                          <v-table v-else density="compact">
                            <thead>
                              <tr>
                                <th>Placa</th>
                                <th>Vehículo</th>
                                <th>Asesor</th>
                                <th>Convenio</th>
                                <th>Fecha</th>
                                <th class="text-right">Monto descuento</th>
                                <th>Consec. descuento</th>
                                <th>Comisión resultante</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr
                                v-for="p in liquidacionDetalleFilas('descuentos', i)"
                                :key="p.ticket_id"
                                v-show="filaPlacaVisiblePorEstado(p.tiene_comision ? p.comision_estado : null)"
                                :class="{ 'bg-yellow-lighten-3': liquidacionPlacaResaltada && (p.placa ?? '').toUpperCase().includes(liquidacionPlacaResaltada) }"
                              >
                                <td>{{ p.placa ?? '—' }}</td>
                                <td>{{ p.tipo_vehiculo ?? '—' }}</td>
                                <td>{{ p.agente_comercial_nombre ?? p.asesor_convenio_nombre ?? '—' }}</td>
                                <td>{{ p.convenio_nombre ?? '—' }}</td>
                                <td>{{ formatDate(p.fecha_pago) }}</td>
                                <td class="text-right">{{ formatCOP(p.monto_descuento) }}</td>
                                <td>{{ p.consecutivo_descuento ?? '—' }}</td>
                                <td>
                                  <div v-if="p.tiene_comision" class="d-flex align-center gap-1 flex-wrap">
                                    <v-chip :color="estadoColor(p.comision_estado)" size="x-small" variant="flat">{{ p.comision_estado }}</v-chip>
                                    <span class="text-caption">
                                      {{ formatCOP(p.monto_asesor) }}<template v-if="p.monto_convenio"> + {{ formatCOP(p.monto_convenio) }} conv.</template>
                                    </span>
                                    <v-tooltip
                                      :text="p.regla_aplicada ?? 'Sin detalle disponible, comisión anterior a esta funcionalidad'"
                                      location="top"
                                      max-width="320"
                                    >
                                      <template #activator="{ props }">
                                        <v-icon v-bind="props" size="14" color="medium-emphasis">mdi-information-outline</v-icon>
                                      </template>
                                    </v-tooltip>
                                  </div>
                                  <v-chip v-else-if="p.hubo_comision_anulada" color="warning" size="x-small" variant="flat">
                                    Comisión anulada, sin reemplazo
                                  </v-chip>
                                  <v-chip v-else size="x-small" variant="flat">Sin comisión asociada</v-chip>
                                </td>
                              </tr>
                              <tr v-if="!liquidacionDetalleFilas('descuentos', i).length">
                                <td colspan="8" class="text-center text-medium-emphasis">Sin placas en este período</td>
                              </tr>
                            </tbody>
                          </v-table>
                        </div>
                      </td>
                    </tr>
                  </template>
                  <tr v-if="!liquidacion.data.descuentos.length">
                    <td colspan="5" class="text-center text-medium-emphasis">Sin descuentos aplicados en este período</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr class="font-weight-bold" style="background:rgba(0,0,0,0.06)">
                    <td colspan="3" class="text-right">TOTAL</td>
                    <td class="text-right">{{ totalesDescuentos.cantidad }}</td>
                    <td class="text-right">{{ formatCOP(totalesDescuentos.monto) }}</td>
                  </tr>
                </tfoot>
              </v-table>

              <!-- Desglose individual: 3 secciones, cada una con su propia selección y pago -->
              <div class="d-flex align-center justify-space-between mb-2">
                <div id="liq-seccion-comerciales" class="text-caption text-medium-emphasis d-flex align-center gap-1">
                  Asesores Comerciales
                  <v-tooltip text="Comisiones RTM agrupadas por asesor comercial que dateó el cliente, con el monto que le corresponde a cada uno." location="top">
                    <template #activator="{ props }">
                      <v-icon v-bind="props" size="14" color="medium-emphasis">mdi-information-outline</v-icon>
                    </template>
                  </v-tooltip>
                </div>
                <v-btn
                  size="x-small"
                  color="success"
                  variant="elevated"
                  :disabled="!resumenSeleccionSeccion('comerciales').ids.length"
                  @click="pagarSeleccionSeccion('comerciales')"
                >
                  Pagar seleccionados{{ resumenSeleccionSeccion('comerciales').ids.length ? ` (${formatCOP(resumenSeleccionSeccion('comerciales').total)})` : '' }}
                </v-btn>
              </div>
              <v-table density="compact" class="mb-4">
                <thead>
                  <tr>
                    <th style="width:32px"></th>
                    <th style="width:52px" class="text-center">
                      <div class="d-flex flex-column align-center">
                        <v-tooltip text="Seleccionar para incluir en Pagar Seleccionados" location="top">
                          <template #activator="{ props }">
                            <span v-bind="props" class="text-caption text-success font-weight-medium">Pagar</span>
                          </template>
                        </v-tooltip>
                        <v-checkbox-btn
                          density="compact"
                          :model-value="seccionTodosSeleccionados('comerciales')"
                          @update:model-value="toggleSeleccionarTodos('comerciales')"
                        />
                      </div>
                    </th>
                    <th style="width:52px" class="text-center">
                      <div class="d-flex flex-column align-center">
                        <v-tooltip text="Seleccionar para incluir en la exportación de placas a Excel" location="top">
                          <template #activator="{ props }">
                            <span v-bind="props" class="text-caption text-deep-purple font-weight-medium">Exportar</span>
                          </template>
                        </v-tooltip>
                        <v-checkbox-btn
                          density="compact"
                          :model-value="seccionTodosSeleccionadosExport('comerciales')"
                          @update:model-value="toggleSeleccionarTodosExport('comerciales')"
                        />
                      </div>
                    </th>
                    <th>Asesor</th>
                    <th class="text-right">Turnos</th>
                    <th class="text-right">Monto</th>
                    <th>Estados</th>
                  </tr>
                </thead>
                <tbody>
                  <template v-for="(r, i) in liquidacion.data.comerciales" :key="r.asesor_id">
                    <tr v-show="filaVisibleBusqueda('comerciales', i)" style="cursor:pointer" @click="toggleExpandFilaLiquidacion('comerciales', i)">
                      <td>
                        <v-icon size="18">{{ liquidacionExpandido.comerciales.has(i) ? 'mdi-chevron-up' : 'mdi-chevron-down' }}</v-icon>
                      </td>
                      <td @click.stop>
                        <v-checkbox-btn
                          v-if="r.comision_ids_pagables.length"
                          density="compact"
                          :model-value="liquidacionSel.comerciales.has(i)"
                          @update:model-value="toggleFila('comerciales', i)"
                        />
                      </td>
                      <td @click.stop>
                        <v-checkbox-btn
                          density="compact"
                          :model-value="liquidacionSeleccionExport.comerciales.has(i)"
                          @update:model-value="toggleFilaExport('comerciales', i)"
                        />
                      </td>
                      <td>{{ r.asesor_nombre }}</td>
                      <td class="text-right">{{ r.cantidad_vehiculos }}</td>
                      <td class="text-right">{{ formatCOP(r.total_asesor) }}</td>
                      <td>
                        <v-chip v-for="e in estadosDistintos(r.estados)" :key="e" :color="estadoColor(e)" size="x-small" variant="flat" class="mr-1">{{ e }}</v-chip>
                      </td>
                    </tr>
                    <tr v-if="liquidacionExpandido.comerciales.has(i)" v-show="filaVisibleBusqueda('comerciales', i)">
                      <td colspan="7" class="pa-0">
                        <div class="pa-3" style="background:rgba(0,0,0,0.03)">
                          <div v-if="liquidacionDetalleLoading[`comerciales-${i}`]" class="text-center py-2">
                            <v-progress-circular indeterminate color="primary" size="20" width="2" />
                          </div>
                          <v-table v-else density="compact">
                            <thead>
                              <tr>
                                <th>Placa</th>
                                <th>Vehículo</th>
                                <th>Estado</th>
                                <th>Fecha</th>
                                <th>Clasificación</th>
                                <th>Convenio</th>
                                <th>Continuidad</th>
                                <th class="text-right">Valor a pagar (asesor)</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr
                                v-for="p in liquidacionDetalleFilas('comerciales', i)"
                                :key="p.comision_id"
                                v-show="filaPlacaVisiblePorEstado(p.estado)"
                                :class="{ 'bg-yellow-lighten-3': liquidacionPlacaResaltada && (p.placa ?? '').toUpperCase().includes(liquidacionPlacaResaltada) }"
                              >
                                <td>{{ p.placa ?? '—' }}</td>
                                <td>{{ p.tipo_vehiculo ?? '—' }}</td>
                                <td>
                                  <div class="d-flex align-center gap-1">
                                    <v-chip :color="estadoColor(p.estado)" size="x-small" variant="flat">{{ p.estado }}</v-chip>
                                    <v-tooltip v-if="tienePagoConvenio(p)" :text="metaPagoTooltip(p)" location="top" max-width="280">
                                      <template #activator="{ props }">
                                        <v-icon v-bind="props" size="14" color="medium-emphasis">mdi-credit-card-outline</v-icon>
                                      </template>
                                    </v-tooltip>
                                  </div>
                                </td>
                                <td>{{ formatDate(p.fecha_calculo) }}</td>
                                <td>{{ ESCENARIO_LABELS[p.escenario] }}</td>
                                <td>{{ p.con_convenio ? (p.convenio_nombre ?? '—') : '—' }}</td>
                                <td>{{ p.estado_continuidad ? CONTINUIDAD_LABELS[p.estado_continuidad] : '—' }}</td>
                                <td class="text-right">{{ formatCOP(p.monto_asesor) }}</td>
                              </tr>
                              <tr v-if="!liquidacionDetalleFilas('comerciales', i).length">
                                <td colspan="8" class="text-center text-medium-emphasis">Sin placas en este período</td>
                              </tr>
                            </tbody>
                          </v-table>
                        </div>
                      </td>
                    </tr>
                  </template>
                  <tr v-if="!liquidacion.data.comerciales.length">
                    <td colspan="7" class="text-center text-medium-emphasis">Sin comisiones RTM en este período</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr class="font-weight-bold" style="background:rgba(0,0,0,0.06)">
                    <td colspan="4" class="text-right">TOTAL</td>
                    <td class="text-right">{{ totalesComerciales.cantidad }}</td>
                    <td class="text-right">{{ formatCOP(totalesComerciales.monto) }}</td>
                    <td></td>
                  </tr>
                </tfoot>
              </v-table>

              <div class="d-flex align-center justify-space-between mb-2">
                <div id="liq-seccion-asesoresConvenio" class="text-caption text-medium-emphasis d-flex align-center gap-1">
                  Asesores Convenio
                  <v-tooltip text="Comisiones RTM agrupadas por asesor tipo convenio, con lo que le corresponde al asesor y al convenio por separado." location="top">
                    <template #activator="{ props }">
                      <v-icon v-bind="props" size="14" color="medium-emphasis">mdi-information-outline</v-icon>
                    </template>
                  </v-tooltip>
                </div>
                <v-btn
                  size="x-small"
                  color="success"
                  variant="elevated"
                  :disabled="!resumenSeleccionSeccion('asesoresConvenio').ids.length"
                  @click="pagarSeleccionSeccion('asesoresConvenio')"
                >
                  Pagar seleccionados{{ resumenSeleccionSeccion('asesoresConvenio').ids.length ? ` (${formatCOP(resumenSeleccionSeccion('asesoresConvenio').total)})` : '' }}
                </v-btn>
              </div>
              <v-table density="compact" class="mb-4">
                <thead>
                  <tr>
                    <th style="width:32px"></th>
                    <th style="width:52px" class="text-center">
                      <div class="d-flex flex-column align-center">
                        <v-tooltip text="Seleccionar para incluir en Pagar Seleccionados" location="top">
                          <template #activator="{ props }">
                            <span v-bind="props" class="text-caption text-success font-weight-medium">Pagar</span>
                          </template>
                        </v-tooltip>
                        <v-checkbox-btn
                          density="compact"
                          :model-value="seccionTodosSeleccionados('asesoresConvenio')"
                          @update:model-value="toggleSeleccionarTodos('asesoresConvenio')"
                        />
                      </div>
                    </th>
                    <th style="width:52px" class="text-center">
                      <div class="d-flex flex-column align-center">
                        <v-tooltip text="Seleccionar para incluir en la exportación de placas a Excel" location="top">
                          <template #activator="{ props }">
                            <span v-bind="props" class="text-caption text-deep-purple font-weight-medium">Exportar</span>
                          </template>
                        </v-tooltip>
                        <v-checkbox-btn
                          density="compact"
                          :model-value="seccionTodosSeleccionadosExport('asesoresConvenio')"
                          @update:model-value="toggleSeleccionarTodosExport('asesoresConvenio')"
                        />
                      </div>
                    </th>
                    <th>Asesor</th>
                    <th>Convenio</th>
                    <th>Cédula convenio</th>
                    <th class="text-right">Turnos</th>
                    <th class="text-right">Monto asesor</th>
                    <th class="text-right">Monto convenio</th>
                    <th>Estados</th>
                  </tr>
                </thead>
                <tbody>
                  <template v-for="(r, i) in liquidacion.data.asesores_convenio" :key="`${r.asesor_id}-${i}`">
                    <tr v-show="filaVisibleBusqueda('asesoresConvenio', i)" style="cursor:pointer" @click="toggleExpandFilaLiquidacion('asesoresConvenio', i)">
                      <td>
                        <v-icon size="18">{{ liquidacionExpandido.asesoresConvenio.has(i) ? 'mdi-chevron-up' : 'mdi-chevron-down' }}</v-icon>
                      </td>
                      <td @click.stop>
                        <v-checkbox-btn
                          v-if="r.comision_ids_pagables.length"
                          density="compact"
                          :model-value="liquidacionSel.asesoresConvenio.has(i)"
                          @update:model-value="toggleFila('asesoresConvenio', i)"
                        />
                      </td>
                      <td @click.stop>
                        <v-checkbox-btn
                          density="compact"
                          :model-value="liquidacionSeleccionExport.asesoresConvenio.has(i)"
                          @update:model-value="toggleFilaExport('asesoresConvenio', i)"
                        />
                      </td>
                      <td>{{ r.asesor_nombre }}</td>
                      <td>{{ r.convenio_nombre ?? '—' }}</td>
                      <td class="text-no-wrap">
                        <v-chip
                          v-if="formatearCedulaConvenio(r.convenio_doc_numero, !!r.convenio_nombre) === CEDULA_PENDIENTE"
                          size="x-small"
                          variant="tonal"
                          color="amber-darken-3"
                          :title="CEDULA_PENDIENTE_AYUDA"
                        >{{ CEDULA_PENDIENTE }}</v-chip>
                        <span v-else>{{ formatearCedulaConvenio(r.convenio_doc_numero, !!r.convenio_nombre) }}</span>
                      </td>
                      <td class="text-right">{{ r.cantidad_vehiculos }}</td>
                      <td class="text-right">{{ formatCOP(r.total_asesor) }}</td>
                      <td class="text-right">{{ formatCOP(r.total_convenio) }}</td>
                      <td>
                        <v-chip v-for="e in estadosDistintos(r.estados)" :key="e" :color="estadoColor(e)" size="x-small" variant="flat" class="mr-1">{{ e }}</v-chip>
                      </td>
                    </tr>
                    <tr v-if="liquidacionExpandido.asesoresConvenio.has(i)" v-show="filaVisibleBusqueda('asesoresConvenio', i)">
                      <td colspan="10" class="pa-0">
                        <div class="pa-3" style="background:rgba(0,0,0,0.03)">
                          <div v-if="liquidacionDetalleLoading[`asesoresConvenio-${i}`]" class="text-center py-2">
                            <v-progress-circular indeterminate color="primary" size="20" width="2" />
                          </div>
                          <v-table v-else density="compact">
                            <thead>
                              <tr>
                                <th>Placa</th>
                                <th>Vehículo</th>
                                <th>Estado</th>
                                <th>Fecha</th>
                                <th>Clasificación</th>
                                <th>Continuidad</th>
                                <th class="text-right">Valor a pagar (asesor)</th>
                                <th class="text-right">Valor a pagar (convenio)</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr
                                v-for="p in liquidacionDetalleFilas('asesoresConvenio', i)"
                                :key="p.comision_id"
                                v-show="filaPlacaVisiblePorEstado(p.estado)"
                                :class="{ 'bg-yellow-lighten-3': liquidacionPlacaResaltada && (p.placa ?? '').toUpperCase().includes(liquidacionPlacaResaltada) }"
                              >
                                <td>{{ p.placa ?? '—' }}</td>
                                <td>{{ p.tipo_vehiculo ?? '—' }}</td>
                                <td>
                                  <div class="d-flex align-center gap-1">
                                    <v-chip :color="estadoColor(p.estado)" size="x-small" variant="flat">{{ p.estado }}</v-chip>
                                    <v-tooltip v-if="tienePagoConvenio(p)" :text="metaPagoTooltip(p)" location="top" max-width="280">
                                      <template #activator="{ props }">
                                        <v-icon v-bind="props" size="14" color="medium-emphasis">mdi-credit-card-outline</v-icon>
                                      </template>
                                    </v-tooltip>
                                  </div>
                                </td>
                                <td>{{ formatDate(p.fecha_calculo) }}</td>
                                <td>{{ ESCENARIO_LABELS[p.escenario] }}</td>
                                <td>{{ p.estado_continuidad ? CONTINUIDAD_LABELS[p.estado_continuidad] : '—' }}</td>
                                <td class="text-right">{{ formatCOP(p.monto_asesor) }}</td>
                                <td class="text-right">{{ formatCOP(p.monto_convenio) }}</td>
                              </tr>
                              <tr v-if="!liquidacionDetalleFilas('asesoresConvenio', i).length">
                                <td colspan="8" class="text-center text-medium-emphasis">Sin placas en este período</td>
                              </tr>
                            </tbody>
                          </v-table>
                        </div>
                      </td>
                    </tr>
                  </template>
                  <tr v-if="!liquidacion.data.asesores_convenio.length">
                    <td colspan="10" class="text-center text-medium-emphasis">Sin comisiones RTM en este período</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr class="font-weight-bold" style="background:rgba(0,0,0,0.06)">
                    <td colspan="6" class="text-right">TOTAL</td>
                    <td class="text-right">{{ totalesAsesoresConvenio.cantidad }}</td>
                    <td class="text-right">{{ formatCOP(totalesAsesoresConvenio.montoAsesor) }}</td>
                    <td class="text-right">{{ formatCOP(totalesAsesoresConvenio.montoConvenio) }}</td>
                    <td></td>
                  </tr>
                </tfoot>
              </v-table>

              <div class="d-flex align-center justify-space-between mb-2">
                <div id="liq-seccion-convenios" class="text-caption text-medium-emphasis d-flex align-center gap-1">
                  Convenios
                  <v-tooltip text="Comisiones RTM agrupadas por convenio, sumando lo que le corresponde al convenio por los clientes captados a través de su asesor comercial." location="top">
                    <template #activator="{ props }">
                      <v-icon v-bind="props" size="14" color="medium-emphasis">mdi-information-outline</v-icon>
                    </template>
                  </v-tooltip>
                </div>
                <div class="d-flex align-center gap-1">
                  <v-tooltip
                    :text="listaConvenioActiva === 'TODAS'
                      ? 'Escoge Efectivo, Transferencia u Otros: cada PDF es de una sola lista.'
                      : 'PDF de totales de la lista activa: de los convenios marcados en Exportar o, si no hay ninguno marcado, de toda la lista. Cada convenio lleva su consecutivo de una sola serie por sede y año para las tres listas (efectivo, luego transferencia, luego otros). En el último período, si un convenio sale o cambia de lista, los números se corren para no dejar huecos; los períodos anteriores conservan los suyos.'"
                    location="top"
                    max-width="300"
                  >
                    <template #activator="{ props }">
                      <span v-bind="props">
                        <v-btn
                          size="x-small"
                          color="deep-purple"
                          variant="tonal"
                          prepend-icon="mdi-file-pdf-box"
                          :loading="listadoPdfLoading"
                          :disabled="listaConvenioActiva === 'TODAS' || !conteoListasConvenio[listaConvenioActiva]"
                          @click="generarListadoPdf"
                        >
                          Listado PDF{{ conveniosSeleccionadosListado.length ? ` (${conveniosSeleccionadosListado.length})` : '' }}
                        </v-btn>
                      </span>
                    </template>
                  </v-tooltip>
                  <v-btn
                    size="x-small"
                    color="success"
                    variant="elevated"
                    :disabled="!resumenSeleccionSeccion('convenios').ids.length"
                    @click="pagarSeleccionSeccion('convenios')"
                  >
                    Pagar seleccionados{{ resumenSeleccionSeccion('convenios').ids.length ? ` (${formatCOP(resumenSeleccionSeccion('convenios').total)})` : '' }}
                  </v-btn>
                </div>
              </div>
              <!-- Listas por medio de pago (convenios.metodo_pago): filtran la tabla y
                   definen de qué lista sale el "Listado PDF". -->
              <div class="d-flex align-center gap-1 mb-2" style="flex-wrap:wrap">
                <v-chip
                  v-for="l in LISTAS_CONVENIO"
                  :key="l.valor"
                  size="small"
                  :color="listaConvenioActiva === l.valor ? 'deep-purple' : undefined"
                  :variant="listaConvenioActiva === l.valor ? 'flat' : 'outlined'"
                  @click="listaConvenioActiva = l.valor"
                >
                  {{ l.titulo }} ({{ conteoListasConvenio[l.valor] }})
                </v-chip>
                <span v-if="conveniosSinListado" class="text-caption text-medium-emphasis ml-1">
                  {{ conveniosSinListado === 1 ? '1 convenio' : `${conveniosSinListado} convenios` }}
                  sin valor a cancelar (comisiones ANULADAS o $ 0): solo en "Todas", no entran al listado.
                </span>
              </div>
              <v-table density="compact">
                <thead>
                  <tr>
                    <th style="width:32px"></th>
                    <th style="width:52px" class="text-center">
                      <div class="d-flex flex-column align-center">
                        <v-tooltip text="Seleccionar para incluir en Pagar Seleccionados" location="top">
                          <template #activator="{ props }">
                            <span v-bind="props" class="text-caption text-success font-weight-medium">Pagar</span>
                          </template>
                        </v-tooltip>
                        <v-checkbox-btn
                          density="compact"
                          :model-value="seccionTodosSeleccionados('convenios')"
                          @update:model-value="toggleSeleccionarTodos('convenios')"
                        />
                      </div>
                    </th>
                    <th style="width:52px" class="text-center">
                      <div class="d-flex flex-column align-center">
                        <v-tooltip text="Seleccionar para incluir en la exportación de placas a Excel" location="top">
                          <template #activator="{ props }">
                            <span v-bind="props" class="text-caption text-deep-purple font-weight-medium">Exportar</span>
                          </template>
                        </v-tooltip>
                        <v-checkbox-btn
                          density="compact"
                          :model-value="seccionTodosSeleccionadosExport('convenios')"
                          @update:model-value="toggleSeleccionarTodosExport('convenios')"
                        />
                      </div>
                    </th>
                    <th>Convenio</th>
                    <th>Cédula convenio</th>
                    <th>Asesor comercial</th>
                    <th class="text-right">Turnos</th>
                    <th class="text-right">Monto convenio</th>
                    <th>Estados</th>
                  </tr>
                </thead>
                <tbody>
                  <template v-for="(r, i) in liquidacion.data.convenios" :key="`${r.convenio_id}-${i}`">
                    <tr v-show="filaVisibleBusqueda('convenios', i) && filaVisibleListaConvenio(r)" style="cursor:pointer" @click="toggleExpandFilaLiquidacion('convenios', i)">
                      <td>
                        <v-icon size="18">{{ liquidacionExpandido.convenios.has(i) ? 'mdi-chevron-up' : 'mdi-chevron-down' }}</v-icon>
                      </td>
                      <td @click.stop>
                        <v-checkbox-btn
                          v-if="r.comision_ids_pagables.length"
                          density="compact"
                          :model-value="liquidacionSel.convenios.has(i)"
                          @update:model-value="toggleFila('convenios', i)"
                        />
                      </td>
                      <td @click.stop>
                        <v-checkbox-btn
                          density="compact"
                          :model-value="liquidacionSeleccionExport.convenios.has(i)"
                          @update:model-value="toggleFilaExport('convenios', i)"
                        />
                      </td>
                      <td>
                        {{ r.convenio_nombre }}
                        <v-chip
                          v-if="!entraAlListado(r)"
                          size="x-small"
                          variant="tonal"
                          color="grey"
                          class="ml-1"
                          :title="r.causa_fuera_listado ? TEXTO_CAUSA_FUERA_LISTADO[r.causa_fuera_listado] : undefined"
                        >Sin valor a cancelar</v-chip>
                      </td>
                      <td class="text-no-wrap">
                        <v-chip
                          v-if="formatearCedulaConvenio(r.convenio_doc_numero) === CEDULA_PENDIENTE"
                          size="x-small"
                          variant="tonal"
                          color="amber-darken-3"
                          :title="CEDULA_PENDIENTE_AYUDA"
                        >{{ CEDULA_PENDIENTE }}</v-chip>
                        <span v-else>{{ formatearCedulaConvenio(r.convenio_doc_numero) }}</span>
                      </td>
                      <td>{{ r.asesor_comercial_nombre }}</td>
                      <td class="text-right">{{ r.cantidad_vehiculos }}</td>
                      <td class="text-right">{{ formatCOP(r.total_convenio) }}</td>
                      <td>
                        <v-chip v-for="e in estadosDistintos(r.estados)" :key="e" :color="estadoColor(e)" size="x-small" variant="flat" class="mr-1">{{ e }}</v-chip>
                      </td>
                    </tr>
                    <tr v-if="liquidacionExpandido.convenios.has(i)" v-show="filaVisibleBusqueda('convenios', i) && filaVisibleListaConvenio(r)">
                      <td colspan="9" class="pa-0">
                        <div class="pa-3" style="background:rgba(0,0,0,0.03)">
                          <div v-if="liquidacionDetalleLoading[`convenios-${i}`]" class="text-center py-2">
                            <v-progress-circular indeterminate color="primary" size="20" width="2" />
                          </div>
                          <v-table v-else density="compact">
                            <thead>
                              <tr>
                                <th>Placa</th>
                                <th>Vehículo</th>
                                <th>Estado</th>
                                <th>Fecha</th>
                                <th>Clasificación</th>
                                <th>Asesor</th>
                                <th class="text-right">Valor a pagar (convenio)</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr
                                v-for="p in liquidacionDetalleFilas('convenios', i)"
                                :key="p.comision_id"
                                v-show="filaPlacaVisiblePorEstado(p.estado)"
                                :class="{ 'bg-yellow-lighten-3': liquidacionPlacaResaltada && (p.placa ?? '').toUpperCase().includes(liquidacionPlacaResaltada) }"
                              >
                                <td>{{ p.placa ?? '—' }}</td>
                                <td>{{ p.tipo_vehiculo ?? '—' }}</td>
                                <td>
                                  <div class="d-flex align-center gap-1">
                                    <v-chip :color="estadoColor(p.estado)" size="x-small" variant="flat">{{ p.estado }}</v-chip>
                                    <v-tooltip v-if="tienePagoConvenio(p)" :text="metaPagoTooltip(p)" location="top" max-width="280">
                                      <template #activator="{ props }">
                                        <v-icon v-bind="props" size="14" color="medium-emphasis">mdi-credit-card-outline</v-icon>
                                      </template>
                                    </v-tooltip>
                                  </div>
                                </td>
                                <td>{{ formatDate(p.fecha_calculo) }}</td>
                                <td>{{ ESCENARIO_LABELS[p.escenario] }}</td>
                                <td>{{ p.asesor_nombre ?? '—' }}</td>
                                <td class="text-right">{{ formatCOP(p.monto_convenio) }}</td>
                              </tr>
                              <tr v-if="!liquidacionDetalleFilas('convenios', i).length">
                                <td colspan="7" class="text-center text-medium-emphasis">Sin placas en este período</td>
                              </tr>
                            </tbody>
                          </v-table>
                        </div>
                      </td>
                    </tr>
                  </template>
                  <tr v-if="!liquidacion.data.convenios.length">
                    <td colspan="9" class="text-center text-medium-emphasis">Sin comisiones RTM en este período</td>
                  </tr>
                  <tr v-else-if="listaConvenioActiva !== 'TODAS' && !conteoListasConvenio[listaConvenioActiva]">
                    <td colspan="9" class="text-center text-medium-emphasis">Sin convenios en esta lista para el período</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr class="font-weight-bold" style="background:rgba(0,0,0,0.06)">
                    <td colspan="6" class="text-right">TOTAL{{ listaConvenioActiva === 'TODAS' ? '' : ` (${tituloListaConvenio(listaConvenioActiva)})` }}</td>
                    <td class="text-right">{{ totalesConvenios.cantidad }}</td>
                    <td class="text-right">{{ formatCOP(totalesConvenios.monto) }}</td>
                    <td></td>
                  </tr>
                </tfoot>
              </v-table>
              </div>
            </template>
            <v-alert v-else-if="liquidacion.error" type="error" variant="tonal">
              {{ liquidacion.error }}
            </v-alert>
          </v-card-text>
        </v-card>
      </v-dialog>

      <!-- ── PANEL DE FILTROS (colapsable) ─────────────────────── -->
      <v-expand-transition>
        <div v-show="showFilters">
          <v-divider />
          <v-card-text class="pt-4 pb-2 px-4 px-sm-6">
            <v-row dense>
              <!-- Desde -->
              <v-col cols="6" sm="6" md="2" lg="2">
                <v-text-field
                  v-model="filters.desde"
                  label="Desde"
                  type="date"
                  density="comfortable"
                  variant="outlined"
                  hide-details
                />
              </v-col>

              <!-- Hasta -->
              <v-col cols="6" sm="6" md="2" lg="2">
                <v-text-field
                  v-model="filters.hasta"
                  label="Hasta"
                  type="date"
                  density="comfortable"
                  variant="outlined"
                  hide-details
                />
              </v-col>

              <!-- Filtro rápido de fecha -->
              <v-col cols="12" md="5" class="d-flex align-center gap-1" style="flex-wrap:wrap">
                <v-btn
                  size="small"
                  :color="filtroRapidoFecha === 'DIARIO' ? 'primary' : undefined"
                  :variant="filtroRapidoFecha === 'DIARIO' ? 'flat' : 'outlined'"
                  @click="aplicarFiltroRapido('DIARIO')"
                >
                  Diario
                </v-btn>

                <v-menu v-model="menuSemanal" :close-on-content-click="true">
                  <template #activator="{ props: menuProps }">
                    <v-btn
                      v-bind="menuProps"
                      size="small"
                      append-icon="mdi-menu-down"
                      :color="filtroRapidoFecha === 'SEMANAL' ? 'primary' : undefined"
                      :variant="filtroRapidoFecha === 'SEMANAL' ? 'flat' : 'outlined'"
                      @click="onClickBotonConMenu('SEMANAL')"
                    >
                      Semanal
                    </v-btn>
                  </template>
                  <v-list density="compact" min-width="200">
                    <v-list-item
                      v-for="op in opcionesSemanales"
                      :key="op.desde"
                      :active="op.desde === filters.desde && op.hasta === filters.hasta"
                      color="primary"
                      @click="seleccionarRangoRapido('SEMANAL', op)"
                    >
                      <v-list-item-title>{{ op.label }}</v-list-item-title>
                    </v-list-item>
                  </v-list>
                </v-menu>

                <v-menu v-model="menuQuincenal" :close-on-content-click="true">
                  <template #activator="{ props: menuProps }">
                    <v-btn
                      v-bind="menuProps"
                      size="small"
                      append-icon="mdi-menu-down"
                      :color="filtroRapidoFecha === 'QUINCENAL' ? 'primary' : undefined"
                      :variant="filtroRapidoFecha === 'QUINCENAL' ? 'flat' : 'outlined'"
                      @click="onClickBotonConMenu('QUINCENAL')"
                    >
                      Quincenal
                    </v-btn>
                  </template>
                  <v-list density="compact" min-width="200">
                    <v-list-item
                      v-for="op in opcionesQuincenales"
                      :key="op.desde"
                      :active="op.desde === filters.desde && op.hasta === filters.hasta"
                      color="primary"
                      @click="seleccionarRangoRapido('QUINCENAL', op)"
                    >
                      <v-list-item-title>{{ op.label }}</v-list-item-title>
                    </v-list-item>
                  </v-list>
                </v-menu>

                <v-btn
                  size="small"
                  :color="filtroRapidoFecha === 'MENSUAL' ? 'primary' : undefined"
                  :variant="filtroRapidoFecha === 'MENSUAL' ? 'flat' : 'outlined'"
                  @click="aplicarFiltroRapido('MENSUAL')"
                >
                  Mensual
                </v-btn>
              </v-col>

              <!-- Estado -->
              <v-col cols="6" sm="6" md="3" lg="2">
                <v-select
                  v-model="filters.estado"
                  :items="estadoItems"
                  item-title="label"
                  item-value="value"
                  label="Estado"
                  density="comfortable"
                  variant="outlined"
                  hide-details
                  clearable
                />
              </v-col>

              <!-- 🆕 Origen: ticket de Excepción de Dateo -->
              <v-col cols="6" sm="6" md="3" lg="2">
                <v-select
                  v-model="filters.origen"
                  :items="origenItems"
                  item-title="label"
                  item-value="value"
                  label="Origen"
                  density="comfortable"
                  variant="outlined"
                  hide-details
                  data-test="filtro-origen"
                />
              </v-col>

              <!-- Tipo Vehículo -->
              <v-col cols="6" sm="6" md="3" lg="2">
                <v-select
                  v-model="filters.tipoVehiculo"
                  :items="tipoVehiculoItems"
                  item-title="label"
                  item-value="value"
                  label="Tipo vehículo"
                  density="comfortable"
                  variant="outlined"
                  hide-details
                  clearable
                />
              </v-col>

              <!-- Descuento -->
              <v-col cols="12" sm="6" md="3" lg="2">
                <v-autocomplete
                  v-model="filters.descuentoCodigo"
                  :items="descuentosItems"
                  item-title="label"
                  item-value="codigo"
                  label="Descuento"
                  density="comfortable"
                  variant="outlined"
                  hide-details
                  clearable
                  :loading="descuentosLoading"
                  prepend-inner-icon="mdi-tag"
                  placeholder="Todos los descuentos"
                />
              </v-col>

              <!-- Placa -->
<v-col cols="6" sm="4" md="2">
  <v-text-field
    v-model="filters.placa"
    label="Placa"
    variant="outlined"
    density="comfortable"
    hide-details
    clearable
    prepend-inner-icon="mdi-car"
  />
</v-col>

<!-- Chips tipo asesor -->
<v-col cols="12" md="10">
  <div class="d-flex align-center gap-1 mb-2" style="flex-wrap:wrap">
    <v-chip
      v-for="opt in [
        { title: 'TODOS', value: '' },
        { title: 'ASESOR COMERCIAL', value: 'ASESOR_COMERCIAL' },
        { title: 'ASESOR CONVENIO', value: 'ASESOR_CONVENIO' },
        { title: 'CONVENIO', value: 'CONVENIO' },
      ]"
      :key="opt.value"
      :color="filters.tipoAsesor === opt.value ? 'primary' : undefined"
      :variant="filters.tipoAsesor === opt.value ? 'flat' : 'outlined'"
      size="small"
      class="font-weight-600"
      style="cursor:pointer"
      @click="filters.tipoAsesor = opt.value as typeof filters.tipoAsesor; filters.asesorId = null; filters.convenioId = null; onCambiarTabTipo()"
    >
      {{ opt.title }}
    </v-chip>
  </div>

  <v-row dense>
    <!-- Autocomplete asesor -->
    <v-col cols="12" :md="filters.tipoAsesor === 'ASESOR_COMERCIAL' ? 6 : 12" v-if="filters.tipoAsesor !== 'CONVENIO'">
      <v-autocomplete
        v-model="filters.asesorId"
        :items="agentesVisiblesFiltro"
        item-title="nombre"
        item-value="id"
        :label="filters.tipoAsesor === 'ASESOR_COMERCIAL' ? 'Buscar comercial…' : filters.tipoAsesor === 'ASESOR_CONVENIO' ? 'Buscar asesor convenio…' : 'Buscar asesor…'"
        density="comfortable"
        variant="outlined"
        hide-details
        clearable
        :loading="asesoresLoading"
        :prepend-inner-icon="filters.tipoAsesor === 'ASESOR_CONVENIO' ? 'mdi-handshake' : 'mdi-account-tie'"
        auto-select-first
        @update:model-value="onFiltroAsesorChange"
      />
    </v-col>

    <!-- Convenios asignados al comercial seleccionado -->
    <v-col cols="12" md="6" v-if="filters.tipoAsesor === 'ASESOR_COMERCIAL'">
      <v-autocomplete
        v-model="filters.convenioId"
        :items="conveniosFiltroComercial"
        :item-title="etiquetaConvenio"
        :custom-filter="filtroConvenio"
        item-value="id"
        label="Convenio del comercial"
        density="comfortable"
        variant="outlined"
        hide-details
        clearable
        :loading="conveniosFiltroLoading"
        prepend-inner-icon="mdi-handshake"
        :disabled="!filters.asesorId"
        :placeholder="!filters.asesorId ? 'Selecciona primero un comercial' : 'Todos sus convenios'"
      />
    </v-col>
  </v-row>
</v-col>
            </v-row>

            <div class="d-flex justify-end mt-3 gap-2">
              <v-btn size="small" variant="text" @click="resetFilters">Limpiar filtros</v-btn>
              <v-btn color="primary" size="small" :loading="loading" @click="applyFilters">
                Aplicar
              </v-btn>
            </div>
          </v-card-text>
        </div>
      </v-expand-transition>

      <!-- ── PESTAÑAS ──────────────────────────────────────────── -->
      <v-tabs v-model="activeTab" density="comfortable" class="px-4 mt-1">
        <v-tab value="detalle">Detalle comisiones</v-tab>
        <v-tab value="metas">Metas mensuales</v-tab>
        <v-tab value="historial">Historial de Liquidaciones</v-tab>
      </v-tabs>

      <v-divider />

      <!-- ====== TAB DETALLE ====================================== -->
      <template v-if="activeTab === 'detalle'">

        <!-- Resumen KPI: tipo de captación y estado (mismo patrón visual que ReporteComisiones.vue) -->
        <v-card-text class="pt-4 pb-2 px-6">
          <div class="text-caption text-medium-emphasis mb-2">Por tipo de captación</div>
          <v-row dense class="mb-4">
            <v-col cols="12" sm="4">
              <v-card
                elevation="4"
                class="rounded-xl kpi-card kpi-clickable"
                :class="{ 'kpi-active': filters.tipoCaptacion === 'NUEVO_DIRECTO' }"
                color="primary"
                :variant="filters.tipoCaptacion === 'NUEVO_DIRECTO' ? 'flat' : 'tonal'"
                @click="filtrarPorTipoCaptacion('NUEVO_DIRECTO')"
              >
                <v-card-text class="text-center position-relative">
                  <v-icon v-if="filters.tipoCaptacion === 'NUEVO_DIRECTO'" size="18" class="kpi-active-check">mdi-check-circle</v-icon>
                  <div class="text-overline font-weight-bold">Nuevo Directo</div>
                  <div class="text-h5 font-weight-bold">{{ resumenPorTipo.nuevo_directo.cantidad }}</div>
                  <div class="text-subtitle-2 font-weight-medium mt-1">{{ formatCOP(resumenPorTipo.nuevo_directo.monto) }}</div>
                </v-card-text>
              </v-card>
            </v-col>
            <v-col cols="12" sm="4">
              <v-card
                elevation="4"
                class="rounded-xl kpi-card kpi-clickable"
                :class="{ 'kpi-active': filters.tipoCaptacion === 'CONVENIO' }"
                color="deep-purple"
                :variant="filters.tipoCaptacion === 'CONVENIO' ? 'flat' : 'tonal'"
                @click="filtrarPorTipoCaptacion('CONVENIO')"
              >
                <v-card-text class="text-center position-relative">
                  <v-icon v-if="filters.tipoCaptacion === 'CONVENIO'" size="18" class="kpi-active-check">mdi-check-circle</v-icon>
                  <div class="text-overline font-weight-bold">Convenio</div>
                  <div class="text-h5 font-weight-bold">{{ resumenPorTipo.convenio.cantidad }}</div>
                  <div class="text-subtitle-2 font-weight-medium mt-1">{{ formatCOP(resumenPorTipo.convenio.monto) }}</div>
                </v-card-text>
              </v-card>
            </v-col>
            <v-col cols="12" sm="4">
              <v-card elevation="4" class="rounded-xl kpi-card" color="grey-darken-1" variant="tonal">
                <v-card-text class="text-center">
                  <div class="text-overline font-weight-bold">Total General</div>
                  <div class="text-h5 font-weight-bold">{{ resumenPorTipo.total.cantidad }}</div>
                  <div class="text-subtitle-2 font-weight-medium mt-1">{{ formatCOP(resumenPorTipo.total.monto) }}</div>
                </v-card-text>
              </v-card>
            </v-col>
          </v-row>

          <v-row v-if="resumenPorDescuentos.total.cantidad" dense class="mb-4">
            <v-col cols="12">
              <v-card variant="tonal" class="rounded-xl">
                <v-card-title class="text-subtitle-2 pb-0">Descuentos aplicados por tipo</v-card-title>
                <v-card-text>
                  <v-table density="compact">
                    <thead>
                      <tr>
                        <th>Tipo de descuento</th>
                        <th class="text-right">Cantidad</th>
                        <th class="text-right">Monto total</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="d in resumenPorDescuentos.por_tipo" :key="d.descuento_id">
                        <td>{{ d.nombre }}</td>
                        <td class="text-right">{{ d.cantidad }}</td>
                        <td class="text-right">{{ formatCOP(d.monto) }}</td>
                      </tr>
                    </tbody>
                    <tfoot>
                      <tr class="font-weight-bold">
                        <td>Total</td>
                        <td class="text-right">{{ resumenPorDescuentos.total.cantidad }}</td>
                        <td class="text-right">{{ formatCOP(resumenPorDescuentos.total.monto) }}</td>
                      </tr>
                    </tfoot>
                  </v-table>
                </v-card-text>
              </v-card>
            </v-col>
          </v-row>

          <div class="text-caption text-medium-emphasis mb-2">Por estado</div>

          <v-card elevation="6" class="rounded-xl kpi-card mb-4" color="teal-darken-1" variant="tonal">
            <v-card-text class="text-center">
              <div class="text-overline font-weight-bold">Total generado en el período (sin anular)</div>
              <div class="text-h4 font-weight-bold">{{ formatCOP(totalGeneradoSinAnuladas.monto) }}</div>
              <div class="text-subtitle-2 font-weight-medium mt-1">
                {{ totalGeneradoSinAnuladas.cantidad }} comisiones (pendiente + aprobada + pagada)
              </div>
            </v-card-text>
          </v-card>

          <v-row dense>
            <v-col cols="12" sm="6" md="3">
              <v-card elevation="4" class="rounded-xl kpi-card kpi-clickable" color="warning" variant="tonal" @click="filtrarPorEstadoComision('PENDIENTE')">
                <v-card-text class="text-center">
                  <v-icon size="28" color="warning" class="mb-1">mdi-clock-outline</v-icon>
                  <div class="text-overline font-weight-bold">Pendiente</div>
                  <div class="text-h5 font-weight-bold">{{ resumenPorEstadoComisiones.PENDIENTE.cantidad }}</div>
                  <div class="text-subtitle-2 font-weight-medium mt-1">{{ formatCOP(resumenPorEstadoComisiones.PENDIENTE.monto) }}</div>
                </v-card-text>
              </v-card>
            </v-col>
            <v-col cols="12" sm="6" md="3">
              <v-card elevation="4" class="rounded-xl kpi-card kpi-clickable" color="info" variant="tonal" @click="filtrarPorEstadoComision('APROBADA')">
                <v-card-text class="text-center">
                  <v-icon size="28" color="info" class="mb-1">mdi-check-circle-outline</v-icon>
                  <div class="text-overline font-weight-bold">Aprobada</div>
                  <div class="text-h5 font-weight-bold">{{ resumenPorEstadoComisiones.APROBADA.cantidad }}</div>
                  <div class="text-subtitle-2 font-weight-medium mt-1">{{ formatCOP(resumenPorEstadoComisiones.APROBADA.monto) }}</div>
                </v-card-text>
              </v-card>
            </v-col>
            <v-col cols="12" sm="6" md="3">
              <v-card elevation="4" class="rounded-xl kpi-card kpi-clickable" color="success" variant="tonal" @click="filtrarPorEstadoComision('PAGADA')">
                <v-card-text class="text-center">
                  <v-icon size="28" color="success" class="mb-1">mdi-cash-check</v-icon>
                  <div class="text-overline font-weight-bold">Pagada</div>
                  <div class="text-h5 font-weight-bold">{{ resumenPorEstadoComisiones.PAGADA.cantidad }}</div>
                  <div class="text-subtitle-2 font-weight-medium mt-1">{{ formatCOP(resumenPorEstadoComisiones.PAGADA.monto) }}</div>
                </v-card-text>
              </v-card>
            </v-col>
            <v-col cols="12" sm="6" md="3">
              <v-card elevation="4" class="rounded-xl kpi-card kpi-clickable" color="error" variant="tonal" @click="filtrarPorEstadoComision('ANULADA')">
                <v-card-text class="text-center">
                  <v-icon size="28" color="error" class="mb-1">mdi-close-circle-outline</v-icon>
                  <div class="text-overline font-weight-bold">Anulada</div>
                  <div class="text-h5 font-weight-bold">{{ resumenPorEstadoComisiones.ANULADA.cantidad }}</div>
                  <div class="text-subtitle-2 font-weight-medium mt-1">{{ formatCOP(resumenPorEstadoComisiones.ANULADA.monto) }}</div>
                </v-card-text>
              </v-card>
            </v-col>
          </v-row>
        </v-card-text>

        <v-divider />

        <!-- Tabs de tipo (no TODOS): lista expandible por asesor/convenio -->
        <template v-if="filters.tipoAsesor">
          <v-card-text class="pt-4 pb-2 px-6">
            <div v-if="resumenPorAsesorLoading" class="text-center py-6">
              <v-progress-circular indeterminate color="primary" />
            </div>
            <v-alert v-else-if="!asesoresAgrupados.length" type="info" variant="tonal">
              No hay comisiones pendientes o aprobadas para este filtro.
            </v-alert>
            <v-expansion-panels v-else v-model="panelAbierto" variant="accordion">
              <v-expansion-panel
                v-for="item in asesoresAgrupados"
                :key="panelKey(item)"
                :value="panelKey(item)"
              >
                <v-expansion-panel-title>
                  <div class="d-flex flex-column" style="width:100%">
                    <div class="d-flex align-center gap-2">
                      <v-icon size="20">mdi-account-circle</v-icon>
                      <span class="font-weight-bold">{{ nombreItem(item) }}</span>
                    </div>
                    <div class="text-caption text-medium-emphasis mt-1">
                      <span v-if="item.pendientes > 0">{{ item.pendientes }} pendientes ({{ formatCOP(item.total_pendiente) }})</span>
                      <span v-if="item.pendientes > 0 && item.aprobadas > 0"> · </span>
                      <span v-if="item.aprobadas > 0">{{ item.aprobadas }} aprobadas ({{ formatCOP(item.total_aprobada) }})</span>
                    </div>
                  </div>
                  <template #actions>
                    <div class="d-flex align-center gap-3" @click.stop>
                      <span class="text-body-2 font-weight-bold">Por pagar: {{ formatCOP(item.total_por_pagar) }}</span>
                      <v-btn
                        size="small"
                        color="success"
                        variant="elevated"
                        prepend-icon="mdi-cash-multiple"
                        :disabled="panelAbierto === panelKey(item) && panelDetalle.truncado"
                        @click="pagarTodasDelPanel(item)"
                      >
                        Pagar todas
                      </v-btn>
                    </div>
                  </template>
                </v-expansion-panel-title>

                <v-expansion-panel-text>
                  <div v-if="panelDetalle.loading" class="text-center py-4">
                    <v-progress-circular indeterminate color="primary" size="24" />
                  </div>
                  <template v-else>
                    <v-expand-transition>
                      <div v-if="panelSeleccionIds.length > 0" class="mb-3">
                        <v-card variant="tonal" color="primary" class="rounded-lg px-4 py-2">
                          <div class="d-flex align-center flex-wrap gap-3">
                            <span class="font-weight-medium">
                              {{ panelSeleccionIds.length }} seleccionadas — {{ formatCOP(panelSeleccionTotal) }}
                            </span>
                            <v-spacer />
                            <v-btn v-if="panelPuedeAprobar" size="small" color="info" variant="elevated" @click="panelConfirmarAprobar(item)">
                              Aprobar
                            </v-btn>
                            <v-btn v-if="panelPuedePagar" size="small" color="success" variant="elevated" @click="panelConfirmarPagar(item)">
                              Pagar
                            </v-btn>
                            <v-btn size="small" variant="text" icon="mdi-close" @click="panelSeleccionIds = []" />
                          </div>
                        </v-card>
                      </div>
                    </v-expand-transition>

                    <v-alert
                      v-if="panelDetalle.truncado"
                      type="warning"
                      variant="tonal"
                      density="compact"
                      class="mb-3"
                    >
                      Se muestran las primeras {{ panelDetalle.rows.length }} comisiones de {{ panelDetalle.totalReal }} totales —
                      usa filtros más específicos (fechas, estado) para ver el resto. "Pagar todas" está bloqueado mientras esto ocurra.
                    </v-alert>

                    <div class="scroll-content">
                    <v-data-table
                      :headers="headers"
                      :items="panelDetalle.rows"
                      item-key="id"
                      item-selectable="_selectable"
                      v-model="panelSeleccionIds"
                      show-select
                      return-object
                      density="compact"
                    >
                      <template #item.estado="{ item }">
                        <v-chip :color="estadoColor(item.estado)" size="small" variant="flat">
                          {{ item.estado }}
                        </v-chip>
                      </template>

                      <template #item.tipo_vehiculo="{ item }">
                        <v-chip
                          v-if="item.tipo_vehiculo"
                          size="x-small"
                          :color="item.tipo_vehiculo === 'MOTO' ? 'deep-purple' : 'teal'"
                          variant="tonal"
                          :prepend-icon="item.tipo_vehiculo === 'MOTO' ? 'mdi-motorbike' : 'mdi-car'"
                        >
                          {{ item.tipo_vehiculo === 'MOTO' ? 'Moto' : 'Vehículo' }}
                        </v-chip>
                        <span v-else class="text-medium-emphasis text-caption">—</span>
                      </template>

                      <template #item.calculo="{ item }">
                        <div class="celda-calculo" data-test="celda-calculo">
                          <v-chip v-if="item.caso_texto" size="x-small" variant="tonal" color="primary">
                            {{ item.caso_texto }}
                          </v-chip>
                          <v-tooltip v-if="item.regla_aplicada" location="top" max-width="420">
                            <template #activator="{ props: tip }">
                              <div v-bind="tip" class="text-caption text-medium-emphasis regla-corta">
                                {{ item.regla_aplicada }}
                              </div>
                            </template>
                            {{ item.regla_aplicada }}
                          </v-tooltip>
                          <div v-else class="text-caption text-medium-emphasis">Sin regla guardada</div>
                        </div>
                      </template>
                      <template #item.tipo_cliente="{ item }">
                        <v-chip size="x-small" :color="tipoClienteColor(item.turno)" variant="tonal">
                          {{ tipoClienteLabel(item.turno) }}
                        </v-chip>
                      </template>

                      <template #item.turno="{ item }">
                        <div class="d-flex flex-column">
                          <span>
                            Turno #{{ item.turno?.numero_global || item.turno?.numero || item.turno?.id || '—' }}
                          </span>
                          <span class="text-caption text-medium-emphasis">
                            {{ item.turno?.placa || '—' }} ·
                            {{ item.turno?.servicio?.nombre || item.turno?.servicio?.codigo || '—' }}
                          </span>
                        </div>
                      </template>

                      <template #item.descuento="{ item }">
                        <template v-if="item.descuento">
                          <v-chip size="x-small" color="orange-darken-2" variant="tonal" prepend-icon="mdi-tag-check" class="descuento-chip">
                            {{ item.descuento.nombre }}
                          </v-chip>
                          <div class="text-caption text-medium-emphasis mt-1">
                            <v-icon size="12" class="mr-1">
                              {{ item.descuento_origen === 'dateo' ? 'mdi-calendar-check' : 'mdi-cash-register' }}
                            </v-icon>
                            {{ item.descuento_origen === 'dateo' ? 'Pre-marcado' : 'En caja' }}
                          </div>
                        </template>
                        <span v-else class="text-medium-emphasis text-caption">—</span>
                      </template>

                      <template #item.descuento_caja="{ item }">
                        <template v-if="item.descuento_codigo_aplicado">
                          <v-chip size="x-small" color="purple-darken-1" variant="tonal" prepend-icon="mdi-cash-register" class="descuento-chip">
                            {{ item.descuento_codigo_aplicado }}
                            <template v-if="item.descuento_monto_aplicado">
                              · {{ formatCOP(item.descuento_monto_aplicado) }}
                            </template>
                          </v-chip>
                          <v-tooltip v-if="item.descuento_observacion_caja" :text="item.descuento_observacion_caja" location="top">
                            <template #activator="{ props }">
                              <v-icon v-bind="props" size="14" color="medium-emphasis" class="mt-1">mdi-information-outline</v-icon>
                            </template>
                          </v-tooltip>
                        </template>
                        <span v-else class="text-medium-emphasis text-caption">—</span>
                      </template>

                      <template #item.valor_unitario="{ item }">
                        {{ formatCOP(Number(item.monto_asesor ?? item.valor_unitario ?? 0)) }}
                      </template>

                      <template #item.valor_cliente="{ item }">
                        {{ formatCOP(Number(item.monto_convenio ?? item.valor_cliente ?? 0)) }}
                      </template>

                      <template #item.valor_total="{ item }">
                        <strong>{{ formatCOP(calcTotalItem(item)) }}</strong>
                      </template>

                      <template #item.asesor="{ item }"><span class="cell-wrap">{{ item.asesor?.nombre || '—' }}</span></template>
                      <template #item.convenio="{ item }"><span class="cell-wrap">{{ etiquetaConvenio(item.convenio) || '—' }}</span></template>
                      <template #item.generado_at="{ item }">{{ formatDate(item.generado_at) }}</template>

                      <template #item.rep_general="{ item }">
                        <v-chip
                          v-if="item.turno?.rep_general_verificado"
                          size="x-small"
                          color="success"
                          variant="tonal"
                          prepend-icon="mdi-check-circle"
                        >
                          Verificado
                        </v-chip>
                        <v-chip
                          v-else
                          size="x-small"
                          color="warning"
                          variant="tonal"
                          prepend-icon="mdi-clock-outline"
                        >
                          Sin Rep
                        </v-chip>
                      </template>

                      <template #item.acciones="{ item }">
                        <div class="d-flex acciones-cell">
                          <v-btn size="x-small" density="compact" variant="text" icon="mdi-eye" @click="verDetalle(item)" />
                          <v-btn
                            v-if="item.turno?.servicio?.codigo === 'RTM'"
                            size="x-small" density="compact" variant="text" color="info"
                            icon="mdi-clipboard-text-clock"
                            title="Ver detalle turno"
                            @click="abrirDetalleTurno(item.turno.id)"
                          />
                          <v-btn
                            v-if="item.estado === 'PENDIENTE'"
                            size="x-small" density="compact" variant="text" color="primary"
                            icon="mdi-pencil"
                            @click="abrirEditar(item)"
                          />
                          <v-btn
                            v-if="item.estado === 'PENDIENTE'"
                            size="x-small" density="compact" variant="text" color="warning"
                            icon="mdi-check-decagram"
                            @click="confirmAprobar(item.id)"
                          />
                          <v-btn
                            v-if="item.estado === 'APROBADA'"
                            size="x-small" density="compact" variant="text" color="success"
                            icon="mdi-cash-multiple"
                            @click="confirmPagar(item.id)"
                          />
                          <v-btn
                            v-if="item.estado === 'PENDIENTE' || item.estado === 'APROBADA'"
                            size="x-small" density="compact" variant="text" color="error"
                            icon="mdi-cancel"
                            @click="confirmAnular(item.id)"
                          />
                        </div>
                      </template>
                    </v-data-table>
                    </div>

                    <v-alert v-if="!panelDetalle.rows.length" type="info" variant="tonal" density="compact" class="mt-3">
                      Este asesor no tiene comisiones registradas.
                    </v-alert>
                  </template>
                </v-expansion-panel-text>
              </v-expansion-panel>
            </v-expansion-panels>
          </v-card-text>
        </template>

        <!-- Tab TODOS: comportamiento original sin cambios -->
        <template v-else>
          <!-- Resumen de página -->
          <v-card-text class="pt-4 pb-2 px-6">
            <div class="d-flex flex-wrap gap-3 align-center">
              <v-chip variant="tonal" size="large">
                Total página: <strong class="ms-1">{{ formatCOP(totalPagina) }}</strong>
              </v-chip>
              <v-chip v-if="pendientesPagina > 0" variant="tonal" size="large" color="warning">
                Pendientes: <strong class="ms-1">{{ pendientesPagina }}</strong>
              </v-chip>
              <v-chip v-if="pagadasPagina > 0" variant="tonal" size="large" color="success">
                Pagadas: <strong class="ms-1">{{ pagadasPagina }}</strong>
              </v-chip>
              <v-chip v-if="filters.descuentoCodigo" variant="outlined" size="small" color="orange">
                <v-icon start size="12">mdi-tag</v-icon>
                Descuento: {{ filters.descuentoCodigo }}
              </v-chip>
            </div>
          </v-card-text>

          <!-- ── BARRA DE ACCIONES BULK ── -->
          <v-expand-transition>
            <div v-if="selectedIds.length > 0" class="px-6 pb-3">
              <v-card variant="tonal" color="primary" class="rounded-lg px-4 py-3">
                <div class="d-flex align-center flex-wrap gap-3">
                  <v-icon color="primary">mdi-checkbox-multiple-marked</v-icon>
                  <span class="font-weight-medium">
                    {{ selectedIds.length }} comisión{{ selectedIds.length !== 1 ? 'es' : '' }} seleccionada{{ selectedIds.length !== 1 ? 's' : '' }}
                    &nbsp;|&nbsp; Total:
                    <strong>{{ formatCOP(totalSeleccionado) }}</strong>
                  </span>

                  <v-spacer />

                  <v-btn
                    v-if="canAprobarSelected"
                    size="small"
                    color="info"
                    variant="elevated"
                    prepend-icon="mdi-check-decagram"
                    @click="confirmBulkAprobar"
                  >
                    Aprobar seleccionadas
                  </v-btn>

                  <v-btn
                    v-if="canPagarSelected"
                    size="small"
                    color="success"
                    variant="elevated"
                    prepend-icon="mdi-cash-multiple"
                    @click="confirmBulkPagar"
                  >
                    Pagar seleccionadas
                  </v-btn>

                  <!-- 🆕 Generar comprobante (guarda en backend) -->
                  <v-btn
                    size="small"
                    color="orange"
                    variant="elevated"
                    prepend-icon="mdi-file-document-plus"
                    @click="abrirConfirmacionComprobante"
                  >
                    Generar comprobante
                  </v-btn>

                  <v-btn
                    size="small"
                    variant="text"
                    @click="selectedIds = []"
                    icon="mdi-close"
                  />
                </div>
              </v-card>
            </div>
          </v-expand-transition>

          <!-- ── TABLA ──────────────────────────────────────────── -->
          <div class="scroll-wrapper" ref="scrollWrapper">
            <div class="scroll-top" ref="scrollTop">
              <div :style="{ width: innerWidth + 'px', height: '1px' }"></div>
            </div>
            <div class="scroll-content" ref="scrollContent" @scroll="syncScroll('content')">
          <v-data-table-server
            class="px-4 pb-4"
            density="compact"
            :headers="headers"
            :items="filteredRows"
            :items-length="totalItems"
            v-model:page="page"
            v-model:items-per-page="itemsPerPage"
            :loading="loading"
            :sort-by="sortBy"
            @update:options="loadItems"
            item-value="id"
            item-selectable="_selectable"
            v-model="selectedIds"
            show-select
            return-object
          >
            <template #item.estado="{ item }">
              <v-chip :color="estadoColor(item.estado)" size="small" variant="flat">
                {{ item.estado }}
              </v-chip>
              <div v-if="item.ticket_origen?.marca" class="mt-1">
                <MarcaTicketComision :origen="item.ticket_origen" />
              </div>
              <div v-if="item.ajuste_edicion_factura" class="mt-1">
                <MarcaAjusteFactura :ajuste="item.ajuste_edicion_factura" />
              </div>
            </template>

            <template #item.tipo_vehiculo="{ item }">
              <v-chip
                v-if="item.tipo_vehiculo"
                size="x-small"
                :color="item.tipo_vehiculo === 'MOTO' ? 'deep-purple' : 'teal'"
                variant="tonal"
                :prepend-icon="item.tipo_vehiculo === 'MOTO' ? 'mdi-motorbike' : 'mdi-car'"
              >
                {{ item.tipo_vehiculo === 'MOTO' ? 'Moto' : 'Vehículo' }}
              </v-chip>
              <span v-else class="text-medium-emphasis text-caption">—</span>
            </template>

            <template #item.calculo="{ item }">
              <div class="celda-calculo" data-test="celda-calculo">
                <v-chip v-if="item.caso_texto" size="x-small" variant="tonal" color="primary">
                  {{ item.caso_texto }}
                </v-chip>
                <v-tooltip v-if="item.regla_aplicada" location="top" max-width="420">
                  <template #activator="{ props: tip }">
                    <div v-bind="tip" class="text-caption text-medium-emphasis regla-corta">
                      {{ item.regla_aplicada }}
                    </div>
                  </template>
                  {{ item.regla_aplicada }}
                </v-tooltip>
                <div v-else class="text-caption text-medium-emphasis">Sin regla guardada</div>
              </div>
            </template>
            <template #item.tipo_cliente="{ item }">
              <v-chip size="x-small" :color="tipoClienteColor(item.turno)" variant="tonal">
                {{ tipoClienteLabel(item.turno) }}
              </v-chip>
            </template>
            <template #item.turno="{ item }">
              <div class="d-flex flex-column">
                <span>
                  Turno #{{ item.turno?.numero_global || item.turno?.numero || item.turno?.id || '—' }}
                </span>
                <span class="text-caption text-medium-emphasis">
                  {{ item.turno?.placa || '—' }} ·
                  {{ item.turno?.servicio?.nombre || item.turno?.servicio?.codigo || '—' }}
                </span>
              </div>
            </template>

            <template #item.descuento="{ item }">
              <template v-if="item.descuento">
                <v-chip size="x-small" color="orange-darken-2" variant="tonal" prepend-icon="mdi-tag-check" class="descuento-chip">
                  {{ item.descuento.nombre }}
                </v-chip>
                <div class="text-caption text-medium-emphasis mt-1">
                  <v-icon size="12" class="mr-1">
                    {{ item.descuento_origen === 'dateo' ? 'mdi-calendar-check' : 'mdi-cash-register' }}
                  </v-icon>
                  {{ item.descuento_origen === 'dateo' ? 'Pre-marcado' : 'En caja' }}
                </div>
              </template>
              <span v-else class="text-medium-emphasis text-caption">—</span>
            </template>

            <template #item.descuento_caja="{ item }">
              <template v-if="item.descuento_codigo_aplicado">
                <v-chip size="x-small" color="purple-darken-1" variant="tonal" prepend-icon="mdi-cash-register" class="descuento-chip">
                  {{ item.descuento_codigo_aplicado }}
                  <template v-if="item.descuento_monto_aplicado">
                    · {{ formatCOP(item.descuento_monto_aplicado) }}
                  </template>
                </v-chip>
                <v-tooltip v-if="item.descuento_observacion_caja" :text="item.descuento_observacion_caja" location="top">
                  <template #activator="{ props }">
                    <v-icon v-bind="props" size="14" color="medium-emphasis" class="mt-1">mdi-information-outline</v-icon>
                  </template>
                </v-tooltip>
              </template>
              <span v-else class="text-medium-emphasis text-caption">—</span>
            </template>

            <template #item.valor_unitario="{ item }">
              {{ formatCOP(Number(item.monto_asesor ?? item.valor_unitario ?? 0)) }}
            </template>

            <template #item.valor_cliente="{ item }">
              {{ formatCOP(Number(item.monto_convenio ?? item.valor_cliente ?? 0)) }}
            </template>

            <template #item.valor_total="{ item }">
              <strong>{{ formatCOP(calcTotalItem(item)) }}</strong>
            </template>

            <template #item.asesor="{ item }"><span class="cell-wrap">{{ item.asesor?.nombre || '—' }}</span></template>
            <template #item.convenio="{ item }"><span class="cell-wrap">{{ etiquetaConvenio(item.convenio) || '—' }}</span></template>
            <template #item.generado_at="{ item }">{{ formatDate(item.generado_at) }}</template>
            <template #item.rep_general="{ item }">
              <v-chip
               v-if="item.turno?.rep_general_verificado"
                size="x-small"
                color="success"
                variant="tonal"
                prepend-icon="mdi-check-circle"
              >
                Verificado
              </v-chip>
              <v-chip
                v-else
                size="x-small"
                color="warning"
                variant="tonal"
                prepend-icon="mdi-clock-outline"
              >
                Sin Rep
              </v-chip>
            </template>

            <template #item.acciones="{ item }">
    <div class="d-flex acciones-cell">
      <v-btn size="x-small" density="compact" variant="text" icon="mdi-eye" @click="verDetalle(item)" />
      <v-btn
        v-if="item.turno?.servicio?.codigo === 'RTM'"
        size="x-small" density="compact" variant="text" color="info"
        icon="mdi-clipboard-text-clock"
        title="Ver detalle turno"
        @click="abrirDetalleTurno(item.turno.id)"
      />
      <v-btn
        v-if="item.estado === 'PENDIENTE'"
        size="x-small" density="compact" variant="text" color="primary"
        icon="mdi-pencil"
        @click="abrirEditar(item)"
      />
      <v-btn
        v-if="item.estado === 'PENDIENTE'"
        size="x-small" density="compact" variant="text" color="warning"
                  icon="mdi-check-decagram"
                  @click="confirmAprobar(item.id)"
                />
                <v-btn
                  v-if="item.estado === 'APROBADA'"
                  size="x-small" density="compact" variant="text" color="success"
                  icon="mdi-cash-multiple"
                  @click="confirmPagar(item.id)"
                />
                <v-btn
                  v-if="item.estado === 'PENDIENTE' || item.estado === 'APROBADA'"
                  size="x-small" density="compact" variant="text" color="error"
                  icon="mdi-cancel"
                  @click="confirmAnular(item.id)"
                />
              </div>
            </template>
          </v-data-table-server>
            </div>
          </div>
        </template>
      </template>

      <!-- ====== TAB METAS ======================================== -->
      <template v-else-if="activeTab === 'metas'">
        <v-card-text class="pt-5">
          <div class="mb-4 text-subtitle-1 font-weight-medium">
            Metas mensuales de RTM por asesor
          </div>
          <v-row dense class="mb-2">
            <v-col cols="12" md="4">
              <v-text-field
                v-model.number="valorRtmMoto"
                label="Valor RTM Motos" prefix="$"
                variant="outlined" density="comfortable" type="number" hide-details
              />
            </v-col>
            <v-col cols="12" md="4">
              <v-text-field
                v-model.number="valorRtmVehiculo"
                label="Valor RTM Vehículos" prefix="$"
                variant="outlined" density="comfortable" type="number" hide-details
              />
            </v-col>
            <v-col cols="12" md="4" class="d-flex align-center">
              <div class="text-caption text-medium-emphasis">
                Valores usados para estimar la facturación RTM y la comisión de meta mensual.
              </div>
            </v-col>
          </v-row>
        </v-card-text>

        <v-data-table
          class="px-4 pb-4"
          :headers="metaHeaders"
          :items="metaRows"
          :loading="metaLoading"
          item-key="asesor_id"
        >
          <template #item.asesor="{ item }">{{ item.asesor_nombre }}</template>
          <template #item.rtm_motos="{ item }">{{ item.rtm_motos || 0 }}</template>
          <template #item.rtm_vehiculos="{ item }">{{ item.rtm_vehiculos || 0 }}</template>
          <template #item.total_rtm="{ item }">{{ calcTotalRtm(item) }}</template>
          <template #item.meta_rtm="{ item }">
            <span v-if="getMetaDinero(item) !== null">{{ formatCOP(getMetaDinero(item) ?? 0) }}</span>
            <span v-else class="text-medium-emphasis">{{ SIN_META_DEFINIDA }}</span>
          </template>
          <template #item.avance="{ item }">
            <span v-if="(getMetaDinero(item) ?? 0) > 0">{{ calcAvance(item).toFixed(1) }}%</span>
            <span v-else>—</span>
          </template>
          <template #item.faltante="{ item }">
            <span v-if="(getMetaDinero(item) ?? 0) > 0">{{ formatCOP(calcFaltante(item)) }}</span>
            <span v-else>—</span>
          </template>
          <template #item.porcentaje_comision_meta="{ item }">
            {{ item.porcentaje_comision_meta ?? 0 }}%
          </template>
          <template #item.comision_estimada="{ item }">
            {{ formatCOP(calcComisionMeta(item)) }}
          </template>
        </v-data-table>
      </template>

      <!-- ====== TAB HISTORIAL DE LIQUIDACIONES ==================== -->
      <template v-else-if="activeTab === 'historial'">
        <v-card-text class="pt-5">
          <div class="d-flex align-center justify-space-between flex-wrap gap-2 mb-4">
            <div class="text-subtitle-1 font-weight-medium">
              Eventos de liquidación (pagos ejecutados)
            </div>
            <v-btn
              size="small"
              variant="tonal"
              color="success"
              prepend-icon="mdi-file-excel"
              :loading="historialExportLoading"
              :disabled="!historial.total"
              @click="descargarExcelHistorial"
            >
              Descargar Excel
            </v-btn>
          </div>

          <v-table density="compact" class="mb-2">
            <thead>
              <tr>
                <th style="width:36px"></th>
                <th>Fecha</th>
                <th>Origen</th>
                <th>Periodo</th>
                <th class="text-right">Monto total</th>
                <th class="text-right">Comisiones</th>
                <th>Usuario</th>
              </tr>
            </thead>
            <tbody>
              <template v-for="ev in historial.items" :key="ev.id">
                <tr style="cursor:pointer" @click="toggleHistorialExpand(ev.id)">
                  <td>
                    <v-icon size="18">{{ historialExpandido === ev.id ? 'mdi-chevron-up' : 'mdi-chevron-down' }}</v-icon>
                  </td>
                  <td>{{ ev.fecha_evento }}</td>
                  <td>
                    <v-chip size="x-small" :color="ORIGEN_COLORS[ev.tipo_origen]" variant="tonal">
                      {{ ORIGEN_LABELS[ev.tipo_origen] }}
                    </v-chip>
                  </td>
                  <td>{{ ev.tipo_periodo ?? '—' }}</td>
                  <td class="text-right">{{ formatCOP(ev.monto_total) }}</td>
                  <td class="text-right">{{ ev.cantidad_comisiones }}</td>
                  <td>{{ ev.usuario ?? '—' }}</td>
                </tr>
                <tr v-if="historialExpandido === ev.id">
                  <td colspan="7" class="pa-0">
                    <div class="pa-4" style="background:rgba(128,128,128,0.08)">
                      <div v-if="historialDetalleLoading" class="text-center py-4">
                        <v-progress-circular indeterminate color="primary" size="24" />
                      </div>
                      <v-table v-else density="compact">
                        <thead>
                          <tr>
                            <th>Comisión</th>
                            <th>Asesor</th>
                            <th>Convenio</th>
                            <th>Vehículo</th>
                            <th>Fecha</th>
                            <th class="text-right">Monto</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr v-for="d in historialDetalle" :key="d.comision_id">
                            <td>#{{ d.comision_id }}</td>
                            <td>{{ d.asesor_nombre ?? '—' }}</td>
                            <td>{{ d.convenio_nombre ?? '—' }}</td>
                            <td>{{ d.tipo_vehiculo ?? '—' }}</td>
                            <td>{{ String(d.fecha_calculo).slice(0, 10) }}</td>
                            <td class="text-right">{{ formatCOP(d.monto) }}</td>
                          </tr>
                          <tr v-if="!historialDetalle.length">
                            <td colspan="6" class="text-center text-medium-emphasis">Sin comisiones en este evento</td>
                          </tr>
                        </tbody>
                      </v-table>
                    </div>
                  </td>
                </tr>
              </template>
              <tr v-if="!historial.items.length && !historial.loading">
                <td colspan="7" class="text-center text-medium-emphasis">Sin liquidaciones registradas</td>
              </tr>
              <tr v-if="historial.loading">
                <td colspan="7" class="text-center py-4"><v-progress-circular indeterminate color="primary" size="24" /></td>
              </tr>
            </tbody>
          </v-table>

          <div class="d-flex align-center justify-space-between mb-6">
            <div class="text-caption text-medium-emphasis">{{ historial.total }} evento(s)</div>
            <div class="d-flex align-center gap-2">
              <v-btn size="small" variant="text" :disabled="historial.page <= 1" @click="cambiarPaginaHistorial(-1)">Anterior</v-btn>
              <span class="text-caption">Página {{ historial.page }}</span>
              <v-btn size="small" variant="text" :disabled="historial.items.length < historial.perPage" @click="cambiarPaginaHistorial(1)">Siguiente</v-btn>
            </div>
          </div>

          <v-divider class="mb-6" />

          <div class="d-flex align-center justify-space-between flex-wrap gap-2 mb-4">
            <div class="text-subtitle-1 font-weight-medium">
              Trazabilidad histórica RTM (solo comisiones PAGADAS)
            </div>
            <v-btn
              v-if="trazabilidad.data"
              size="small"
              variant="tonal"
              color="success"
              prepend-icon="mdi-file-excel"
              :loading="trazabilidadExcelLoading"
              @click="descargarExcelTrazabilidad"
            >
              Descargar Excel
            </v-btn>
          </div>
          <div class="d-flex align-center gap-1 mb-4" style="flex-wrap:wrap">
            <v-btn
              size="small"
              :color="trazabilidadFiltroRapido === 'DIARIO' ? 'primary' : undefined"
              :variant="trazabilidadFiltroRapido === 'DIARIO' ? 'flat' : 'outlined'"
              @click="aplicarFiltroRapidoTrazabilidad('DIARIO')"
            >
              Diario
            </v-btn>

            <v-menu v-model="trazabilidadMenuSemanal" :close-on-content-click="true">
              <template #activator="{ props: menuProps }">
                <v-btn
                  v-bind="menuProps"
                  size="small"
                  append-icon="mdi-menu-down"
                  :color="trazabilidadFiltroRapido === 'SEMANAL' ? 'primary' : undefined"
                  :variant="trazabilidadFiltroRapido === 'SEMANAL' ? 'flat' : 'outlined'"
                  @click="onClickBotonConMenuTrazabilidad('SEMANAL')"
                >
                  Semanal
                </v-btn>
              </template>
              <v-list density="compact" min-width="200">
                <v-list-item
                  v-for="op in trazabilidadOpcionesSemanales"
                  :key="op.desde"
                  :active="op.desde === trazabilidadDesde && op.hasta === trazabilidadHasta"
                  color="primary"
                  @click="seleccionarRangoRapidoTrazabilidad('SEMANAL', op)"
                >
                  <v-list-item-title>{{ op.label }}</v-list-item-title>
                </v-list-item>
              </v-list>
            </v-menu>

            <v-menu v-model="trazabilidadMenuQuincenal" :close-on-content-click="true">
              <template #activator="{ props: menuProps }">
                <v-btn
                  v-bind="menuProps"
                  size="small"
                  append-icon="mdi-menu-down"
                  :color="trazabilidadFiltroRapido === 'QUINCENAL' ? 'primary' : undefined"
                  :variant="trazabilidadFiltroRapido === 'QUINCENAL' ? 'flat' : 'outlined'"
                  @click="onClickBotonConMenuTrazabilidad('QUINCENAL')"
                >
                  Quincenal
                </v-btn>
              </template>
              <v-list density="compact" min-width="200">
                <v-list-item
                  v-for="op in trazabilidadOpcionesQuincenales"
                  :key="op.desde"
                  :active="op.desde === trazabilidadDesde && op.hasta === trazabilidadHasta"
                  color="primary"
                  @click="seleccionarRangoRapidoTrazabilidad('QUINCENAL', op)"
                >
                  <v-list-item-title>{{ op.label }}</v-list-item-title>
                </v-list-item>
              </v-list>
            </v-menu>

            <v-menu v-model="trazabilidadMenuMensual" :close-on-content-click="true">
              <template #activator="{ props: menuProps }">
                <v-btn
                  v-bind="menuProps"
                  size="small"
                  append-icon="mdi-menu-down"
                  :color="trazabilidadFiltroRapido === 'MENSUAL' ? 'primary' : undefined"
                  :variant="trazabilidadFiltroRapido === 'MENSUAL' ? 'flat' : 'outlined'"
                  @click="onClickBotonMensualTrazabilidad()"
                >
                  Mensual
                </v-btn>
              </template>
              <v-list density="compact" min-width="180" max-height="320" style="overflow-y:auto">
                <v-list-item
                  v-for="op in trazabilidadOpcionesMensuales"
                  :key="op.desde"
                  :active="op.desde === trazabilidadDesde && op.hasta === trazabilidadHasta"
                  color="primary"
                  @click="seleccionarRangoRapidoTrazabilidad('MENSUAL', op)"
                >
                  <v-list-item-title>{{ op.label }}</v-list-item-title>
                </v-list-item>
              </v-list>
            </v-menu>
          </div>

          <div v-if="trazabilidad.loading" class="text-center py-10">
            <v-progress-circular indeterminate color="primary" size="40" />
          </div>
          <template v-else-if="trazabilidad.data">
            <v-card variant="tonal" color="deep-purple" class="rounded-xl mb-4">
              <v-card-text class="text-center">
                <div class="text-overline font-weight-bold">
                  Total pagado RTM ({{ trazabilidad.data.fecha_inicio }} a {{ trazabilidad.data.fecha_fin }})
                </div>
                <div class="text-h4 font-weight-bold">{{ formatCOP(trazabilidad.data.resumen.total_monto) }}</div>
                <div class="text-subtitle-2 font-weight-medium mt-1">
                  {{ trazabilidad.data.resumen.total_comisiones }} comisiones PAGADAS
                </div>
              </v-card-text>
            </v-card>

            <!--
              "Por canal" = facturación REAL generada (facturacion_tickets),
              SIN filtrar por estado de comisión — incluye Fachada/Tele/Redes,
              que no tienen fila en comisiones. Las 3 secciones de abajo son
              lo YA PAGADO en comisiones (filtrado a estado PAGADA), una
              fuente distinta — por eso las etiquetas dicen "generado" vs
              "pagado" para no confundirlas.
            -->
            <div class="text-caption text-medium-emphasis mb-2">
              Por canal de captación (total <strong>generado</strong>, todos los estados)
            </div>
            <AvisoCanal :aviso="trazabilidad.data.aviso_canal" />
            <v-table density="compact" class="mb-4">
              <thead>
                <tr><th>Canal</th><th class="text-right">Turnos</th><th class="text-right">Monto</th><th class="text-right">%</th></tr>
              </thead>
              <tbody>
                <tr v-for="c in trazabilidad.data.por_canal" :key="c.canal">
                  <td :class="claseFilaCanal(c)">
                    {{ nombreCanalReporte(c) }}
                    <span v-if="c.es_informativa" class="text-caption">{{ notaFilaCanal(c) }}</span>
                  </td>
                  <td class="text-right">{{ c.cantidad }}</td>
                  <td class="text-right">{{ formatCOP(c.monto) }}</td>
                  <td class="text-right">{{ c.es_informativa ? '—' : `${c.porcentaje}%` }}</td>
                </tr>
                <tr v-if="!trazabilidad.data.por_canal.length">
                  <td colspan="4" class="text-center text-medium-emphasis">Sin facturación RTM confirmada en este rango</td>
                </tr>
              </tbody>
            </v-table>

            <div class="text-caption text-medium-emphasis mb-2">
              Asesores Comerciales (total <strong>pagado</strong>)
            </div>
            <v-table density="compact" class="mb-4">
              <thead>
                <tr><th>Asesor</th><th class="text-right">Turnos</th><th class="text-right">Monto</th><th>Estados</th></tr>
              </thead>
              <tbody>
                <tr v-for="r in trazabilidad.data.comerciales" :key="r.asesor_id">
                  <td>{{ r.asesor_nombre }}</td>
                  <td class="text-right">{{ r.cantidad_vehiculos }}</td>
                  <td class="text-right">{{ formatCOP(r.total_asesor) }}</td>
                  <td>{{ r.estados }}</td>
                </tr>
                <tr v-if="!trazabilidad.data.comerciales.length">
                  <td colspan="4" class="text-center text-medium-emphasis">Sin comisiones PAGADAS en este rango</td>
                </tr>
              </tbody>
            </v-table>

            <div class="text-caption text-medium-emphasis mb-2">
              Asesores Convenio (total <strong>pagado</strong>)
            </div>
            <v-table density="compact" class="mb-4">
              <thead>
                <tr><th>Asesor</th><th>Convenio</th><th>Cédula convenio</th><th class="text-right">Turnos</th><th class="text-right">Monto asesor</th><th class="text-right">Monto convenio</th><th>Estados</th></tr>
              </thead>
              <tbody>
                <tr v-for="(r, i) in trazabilidad.data.asesores_convenio" :key="`${r.asesor_id}-${i}`">
                  <td>{{ r.asesor_nombre }}</td>
                  <td>{{ r.convenio_nombre ?? '—' }}</td>
                  <td class="text-no-wrap">
                    <v-chip
                      v-if="formatearCedulaConvenio(r.convenio_doc_numero, !!r.convenio_nombre) === CEDULA_PENDIENTE"
                      size="x-small"
                      variant="tonal"
                      color="amber-darken-3"
                      :title="CEDULA_PENDIENTE_AYUDA"
                    >{{ CEDULA_PENDIENTE }}</v-chip>
                    <span v-else>{{ formatearCedulaConvenio(r.convenio_doc_numero, !!r.convenio_nombre) }}</span>
                  </td>
                  <td class="text-right">{{ r.cantidad_vehiculos }}</td>
                  <td class="text-right">{{ formatCOP(r.total_asesor) }}</td>
                  <td class="text-right">{{ formatCOP(r.total_convenio) }}</td>
                  <td>{{ r.estados }}</td>
                </tr>
                <tr v-if="!trazabilidad.data.asesores_convenio.length">
                  <td colspan="7" class="text-center text-medium-emphasis">Sin comisiones PAGADAS en este rango</td>
                </tr>
              </tbody>
            </v-table>

            <div class="text-caption text-medium-emphasis mb-2">
              Convenios (total <strong>pagado</strong>)
            </div>
            <v-table density="compact" class="mb-4">
              <thead>
                <tr><th>Convenio</th><th>Cédula convenio</th><th>Asesor comercial</th><th class="text-right">Turnos</th><th class="text-right">Monto convenio</th><th>Estados</th></tr>
              </thead>
              <tbody>
                <tr v-for="(r, i) in trazabilidad.data.convenios" :key="`${r.convenio_id}-${i}`">
                  <td>{{ r.convenio_nombre }}</td>
                  <td class="text-no-wrap">
                    <v-chip
                      v-if="formatearCedulaConvenio(r.convenio_doc_numero) === CEDULA_PENDIENTE"
                      size="x-small"
                      variant="tonal"
                      color="amber-darken-3"
                      :title="CEDULA_PENDIENTE_AYUDA"
                    >{{ CEDULA_PENDIENTE }}</v-chip>
                    <span v-else>{{ formatearCedulaConvenio(r.convenio_doc_numero) }}</span>
                  </td>
                  <td>{{ r.asesor_comercial_nombre }}</td>
                  <td class="text-right">{{ r.cantidad_vehiculos }}</td>
                  <td class="text-right">{{ formatCOP(r.total_convenio) }}</td>
                  <td>{{ r.estados }}</td>
                </tr>
                <tr v-if="!trazabilidad.data.convenios.length">
                  <td colspan="6" class="text-center text-medium-emphasis">Sin comisiones PAGADAS en este rango</td>
                </tr>
              </tbody>
            </v-table>
          </template>
          <v-alert v-else-if="trazabilidad.error" type="error" variant="tonal">{{ trazabilidad.error }}</v-alert>
        </v-card-text>
      </template>
    </v-card>

    <!-- ══════════════════════════════════════════════════════════
         DIÁLOGO: Confirmación simple
    ══════════════════════════════════════════════════════════ -->
    <v-dialog v-model="dialog.visible" max-width="420">
      <v-card>
        <v-card-title class="text-h6">{{ dialog.title }}</v-card-title>
        <v-card-text>{{ dialog.message }}</v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="dialog.visible = false">Cancelar</v-btn>
          <v-btn :color="dialog.color" @click="dialog.onConfirm">Confirmar</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ══════════════════════════════════════════════════════════
         DIÁLOGO: Confirmación de acción masiva (aprobar/pagar)
    ══════════════════════════════════════════════════════════ -->
    <v-dialog v-model="bulkAccionDialog.visible" max-width="480" persistent>
      <v-card>
        <v-card-title class="text-h6">
          {{ bulkAccionDialog.accion === 'APROBAR'
            ? `Aprobar comisiones — ${bulkAccionDialog.nombre}`
            : `Registrar pago — ${bulkAccionDialog.nombre}` }}
        </v-card-title>
        <v-card-text>
          <template v-if="bulkAccionDialog.accion === 'APROBAR'">
            <p>
              ¿Confirmas aprobar {{ bulkAccionDialog.ids.length }} comisiones por
              <strong>{{ formatCOP(bulkAccionDialog.total) }}</strong> total?
            </p>
          </template>
          <template v-else>
            <v-table density="compact">
              <tbody>
                <tr>
                  <td class="text-medium-emphasis">Asesor</td>
                  <td class="font-weight-medium">{{ bulkAccionDialog.nombre }}</td>
                </tr>
                <tr>
                  <td class="text-medium-emphasis">Cantidad</td>
                  <td class="font-weight-medium">{{ bulkAccionDialog.ids.length }} comisiones</td>
                </tr>
                <tr>
                  <td class="text-medium-emphasis">Total a pagar</td>
                  <td class="font-weight-bold text-success">{{ formatCOP(bulkAccionDialog.total) }}</td>
                </tr>
              </tbody>
            </v-table>
            <v-text-field
              v-model="bulkAccionDialog.fechaPago"
              label="Fecha de pago"
              type="date"
              variant="outlined"
              density="comfortable"
              class="mt-3"
              hide-details
            />
          </template>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" :disabled="bulkAccionDialog.loading" @click="bulkAccionDialog.visible = false">
            Cancelar
          </v-btn>
          <v-btn
            :color="bulkAccionDialog.accion === 'APROBAR' ? 'info' : 'success'"
            variant="elevated"
            :loading="bulkAccionDialog.loading"
            @click="ejecutarAccionMasiva"
          >
            {{ bulkAccionDialog.accion === 'APROBAR' ? 'APROBAR' : 'CONFIRMAR PAGO' }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ══════════════════════════════════════════════════════════
     DIÁLOGO: Detalle de turno (mismo modal "Turno #X" que Estado de
     Turnos), disparado desde el botón "Ver detalle turno" en la tabla
     general y el panel por asesor
══════════════════════════════════════════════════════════ -->
    <TurnoDetalleDialog v-model="turnoDetalleDialogOpen" :turno="turnoDetalleSeleccionado" />

    <!-- ══════════════════════════════════════════════════════════
     DIÁLOGO: Detalle comisión
══════════════════════════════════════════════════════════ -->
<ConfirmarSinComisionDialog
  :model-value="confirmacionSinComision.visible"
  :conflicto="confirmacionSinComision.conflicto"
  @responder="responderSinComision"
/>

<v-dialog v-model="detailDialog.visible" max-width="820" scrollable>
  <v-card v-if="detailDialog.item">
    <v-card-title class="text-h6 d-flex align-center justify-space-between py-3 px-5">
      <span>Detalle comisión #{{ detailDialog.item.id }}</span>
      <div class="d-flex align-center gap-2">
        <v-chip
          v-if="detailDialog.item.tipo_vehiculo"
          size="x-small"
          :color="detailDialog.item.tipo_vehiculo === 'MOTO' ? 'deep-purple' : 'teal'"
          variant="tonal"
          :prepend-icon="detailDialog.item.tipo_vehiculo === 'MOTO' ? 'mdi-motorbike' : 'mdi-car'"
        >
          {{ detailDialog.item.tipo_vehiculo === 'MOTO' ? 'Moto' : 'Vehículo' }}
        </v-chip>
        <v-chip :color="estadoColor(detailDialog.item.estado)" size="small" variant="flat">
          {{ detailDialog.item.estado }}
        </v-chip>
      </div>
    </v-card-title>
    <v-divider />

    <v-card-text class="pt-4 px-5">
      <v-skeleton-loader v-if="detailDialog.loading" type="card, card, card" />

      <template v-else>

        <!-- 🆕 ══ SECCIÓN: DESGLOSE (misma tarjeta que la edición de facturas) ══ -->
        <div class="mb-4" data-test="detalle-calculo">
          <DesgloseComisionCard
            v-if="detailDialog.item.desglose_motor"
            :desglose="detailDialog.item.desglose_motor"
            :estado="detailDialog.item.estado"
          >
            <template #acciones>
              <v-btn
                size="x-small"
                variant="text"
                color="primary"
                prepend-icon="mdi-open-in-new"
                :to="`/comercial/comisiones/${detailDialog.item.id}`"
              >
                Corregir manualmente en Comisiones
              </v-btn>
            </template>
          </DesgloseComisionCard>
          <template v-else>
            <div class="text-body-2 mb-2">
              <strong>{{ detailDialog.item.caso_texto ?? 'Caso' }}</strong> ·
              <span class="text-caption regla-larga">
                {{
                  detailDialog.item.regla_aplicada ??
                  'Sin regla guardada (comisión anterior a esta funcionalidad o creada por otra ruta)'
                }}
              </span>
            </div>
            <v-alert type="info" variant="tonal" density="compact">
              {{ detailDialog.item.desglose_motivo ?? 'Sin desglose del motor para esta comisión.' }}
            </v-alert>
          </template>
        </div>

        <!-- 🆕 ══ SECCIÓN: TICKET DE ORIGEN (decisión "sin comisión") ══ -->
        <v-alert
          v-if="detailDialog.item.ticket_origen?.marca"
          type="warning"
          variant="tonal"
          density="compact"
          class="mb-4"
          icon="mdi-ticket-confirmation-outline"
          data-test="detalle-ticket-origen"
        >
          <div class="d-flex align-center flex-wrap gap-2 mb-1">
            <MarcaTicketComision :origen="detailDialog.item.ticket_origen" />
          </div>
          <div class="text-body-2">
            Decidió {{ detailDialog.item.ticket_origen.decidido_por_nombre ?? 'gerencia' }}
            <template v-if="detailDialog.item.ticket_origen.decidido_at">
              el {{ formatDate(detailDialog.item.ticket_origen.decidido_at) }}
            </template>
            al aprobar el
            <router-link :to="{ name: 'TicketDetalle', params: { id: detailDialog.item.ticket_origen.ticket_id } }">
              ticket #{{ detailDialog.item.ticket_origen.ticket_id }}
            </router-link>.
          </div>
          <div v-if="detailDialog.item.ticket_origen.dejado_de_pagar" class="text-body-2 mt-1">
            <strong>Dejado de pagar:</strong>
            {{ textoDejadoDePagar(detailDialog.item.ticket_origen.dejado_de_pagar, formatCOP) }}
            <span v-if="!detailDialog.item.ticket_origen.dejado_de_pagar.exacto" class="text-caption">
              (sin foto del valor calculado: se estima con la configuración vigente)
            </span>
          </div>
        </v-alert>

        <!-- 🆕 ══ SECCIÓN: AJUSTE POR EDICIÓN DE LA FACTURA ══ -->
        <v-alert
          v-if="detailDialog.item.ajuste_edicion_factura"
          :type="detailDialog.item.ajuste_edicion_factura.tras_pago ? 'error' : 'info'"
          variant="tonal"
          density="compact"
          class="mb-4"
          icon="mdi-receipt-text-edit-outline"
          data-test="detalle-ajuste-factura"
        >
          <div class="d-flex align-center flex-wrap gap-2 mb-1">
            <MarcaAjusteFactura :ajuste="detailDialog.item.ajuste_edicion_factura" />
          </div>
          <div class="text-body-2">
            Se editó el descuento del
            <router-link
              :to="{ name: 'FacturacionHistorico', query: { focus: detailDialog.item.ajuste_edicion_factura.facturacion_ticket_id } }"
            >
              ticket de facturación #{{ detailDialog.item.ajuste_edicion_factura.facturacion_ticket_id }}
            </router-link>
            <template v-if="detailDialog.item.ajuste_edicion_factura.fecha">
              el {{ formatDate(detailDialog.item.ajuste_edicion_factura.fecha) }}
            </template>.
            <template v-if="detailDialog.item.ajuste_edicion_factura.tras_pago">
              La comisión ya estaba pagada: el dinero entregado no cambió.
            </template>
          </div>
        </v-alert>

        <!-- ══ SECCIÓN: INFO DEL CLIENTE ══ -->
        <div class="mb-4">
          <div class="text-caption font-weight-bold text-medium-emphasis mb-2 d-flex align-center gap-1">
            <v-icon size="14" color="teal">mdi-account-circle</v-icon>
            INFORMACIÓN DEL CLIENTE
          </div>

          <v-skeleton-loader v-if="detailDialog.clienteLoading" type="list-item-two-line" />

          <v-card v-else-if="detailDialog.clienteData" variant="tonal" color="teal" class="rounded-lg">
            <v-card-text class="py-3 px-4">
              <v-row dense>
                <!-- Nombre y doc -->
                <v-col cols="12" md="5">
                  <div class="text-caption text-medium-emphasis">Propietario</div>
                  <div class="font-weight-bold text-body-2">
                    {{ detailDialog.clienteData.cliente?.nombre ?? '—' }}
                  </div>
                  <div class="text-caption text-medium-emphasis">
                    {{ detailDialog.clienteData.cliente?.docTipo ?? '' }}
                    {{ detailDialog.clienteData.cliente?.docNumero ?? '' }}
                    <template v-if="detailDialog.clienteData.cliente?.telefono">
                      · 📞 {{ detailDialog.clienteData.cliente.telefono }}
                    </template>
                  </div>
                </v-col>

                <!-- Métricas -->
                <v-col cols="4" md="2" class="text-center">
                  <div class="text-h6 font-weight-bold">
                    {{ (detailDialog.clienteData.metricas ?? detailDialog.clienteData.kpis)?.visitas_count ?? 0 }}
                  </div>
                  <div class="text-caption text-medium-emphasis">Visitas totales</div>
                </v-col>
                <v-col cols="4" md="3" class="text-center">
                  <div class="text-body-2 font-weight-bold">
                    {{ (detailDialog.clienteData.metricas ?? detailDialog.clienteData.kpis)?.ultima_visita_at ?? '—' }}
                  </div>
                  <div class="text-caption text-medium-emphasis">Última visita</div>
                </v-col>
                <v-col cols="4" md="2" class="text-center">
                  <div class="text-h6 font-weight-bold">
                    {{ (detailDialog.clienteData.metricas ?? detailDialog.clienteData.kpis)?.dias_desde_ultima_visita ?? '—' }}
                  </div>
                  <div class="text-caption text-medium-emphasis">Días desde última</div>
                </v-col>

                <!-- Vehículos -->
                <v-col cols="12" class="pt-1">
                  <div class="d-flex flex-wrap gap-1">
                    <v-chip
                      v-for="v in detailDialog.clienteData.vehiculos"
                      :key="v.id"
                      size="x-small"
                      variant="tonal"
                      color="indigo"
                      prepend-icon="mdi-car"
                    >
                      {{ v.placa }}{{ v.marca ? ` · ${v.marca}` : '' }}{{ v.modelo ? ` ${v.modelo}` : '' }}
                    </v-chip>
                  </div>
                </v-col>
              </v-row>
            </v-card-text>
          </v-card>

          <v-alert v-else type="info" variant="tonal" density="compact" class="text-caption">
            No se encontró información del cliente para la placa
            <strong>{{ detailDialog.item.turno?.placa ?? '—' }}</strong>.
          </v-alert>
        </div>

        <!-- ══ SECCIÓN: POR QUÉ SE PAGA ESTO ══ -->
        <div class="mb-4">
          <div class="text-caption font-weight-bold text-medium-emphasis mb-2 d-flex align-center gap-1">
            <v-icon size="14" color="primary">mdi-lightbulb</v-icon>
            ¿POR QUÉ SE PAGA ESTO?
          </div>

          <template v-if="detailDialog.item">
            <v-card
              :color="buildJustificacion(detailDialog.item).color"
              variant="tonal"
              class="rounded-lg"
            >
              <v-card-title class="d-flex align-center gap-2 text-subtitle-2 py-2 px-4">
                <v-icon size="18">{{ buildJustificacion(detailDialog.item).icono }}</v-icon>
                {{ buildJustificacion(detailDialog.item).titulo }}
              </v-card-title>
              <v-card-text class="py-2 px-4">
                <p class="text-caption text-medium-emphasis mb-2">
                  {{ buildJustificacion(detailDialog.item).descripcion }}
                </p>
                <v-divider class="mb-2" />
                <div class="d-flex flex-wrap gap-3">
                  <div
                    v-for="linea in buildJustificacion(detailDialog.item).lineas"
                    :key="linea.label"
                    class="text-caption"
                  >
                    <span class="text-medium-emphasis">{{ linea.label }}:</span>
                    <strong class="ms-1">{{ linea.valor }}</strong>
                  </div>
                </div>
              </v-card-text>
            </v-card>
          </template>
        </div>

        <!-- ══ SECCIÓN: DESCUENTO INFORMATIVO ══ -->
        <v-card
          v-if="detailDialog.item.descuento"
          class="mb-4"
          variant="tonal"
          color="orange-darken-2"
        >
          <v-card-title class="d-flex align-center gap-2 text-subtitle-2 py-2 px-4">
            <v-icon size="16">mdi-tag-check</v-icon>
            Descuento informativo aplicado
            <v-chip
              size="x-small" class="ms-2"
              :color="detailDialog.item.descuento_origen === 'dateo' ? 'blue' : 'purple'"
              variant="flat"
            >
              {{ detailDialog.item.descuento_origen === 'dateo' ? 'Pre-marcado' : 'En caja' }}
            </v-chip>
          </v-card-title>
          <v-card-text class="py-2 px-4">
            <v-row dense>
              <v-col cols="12" md="4">
                <strong>Descuento:</strong>
                {{ detailDialog.item.descuento.nombre }}
                <span class="text-caption">({{ detailDialog.item.descuento.codigo }})</span>
              </v-col>
              <v-col cols="12" md="4" v-if="detailDialog.item.descuento_aplicado_at">
                <strong>Aplicado el:</strong><br />
                {{ formatDate(detailDialog.item.descuento_aplicado_at) }}
              </v-col>
              <v-col cols="12" md="4" v-if="detailDialog.item.descuento_aplicado_por">
                <strong>Confirmado por:</strong><br />
                {{ detailDialog.item.descuento_aplicado_por.nombre }}
              </v-col>
              <!-- 🆕 Consecutivo del descuento (del ticket) -->
              <v-col cols="12" md="4">
                <strong>Consecutivo del descuento:</strong><br />
                {{ detailDialog.item.consecutivo_descuento ?? '—' }}
              </v-col>
            </v-row>
            <template v-if="detailDialog.item.es_avance">
              <v-divider class="my-2" />
              <div class="text-caption text-medium-emphasis">
                <strong>🏷️ AVANCE:</strong>
                Incentivo base: <strong>{{ formatCOP(Number(detailDialog.item.base ?? 0)) }}</strong>
                − Avance cobrado: <strong style="color:#e53935">{{ formatCOP(Number(detailDialog.item.descuento_monto_aplicado ?? 0)) }}</strong>
                = Incentivo final: <strong>{{ formatCOP(Number(detailDialog.item.monto_convenio ?? 0)) }}</strong>
              </div>
            </template>
          </v-card-text>
        </v-card>

        <!-- ══ SECCIÓN: RESUMEN FINANCIERO ══ -->
        <div class="text-caption font-weight-bold text-medium-emphasis mb-2 d-flex align-center gap-1">
          <v-icon size="14" color="green">mdi-cash-multiple</v-icon>
          RESUMEN FINANCIERO
        </div>

        <v-row dense class="mb-2">
          <v-col cols="12" md="6">
            <v-card variant="outlined" class="rounded-lg pa-3">
              <div class="text-caption text-medium-emphasis">Asesor</div>
              <div class="font-weight-medium">{{ detailDialog.item.asesor?.nombre || '—' }}</div>
              <div class="text-caption text-medium-emphasis mt-1">Tipo: {{ detailDialog.item.asesor?.tipo || '—' }}</div>
              <v-divider class="my-2" />
              <div class="d-flex justify-space-between align-center">
                <span class="text-caption text-medium-emphasis">💼 Dateo</span>
                <strong>{{ formatCOP(Number(detailDialog.item.monto_asesor ?? detailDialog.item.valor_unitario ?? 0)) }}</strong>
              </div>
            </v-card>
          </v-col>

          <v-col cols="12" md="6">
            <v-card variant="outlined" class="rounded-lg pa-3" :class="{ 'border-opacity-0 bg-grey-lighten-4': !detailDialog.item.convenio }">
              <div class="text-caption text-medium-emphasis">Convenio</div>
              <div class="font-weight-medium">{{ etiquetaConvenio(detailDialog.item.convenio) || '—' }}</div>
              <div class="text-caption text-medium-emphasis mt-1">
                Turno #{{ detailDialog.item.turno?.numero_global || detailDialog.item.turno?.id || '—' }}
                · Placa: {{ detailDialog.item.turno?.placa || '—' }}
              </div>
              <v-divider class="my-2" />
              <div class="d-flex justify-space-between align-center">
                <span class="text-caption text-medium-emphasis">🏢 Incentivo</span>
                <strong>{{ formatCOP(Number(detailDialog.item.monto_convenio ?? detailDialog.item.valor_cliente ?? 0)) }}</strong>
              </div>
            </v-card>
          </v-col>

          <v-col cols="12">
            <v-card color="success" variant="tonal" class="rounded-lg pa-3">
              <div class="d-flex justify-space-between align-center">
                <div>
                  <div class="text-caption text-medium-emphasis">Total comisión</div>
                  <div class="text-caption text-medium-emphasis">
                    Generado: {{ formatDate(detailDialog.item.generado_at) }}
                  </div>
                </div>
                <div class="text-h5 font-weight-bold text-success">
                  {{ formatCOP(calcTotalDetalle(detailDialog.item)) }}
                </div>
              </div>
            </v-card>
          </v-col>
        </v-row>
<!-- ══ SECCIÓN: HISTORIAL DE VISITAS ══ -->
<div class="mb-4">
  <div class="text-caption font-weight-bold text-medium-emphasis mb-2 d-flex align-center gap-1">
    <v-icon size="14" color="indigo">mdi-history</v-icon>
    HISTORIAL DE VISITAS
  </div>

  <v-skeleton-loader v-if="detailDialog.clienteLoading" type="list-item-two-line" />

  <template v-else-if="detailDialog.clienteData">
    <v-table density="compact" class="rounded-lg" style="border:1px solid rgba(0,0,0,0.12)">
      <thead>
        <tr>
          <th>Fecha</th>
          <th>Placa</th>
          <th>Servicio</th>
          <th>Estado</th>
          <th>Rep General</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="v in (detailDialog.clienteData as any).visitas_recientes"
          :key="v.id"
        >
          <td class="text-caption">{{ v.fecha ? formatDate(v.fecha) : '—' }}</td>
          <td class="text-caption font-weight-medium">{{ v.placa ?? '—' }}</td>
          <td class="text-caption">{{ v.servicioNombre ?? 'RTM' }}</td>
          <td>
            <v-chip
              size="x-small"
              :color="v.estado === 'finalizado' ? 'success' : 'warning'"
              variant="flat"
            >
              {{ v.estado }}
            </v-chip>
          </td>
          <td>
            <v-chip
              v-if="v.rep_general_verificado"
              size="x-small" color="success" variant="tonal"
            >
              ✅ Verificado
            </v-chip>
            <v-chip v-else size="x-small" color="warning" variant="tonal">
              ⏳ Sin Rep
            </v-chip>
          </td>
        </tr>
        <tr v-if="!(detailDialog.clienteData as any).visitas_recientes?.length">
          <td colspan="5" class="text-center text-medium-emphasis py-3 text-caption">
            Sin visitas registradas
          </td>
        </tr>
      </tbody>
    </v-table>
  </template>

 <v-alert v-else type="info" variant="tonal" density="compact" class="text-caption">
    Sin historial disponible para esta placa.
  </v-alert>
</div>
        </template>
      </v-card-text>

      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="detailDialog.visible = false">Cerrar</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>

    <!-- ══════════════════════════════════════════════════════════
     DIÁLOGO: Vista previa del comprobante
══════════════════════════════════════════════════════════ -->
    <v-dialog v-model="printDialog.visible" max-width="880" scrollable>
      <v-card>
        <v-card-title class="d-flex align-center justify-space-between py-4 px-6">
          <div class="d-flex align-center gap-2">
            <v-icon color="primary">mdi-printer</v-icon>
            <span class="text-h6">Vista previa del comprobante</span>
          </div>
          <div class="d-flex gap-2">
            <v-btn color="primary" prepend-icon="mdi-printer" @click="doPrint">
              Imprimir / Guardar PDF
            </v-btn>
            <v-btn variant="text" icon="mdi-close" @click="printDialog.visible = false" />
          </div>
        </v-card-title>

        <v-divider />

        <v-card-text class="pa-6 bg-grey-lighten-4" style="max-height:65vh; overflow-y:auto;">
          <v-card class="mb-4 rounded-lg pa-5" elevation="1">
            <div class="text-center mb-3">
              <div class="text-h6 font-weight-bold text-primary">COMPROBANTE DE PAGO DE COMISIONES</div>
              <div class="text-caption text-medium-emphasis">
                Generado el {{ printDialog.fechaGeneracion }}
                <template v-if="filters.desde || filters.hasta"> · Período: {{ filters.desde || '...' }} → {{ filters.hasta || '...' }}</template>
                <template v-if="printDialog.estadoPagado"> · Estado pagado: {{ printDialog.estadoPagado }}</template>
              </div>
            </div>

            <v-row dense class="mt-3">
              <v-col cols="6" sm="3" class="text-center">
                <div class="text-caption text-medium-emphasis">Total comisiones</div>
                <div class="font-weight-bold">{{ printDialog.items.length }}</div>
              </v-col>
              <v-col cols="6" sm="3" class="text-center">
                <div class="text-caption text-medium-emphasis">🏍️ Motos</div>
                <div class="font-weight-bold">{{ printDialog.totalMotos }}</div>
              </v-col>
              <v-col cols="6" sm="3" class="text-center">
                <div class="text-caption text-medium-emphasis">🚗 Vehículos</div>
                <div class="font-weight-bold">{{ printDialog.totalVehiculos }}</div>
              </v-col>
              <v-col cols="6" sm="3" class="text-center">
                <div class="text-caption text-medium-emphasis">Total general</div>
                <div class="text-h6 font-weight-bold text-success">{{ formatCOP(printDialog.totalGeneral) }}</div>
              </v-col>
            </v-row>
          </v-card>

          <v-card
            v-for="group in printDialog.groups"
            :key="group.key"
            class="mb-4 rounded-lg"
            elevation="1"
          >
            <div class="bg-primary pa-3 rounded-t-lg d-flex align-center justify-space-between">
              <div class="text-white font-weight-bold d-flex align-center gap-2">
                <v-icon color="white" size="18">mdi-handshake</v-icon>
                {{ group.nombre }}
              </div>
              <div class="text-white text-caption">
                {{ group.items.length }} comisión{{ group.items.length !== 1 ? 'es' : '' }}
              </div>
            </div>

            <v-table density="compact">
              <thead>
                <tr>
                  <th class="text-left">Turno</th>
                  <th class="text-left">Placa</th>
                  <th class="text-left">Tipo</th>
                  <th class="text-left">Servicio</th>
                  <th class="text-right">Dateo (asesor)</th>
                  <th class="text-right">Incentivo (convenio)</th>
                  <th class="text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in group.items" :key="item.id">
                  <td class="text-caption">#{{ item.turno?.numero_global || item.turno?.id || '—' }}</td>
                  <td class="text-caption font-weight-medium">{{ item.turno?.placa || '—' }}</td>
                  <td>
                    <v-chip size="x-small" :color="item.tipo_vehiculo === 'MOTO' ? 'deep-purple' : 'teal'" variant="tonal">
                      {{ item.tipo_vehiculo === 'MOTO' ? '🏍️ Moto' : '🚗 Vehículo' }}
                    </v-chip>
                  </td>
                  <td class="text-caption">{{ item.turno?.servicio?.nombre || item.turno?.servicio?.codigo || '—' }}</td>
                  <td class="text-right text-caption">{{ formatCOP(Number(item.monto_asesor ?? item.valor_unitario ?? 0)) }}</td>
                  <td class="text-right text-caption">{{ formatCOP(Number(item.monto_convenio ?? item.valor_cliente ?? 0)) }}</td>
                  <td class="text-right text-caption font-weight-medium">{{ formatCOP(calcTotalItem(item)) }}</td>
                </tr>
              </tbody>
              <tfoot>
                <tr class="bg-grey-lighten-3">
                  <td colspan="2" class="text-caption font-weight-bold">
                    🏍️ {{ group.motosCount }} moto{{ group.motosCount !== 1 ? 's' : '' }}
                    · 🚗 {{ group.vehiculosCount }} vehículo{{ group.vehiculosCount !== 1 ? 's' : '' }}
                  </td>
                  <td colspan="2" class="text-caption text-medium-emphasis">Subtotales del grupo</td>
                  <td class="text-right text-caption font-weight-bold">{{ formatCOP(group.totalDateo) }}</td>
                  <td class="text-right text-caption font-weight-bold">{{ formatCOP(group.totalIncentivo) }}</td>
                  <td class="text-right font-weight-bold text-primary">{{ formatCOP(group.totalDateo + group.totalIncentivo) }}</td>
                </tr>
              </tfoot>
            </v-table>
          </v-card>

          <v-card class="rounded-lg pa-4" color="success" variant="tonal" elevation="1">
            <div class="d-flex justify-space-between align-center">
              <div class="font-weight-bold text-success text-h6">TOTAL GENERAL A PAGAR</div>
              <div class="text-h5 font-weight-bold text-success">{{ formatCOP(printDialog.totalGeneral) }}</div>
            </div>
            <div class="text-caption text-medium-emphasis mt-1">
              Dateo asesores: {{ formatCOP(printDialog.totalDateoGlobal) }}
              · Incentivos convenios: {{ formatCOP(printDialog.totalIncentivoGlobal) }}
            </div>
          </v-card>
        </v-card-text>
      </v-card>
    </v-dialog>

    <!-- ══════════════════════════════════════════════════════════
         DIÁLOGO: Confirmar generación de comprobante
    ══════════════════════════════════════════════════════════ -->
    <v-dialog v-model="confirmComprobante.visible" max-width="560">
      <v-card>
        <v-card-title class="text-h6 d-flex align-center gap-2 py-4 px-6">
          <v-icon color="orange">mdi-file-document-plus</v-icon>
          Generar comprobante de pago
        </v-card-title>
        <v-divider />
        <v-card-text class="pt-4">
          <p class="mb-3 text-body-2">
            Se generarán <strong>{{ confirmComprobante.groups.length }} comprobante{{ confirmComprobante.groups.length !== 1 ? 's' : '' }}</strong>
            (uno por beneficiario):
          </p>

          <v-list density="compact" class="mb-3 rounded-lg border">
            <v-list-item
              v-for="(g, i) in confirmComprobante.groups"
              :key="i"
              :title="g.nombre"
              :subtitle="`🏍️ ${g.motosCount} motos · 🚗 ${g.vehiculosCount} vehículos · ${formatCOP(g.totalDateo + g.totalIncentivo)}`"
            >
              <template #prepend>
                <v-avatar size="28" color="primary" class="text-caption font-weight-bold">
                  {{ i + 1 }}
                </v-avatar>
              </template>
            </v-list-item>
          </v-list>

          <v-row dense>
            <v-col cols="12" sm="6">
              <v-chip variant="tonal" size="large" color="success" class="w-100 justify-center">
                Total: <strong class="ms-1">{{ formatCOP(confirmComprobante.totalGeneral) }}</strong>
              </v-chip>
            </v-col>
            <v-col cols="12" sm="6">
              <v-chip variant="tonal" size="large" color="info" class="w-100 justify-center">
                {{ confirmComprobante.totalComisiones }} comisiones
              </v-chip>
            </v-col>
          </v-row>

          <v-textarea
            v-model="confirmComprobante.notas"
            label="Notas opcionales"
            rows="2"
            class="mt-4"
            variant="outlined"
            density="comfortable"
            hide-details
            placeholder="Ej: Pago semana del 10 al 16 de marzo"
          />
        </v-card-text>
        <v-card-actions class="px-6 pb-4">
          <v-btn variant="text" @click="confirmComprobante.visible = false" :disabled="confirmComprobante.loading">
            Cancelar
          </v-btn>
          <v-spacer />
          <v-btn
            color="orange"
            variant="elevated"
            prepend-icon="mdi-content-save"
            :loading="confirmComprobante.loading"
            @click="ejecutarGenerarComprobante"
          >
            Confirmar y guardar
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
<!-- Diálogo editar comisión -->
   <!-- Diálogo editar comisión -->
    <v-dialog v-model="editDialog.visible" max-width="760">
      <v-card v-if="editDialog.item">

        <!-- ── Cabecera ── -->
        <v-card-title class="d-flex align-center gap-2 py-3 px-5">
          <v-icon color="primary" size="20">mdi-pencil-box</v-icon>
          <span class="text-subtitle-1 font-weight-bold">
            Editar comisión #{{ editDialog.item.id }}
          </span>
          <v-spacer />
          <v-chip :color="estadoColor(editDialog.item.estado)" size="small" variant="flat">
            {{ editDialog.item.estado }}
          </v-chip>
        </v-card-title>

        <!-- ── Strip de datos actuales (solo lectura) ── -->
        <div class="px-5 pb-3 pt-0">
          <v-card variant="tonal" color="grey" class="rounded-lg px-4 py-2">
            <div class="d-flex flex-wrap align-center gap-3 text-caption">
              <v-chip
                size="x-small"
                :color="editDialog.item.tipo_vehiculo === 'MOTO' ? 'deep-purple' : 'teal'"
                variant="tonal"
                :prepend-icon="editDialog.item.tipo_vehiculo === 'MOTO' ? 'mdi-motorbike' : 'mdi-car'"
              >
                {{ editDialog.item.tipo_vehiculo === 'MOTO' ? 'Moto' : 'Vehículo' }}
              </v-chip>
              <span class="font-weight-medium">
                {{ editDialog.item.turno?.placa || '—' }}
              </span>
              <span class="text-medium-emphasis">
                Turno #{{ editDialog.item.turno?.numero_global || editDialog.item.turno?.id || '—' }}
              </span>
              <span class="text-medium-emphasis">
                {{ editDialog.item.turno?.servicio?.nombre || editDialog.item.turno?.servicio?.codigo || '—' }}
              </span>
              <v-spacer />
              <span class="text-medium-emphasis">
                {{ formatDate(editDialog.item.generado_at) }}
              </span>
            </div>
          </v-card>
        </div>

        <v-divider />

        <v-card-text class="px-5 py-4">
          <v-row dense>

            <!-- ── Fila 1: Tipo cliente ── -->
            <v-col cols="12">
              <div class="text-caption text-medium-emphasis mb-1 font-weight-medium">
                TIPO DE CLIENTE
              </div>
              <v-btn-toggle
                v-model="editDialog.form.tipoCliente"
                mandatory rounded="lg" divided
                style="width:100%"
                density="compact"
              >
                <v-btn value="NUEVO" style="flex:1" size="small">
                  🆕 Nuevo
                </v-btn>
                <v-btn value="RECURRENTE" style="flex:1" size="small">
                  🔄 Recurrente
                </v-btn>
                <v-btn value="RECUPERACION" style="flex:1" size="small">
                  💛 Recuperación
                </v-btn>
              </v-btn-toggle>
            </v-col>

            <!-- ── Fila 2: Tipo asesor ── -->
            <v-col cols="12" class="mt-3">
              <div class="text-caption text-medium-emphasis mb-1 font-weight-medium">
                TIPO DE ASESOR
              </div>
              <v-btn-toggle
                v-model="editDialog.form.tipoAsesor"
                rounded="lg" divided
                style="width:100%"
                density="compact"
                @update:model-value="onTipoAsesorChange"
              >
                <v-btn value="" style="flex:1" size="small">
                  Sin asesor
                </v-btn>
                <v-btn value="COMERCIAL" style="flex:1" size="small">
                  <v-icon start size="13">mdi-account-tie</v-icon>
                  Comercial
                </v-btn>
                <v-btn value="CONVENIO" style="flex:1" size="small">
                  <v-icon start size="13">mdi-handshake</v-icon>
                  Convenio
                </v-btn>
              </v-btn-toggle>
            </v-col>

            <!-- ── Fila 3: Asesor + Convenio ── -->
            <v-col
              cols="12"
              :md="editDialog.form.tipoAsesor === 'COMERCIAL' ? 6 : 12"
              v-if="editDialog.form.tipoAsesor"
              class="mt-1"
            >
              <v-autocomplete
                v-if="editDialog.form.tipoAsesor === 'COMERCIAL'"
                v-model="editDialog.form.asesorId"
                :items="asesoresComerciales2"
                item-title="nombre" item-value="id"
                label="Asesor comercial"
                density="compact" variant="outlined" clearable
                :loading="asesoresLoading"
                prepend-inner-icon="mdi-account-tie"
                @update:model-value="onAsesorEditChange"
              />
              <v-autocomplete
                v-else-if="editDialog.form.tipoAsesor === 'CONVENIO'"
                v-model="editDialog.form.asesorId"
                :items="asesoresConvenio2"
                item-title="nombre" item-value="id"
                label="Asesor convenio"
                density="compact" variant="outlined" clearable
                :loading="asesoresLoading"
                prepend-inner-icon="mdi-handshake"
                @update:model-value="onAsesorEditChange"
              />
            </v-col>

            <!-- Convenio del comercial -->
            <v-col cols="12" md="6"
              v-if="editDialog.form.tipoAsesor === 'COMERCIAL'"
              class="mt-1"
            >
              <v-autocomplete
                v-model="editDialog.form.convenioId"
                :items="conveniosParaEdicion"
                :item-title="etiquetaConvenio" :custom-filter="filtroConvenio" item-value="id"
                label="Convenio (opcional)"
                density="compact" variant="outlined" clearable
                :loading="conveniosEditLoading"
                prepend-inner-icon="mdi-handshake"
                :disabled="!editDialog.form.asesorId"
                :hint="!editDialog.form.asesorId
                  ? 'Selecciona primero el asesor'
                  : conveniosParaEdicion.length === 0
                  ? 'Sin convenios asignados'
                  : ''"
                persistent-hint
              />
            </v-col>

            <!-- Info convenio automático para CONVENIO -->
            <v-col cols="12" v-if="editDialog.form.tipoAsesor === 'CONVENIO'" class="mt-0">
              <v-alert type="info" variant="tonal" density="compact" class="text-caption py-1">
                El convenio se asigna automáticamente por el nombre del asesor.
              </v-alert>
            </v-col>

            <!-- ── Fila 4: Dateo + Incentivo + Total ── -->
            <v-col cols="12" class="mt-2">
              <div class="text-caption text-medium-emphasis mb-1 font-weight-medium">
                VALORES
              </div>
            </v-col>
            <v-col cols="5">
              <v-text-field
                v-model="editDialog.form.montoAsesor"
                label="💼 Dateo (asesor)"
                type="number" min="0"
                density="compact" variant="outlined" prefix="$"
              />
            </v-col>
            <v-col cols="5">
              <v-text-field
                v-model="editDialog.form.montoConvenio"
                label="🏢 Incentivo (convenio)"
                type="number" min="0"
                density="compact" variant="outlined" prefix="$"
              />
            </v-col>
            <v-col cols="2" class="d-flex align-center justify-center">
              <div class="text-center">
                <div class="text-caption text-medium-emphasis">Total</div>
                <div class="text-body-2 font-weight-bold text-primary">
                  {{ formatCOP(
                    (Number(editDialog.form.montoAsesor) || 0) +
                    (Number(editDialog.form.montoConvenio) || 0)
                  ) }}
                </div>
              </div>
            </v-col>

            <!-- ── Fila 5: Descuento ── -->
            <v-col cols="12" class="mt-1">
              <v-autocomplete
                v-model="editDialog.form.descuentoId"
                :items="allDescuentos"
                item-title="nombre" item-value="id"
                label="🏷️ Descuento aplicado"
                density="compact" variant="outlined"
                clearable :loading="descuentosLoading"
                prepend-inner-icon="mdi-tag-text"
                hint="Dejar vacío para quitar el descuento"
                persistent-hint
              >
                <template #item="{ props, item }">
                  <v-list-item v-bind="props">
                    <template #append>
                      <v-chip size="x-small" variant="tonal" color="orange">
                        {{ item.raw.codigo }}
                      </v-chip>
                    </template>
                  </v-list-item>
                </template>
                <template #selection="{ item }">
                  {{ item.raw.nombre }}
                  <v-chip size="x-small" class="ml-2" variant="tonal" color="orange">
                    {{ item.raw.codigo }}
                  </v-chip>
                </template>
              </v-autocomplete>
              <v-alert
                v-if="editDialog.item.descuento && !editDialog.form.descuentoId"
                type="warning" variant="tonal" density="compact" class="mt-1 text-caption"
              >
                Se eliminará el descuento
                <strong>{{ editDialog.item.descuento.nombre }}</strong>.
              </v-alert>
            </v-col>

            <!-- ── Fila 6: Observación ── -->
            <v-col cols="12" class="mt-1">
              <div class="d-flex align-center gap-2 mb-1">
                <div class="text-caption text-medium-emphasis font-weight-medium">
                  OBSERVACIÓN DEL DATEO
                </div>
                <v-tooltip
                  v-if="editDialog.observacionOriginal"
                  location="top" max-width="280"
                >
                  <template #activator="{ props }">
                    <v-icon
                      v-bind="props" size="15" style="cursor:pointer"
                      :color="editDialog.form.observacionDateo !== editDialog.observacionOriginal
                        ? 'warning' : 'primary'"
                    >mdi-eye</v-icon>
                  </template>
                  <div class="text-caption">
                    <strong>Original:</strong><br>
                    {{ editDialog.observacionOriginal }}
                    <div
                      v-if="editDialog.form.observacionDateo !== editDialog.observacionOriginal"
                      class="mt-1"
                    >
                      ⚠️ Modificado.
                    </div>
                  </div>
                </v-tooltip>
                <v-chip v-else size="x-small" variant="tonal" color="grey">
                  Sin observación
                </v-chip>
              </div>
              <v-textarea
                v-model="editDialog.form.observacionDateo"
                :placeholder="editDialog.observacionOriginal || 'Escribe una observación...'"
                variant="outlined" density="compact" rows="2"
                prepend-inner-icon="mdi-note-text" clearable
                hide-details
              />
            </v-col>

          </v-row>
        </v-card-text>

        <v-divider />

        <v-card-actions class="px-5 py-3">
          <v-btn
            variant="text" size="small"
            :disabled="editDialog.loading"
            @click="editDialog.visible = false"
          >
            Cancelar
          </v-btn>
          <v-spacer />
          <v-btn
            color="primary" variant="elevated" size="small"
            prepend-icon="mdi-content-save"
            :loading="editDialog.loading"
            @click="guardarEdicion"
          >
            Guardar cambios
          </v-btn>
        </v-card-actions>

      </v-card>
    </v-dialog>
    <!-- ══ DIÁLOGO: Crear comisión ══ -->
    <v-dialog v-model="crearDialog.visible" max-width="780" scrollable persistent>
      <v-card>
        <v-card-title class="d-flex align-center gap-2 py-3 px-5">
          <v-icon color="success" size="20">mdi-plus-circle</v-icon>
          <span class="text-subtitle-1 font-weight-bold">Nueva comisión</span>
          <v-spacer />
          <div class="d-flex align-center gap-2 text-caption text-medium-emphasis">
            <v-chip
              :color="crearDialog.step === 1 ? 'success' : 'grey'"
              :variant="crearDialog.step === 1 ? 'flat' : 'outlined'"
              size="x-small"
            >1 · Buscar turno</v-chip>
            <v-icon size="12">mdi-chevron-right</v-icon>
            <v-chip
              :color="crearDialog.step === 2 ? 'success' : 'grey'"
              :variant="crearDialog.step === 2 ? 'flat' : 'outlined'"
              size="x-small"
            >2 · Configurar comisión</v-chip>
          </div>
        </v-card-title>
        <v-divider />

        <v-card-text class="px-5 py-4" style="min-height:420px">

          <!-- PASO 1: BUSCAR TURNO -->
          <template v-if="crearDialog.step === 1">
            <v-row dense class="mb-3">
              <v-col cols="12" sm="7">
                <v-text-field
                  v-model="crearDialog.searchPlaca"
                  label="Buscar por placa"
                  variant="outlined" density="compact" clearable
                  prepend-inner-icon="mdi-magnify" hide-details
                  placeholder="Ej: ABC123"
                  @keyup.enter="buscarTurnosPorPlacaCrear"
                  @click:clear="cargarTurnosHoy"
                />
              </v-col>
              <v-col cols="6" sm="3">
                <v-btn block color="primary" variant="elevated" density="comfortable"
                  prepend-icon="mdi-magnify" :loading="crearDialog.searchLoading"
                  @click="buscarTurnosPorPlacaCrear">
                  Buscar
                </v-btn>
              </v-col>
              <v-col cols="6" sm="2">
                <v-btn block variant="outlined" density="comfortable"
                  prepend-icon="mdi-calendar-today" :loading="crearDialog.searchLoading"
                  @click="crearDialog.searchPlaca = ''; cargarTurnosHoy()">
                  Hoy
                </v-btn>
              </v-col>
            </v-row>

            <div class="text-caption text-medium-emphasis mb-2">
              <v-icon size="13" class="mr-1">mdi-information-outline</v-icon>
              {{ crearDialog.searchPlaca
                  ? `Resultados para placa "${crearDialog.searchPlaca}"`
                  : 'Turnos de hoy — haz clic en Seleccionar para continuar' }}
            </div>

            <v-skeleton-loader
              v-if="crearDialog.searchLoading"
              type="table-row-divider,table-row-divider,table-row-divider"
            />

            <template v-else>
              <v-alert v-if="crearDialog.searchResults.length === 0"
                type="info" variant="tonal" density="compact" class="text-caption">
                No se encontraron turnos. Prueba buscando por placa o cambia la fecha.
              </v-alert>

              <v-table v-else density="compact" class="rounded-lg"
                style="border:1px solid rgba(0,0,0,0.12)">
                <thead>
                  <tr>
                    <th># Turno</th>
                    <th>Placa</th>
                    <th>Tipo</th>
                    <th>Servicio</th>
                    <th>Fecha</th>
                    <th>Estado</th>
                    <th>Dateo</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="t in crearDialog.searchResults"
                    :key="t.id"
                    style="cursor:pointer"
                    :style="crearDialog.turnoSeleccionado?.id === t.id
                      ? 'background:rgba(76,175,80,0.08)' : ''"
                  >
                    <td class="text-caption font-weight-medium">
                      #{{ (t as any).turnoNumero ?? (t as any).turno_numero ?? t.id }}
                    </td>
                    <td class="text-caption font-weight-bold">{{ t.placa }}</td>
                    <td>
                      <v-chip size="x-small"
                        :color="turnoTipoVehiculoColor((t as any).tipoVehiculo ?? (t as any).tipo_vehiculo ?? '')"
                        variant="tonal"
                        :prepend-icon="turnoTipoVehiculoIcon((t as any).tipoVehiculo ?? (t as any).tipo_vehiculo ?? '')">
                        {{ turnoTipoVehiculoLabel((t as any).tipoVehiculo ?? (t as any).tipo_vehiculo ?? '') }}
                      </v-chip>
                    </td>
                    <td class="text-caption">
                      {{ (t.servicio as any)?.codigoServicio ?? (t.servicio as any)?.codigo_servicio ?? '—' }}
                    </td>
                    <td class="text-caption">{{ t.fecha ? String(t.fecha).substring(0,10) : '—' }}</td>
                    <td>
                      <v-chip size="x-small"
                        :color="t.estado === 'finalizado' ? 'success' : t.estado === 'activo' ? 'info' : 'grey'"
                        variant="flat">
                        {{ t.estado }}
                      </v-chip>
                    </td>
                    <td>
                      <v-icon size="16"
                        :color="(t as any).captacionDateoId || (t as any).captacion_dateo_id ? 'success' : 'grey'">
                        {{ (t as any).captacionDateoId || (t as any).captacion_dateo_id
                            ? 'mdi-check-circle' : 'mdi-circle-outline' }}
                      </v-icon>
                    </td>
                    <td>
                      <v-btn size="x-small" color="success" variant="tonal"
                        @click.stop="seleccionarTurnoParaComision(t)">
                        Seleccionar
                      </v-btn>
                    </td>
                  </tr>
                </tbody>
              </v-table>
            </template>
          </template>

          <!-- PASO 2: CONFIGURAR COMISIÓN -->
          <template v-else-if="crearDialog.step === 2 && crearDialog.turnoSeleccionado">

            <v-card variant="tonal" color="success" class="rounded-lg px-4 py-2 mb-4">
              <div class="d-flex align-center flex-wrap gap-3">
                <v-btn size="x-small" variant="text" icon="mdi-arrow-left"
                  @click="volverABuscarTurno" />
                <v-chip size="x-small"
                  :color="turnoTipoVehiculoColor(
                    (crearDialog.turnoSeleccionado as any).tipoVehiculo
                    ?? (crearDialog.turnoSeleccionado as any).tipo_vehiculo ?? '')"
                  variant="tonal"
                  :prepend-icon="turnoTipoVehiculoIcon(
                    (crearDialog.turnoSeleccionado as any).tipoVehiculo
                    ?? (crearDialog.turnoSeleccionado as any).tipo_vehiculo ?? '')">
                  {{ turnoTipoVehiculoLabel(
                    (crearDialog.turnoSeleccionado as any).tipoVehiculo
                    ?? (crearDialog.turnoSeleccionado as any).tipo_vehiculo ?? '') }}
                </v-chip>
                <span class="font-weight-bold text-caption">
                  {{ crearDialog.turnoSeleccionado.placa }}
                </span>
                <span class="text-caption text-medium-emphasis">
                  Turno #{{
                    (crearDialog.turnoSeleccionado as any).turnoNumero
                    ?? (crearDialog.turnoSeleccionado as any).turno_numero
                    ?? crearDialog.turnoSeleccionado.id
                  }}
                </span>
                <span class="text-caption text-medium-emphasis">
                  {{ (crearDialog.turnoSeleccionado.servicio as any)?.codigoServicio
                    ?? (crearDialog.turnoSeleccionado.servicio as any)?.codigo_servicio
                    ?? '—' }}
                </span>
                <v-chip size="x-small" color="success" variant="flat">Seleccionado ✓</v-chip>
              </div>
            </v-card>

            <v-row dense>

              <v-col cols="12">
                <div class="text-caption text-medium-emphasis mb-1 font-weight-medium">TIPO DE CLIENTE</div>
                <v-btn-toggle v-model="crearDialog.form.tipoCliente"
                  mandatory rounded="lg" divided style="width:100%" density="compact">
                  <v-btn value="NUEVO" style="flex:1" size="small">🆕 Nuevo</v-btn>
                  <v-btn value="RECURRENTE" style="flex:1" size="small">🔄 Recurrente</v-btn>
                  <v-btn value="RECUPERACION" style="flex:1" size="small">💛 Recuperación</v-btn>
                </v-btn-toggle>
              </v-col>

              <v-col cols="12" class="mt-3">
                <div class="text-caption text-medium-emphasis mb-1 font-weight-medium">TIPO DE ASESOR</div>
                <v-btn-toggle v-model="crearDialog.form.tipoAsesor"
                  rounded="lg" divided style="width:100%" density="compact"
                  @update:model-value="onTipoAsesorCrearChange">
                  <v-btn value="" style="flex:1" size="small">Sin asesor</v-btn>
                  <v-btn value="COMERCIAL" style="flex:1" size="small">
                    <v-icon start size="13">mdi-account-tie</v-icon>Comercial
                  </v-btn>
                  <v-btn value="CONVENIO" style="flex:1" size="small">
                    <v-icon start size="13">mdi-handshake</v-icon>Convenio
                  </v-btn>
                </v-btn-toggle>
              </v-col>

              <v-col cols="12"
                :md="crearDialog.form.tipoAsesor === 'COMERCIAL' ? 6 : 12"
                v-if="crearDialog.form.tipoAsesor"
                class="mt-1">
                <v-autocomplete
                  v-if="crearDialog.form.tipoAsesor === 'COMERCIAL'"
                  v-model="crearDialog.form.asesorId"
                  :items="asesoresComerciales3" item-title="nombre" item-value="id"
                  label="Asesor comercial" density="compact" variant="outlined" clearable
                  :loading="asesoresLoading" prepend-inner-icon="mdi-account-tie"
                  @update:model-value="onAsesorCrearChange"
                />
                <v-autocomplete
                  v-else-if="crearDialog.form.tipoAsesor === 'CONVENIO'"
                  v-model="crearDialog.form.asesorId"
                  :items="asesoresConvenio3" item-title="nombre" item-value="id"
                  label="Asesor convenio" density="compact" variant="outlined" clearable
                  :loading="asesoresLoading" prepend-inner-icon="mdi-handshake"
                />
              </v-col>

              <v-col cols="12" md="6"
                v-if="crearDialog.form.tipoAsesor === 'COMERCIAL'"
                class="mt-1">
                <v-autocomplete
                  v-model="crearDialog.form.convenioId"
                  :items="crearDialog.conveniosParaCrear"
                  :item-title="etiquetaConvenio" :custom-filter="filtroConvenio" item-value="id"
                  label="Convenio (opcional)"
                  density="compact" variant="outlined" clearable
                  :loading="crearDialog.conveniosCrearLoading"
                  prepend-inner-icon="mdi-handshake"
                  :disabled="!crearDialog.form.asesorId"
                  :placeholder="!crearDialog.form.asesorId
                    ? 'Selecciona primero el asesor'
                    : crearDialog.conveniosParaCrear.length === 0
                    ? 'Sin convenios asignados'
                    : 'Todos sus convenios'"
                />
              </v-col>

              <v-col cols="12" class="mt-2">
                <div class="text-caption text-medium-emphasis mb-1 font-weight-medium">VALORES</div>
              </v-col>
              <v-col cols="5">
                <v-text-field
                  v-model="crearDialog.form.montoAsesor"
                  label="💼 Dateo (asesor)"
                  type="number" min="0"
                  density="compact" variant="outlined" prefix="$"
                />
              </v-col>
              <v-col cols="5">
                <v-text-field
                  v-model="crearDialog.form.montoConvenio"
                  label="🏢 Incentivo (convenio)"
                  type="number" min="0"
                  density="compact" variant="outlined" prefix="$"
                />
              </v-col>
              <v-col cols="2" class="d-flex align-center justify-center">
                <div class="text-center">
                  <div class="text-caption text-medium-emphasis">Total</div>
                  <div class="text-body-2 font-weight-bold text-primary">
                    {{ formatCOP(
                      (Number(crearDialog.form.montoAsesor) || 0) +
                      (Number(crearDialog.form.montoConvenio) || 0)
                    ) }}
                  </div>
                </div>
              </v-col>

              <v-col cols="12" class="mt-0 pt-0">
                <v-checkbox
                  v-model="crearDialog.form.esAvance"
                  label="🏷️ Es avance (incentivo cobrado como descuento en factura)"
                  density="compact" hide-details color="purple"
                />
              </v-col>

              <v-col cols="12" class="mt-1">
                <v-autocomplete
                  v-model="crearDialog.form.descuentoId"
                  :items="allDescuentos" item-title="nombre" item-value="id"
                  label="🏷️ Descuento aplicado (opcional)"
                  density="compact" variant="outlined" clearable
                  :loading="descuentosLoading"
                  prepend-inner-icon="mdi-tag-text" hide-details
                >
                  <template #item="{ props, item }">
                    <v-list-item v-bind="props">
                      <template #append>
                        <v-chip size="x-small" variant="tonal" color="orange">
                          {{ item.raw.codigo }}
                        </v-chip>
                      </template>
                    </v-list-item>
                  </template>
                  <template #selection="{ item }">
                    {{ item.raw.nombre }}
                    <v-chip size="x-small" class="ml-2" variant="tonal" color="orange">
                      {{ item.raw.codigo }}
                    </v-chip>
                  </template>
                </v-autocomplete>
              </v-col>

              <v-col cols="12" class="mt-2">
                <v-textarea
                  v-model="crearDialog.form.observacionDateo"
                  label="Observación del dateo (opcional)"
                  variant="outlined" density="compact" rows="2"
                  prepend-inner-icon="mdi-note-text" clearable hide-details
                  placeholder="Escribe una observación..."
                />
              </v-col>

            </v-row>
          </template>

        </v-card-text>

        <v-divider />
        <v-card-actions class="px-5 py-3">
          <v-btn variant="text" size="small" :disabled="crearDialog.loading"
            @click="crearDialog.visible = false">
            Cancelar
          </v-btn>
          <v-btn v-if="crearDialog.step === 2" variant="text" size="small"
            :disabled="crearDialog.loading" prepend-icon="mdi-arrow-left"
            @click="volverABuscarTurno">
            Volver
          </v-btn>
          <v-spacer />
          <v-btn
            v-if="crearDialog.step === 2"
            color="success" variant="elevated" size="small"
            prepend-icon="mdi-content-save"
            :loading="crearDialog.loading"
            :disabled="!crearDialog.turnoSeleccionado"
            @click="guardarCreacion"
          >
            Crear comisión
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-snackbar v-model="snack.show" :timeout="3000" :color="snack.color">{{ snack.text }}</v-snackbar>
</v-container>
</template>
<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import {
  listComisiones,
  getComision,
  aprobarComision,
  pagarComision,
  anularComision,
  pagarMasivoComisiones,
  getResumenPorAsesor,
  getResumenComisiones,
  patchComisionEditar,
  listConveniosDeAsesor,
  listAgentesCaptacion,
  listConvenios,
  listDescuentos,
  formatCOP,
  listMetasMensuales,
  buscarTurnosParaComision,
  createComision,
  type ComisionListItem,
  type ComisionDetail,
  type ComisionEstado,
  type MetaMensualRow,
  type TurnoLight,
  type ConvenioItem,
  type TurnoParaComision,
  type ResumenAsesorItem,
  type ResumenComisionesResponse,
} from '@/services/comisionesService'
import { createComprobantes, type ComprobantePago as ComprobantePagoDto } from '@/services/comprobantesService'
import { etiquetaConvenio, filtroConvenio } from '@/services/conveniosService'
import { ClientesService, type ClienteDetalle } from '@/services/clientes_service'
import { getLiquidacionRtm, type LiquidacionRtmResponse } from '@/services/reportesAdminService'
import {
  getHistorialLiquidaciones,
  getHistorialLiquidacionDetalle,
  getTrazabilidadRtm,
  descargarLiquidacionRtmExcel,
  descargarTrazabilidadRtmExcel,
  descargarHistorialLiquidacionesExcel,
  getLiquidacionRtmDetallePlacas,
  getLiquidacionRtmDetallePlacasCanal,
  claseFilaCanal,
  nombreCanalReporte,
  notaFilaCanal,
  tituloCanalReporte,
  getLiquidacionRtmDetallePlacasDescuento,
  getLiquidacionRtmBuscarPlaca,
  exportarLiquidacionRtmPlacas,
  generarListadoConveniosPdf,
  ListadoConveniosError,
  type HistorialLiquidacionItem,
  type HistorialLiquidacionDetalleFila,
  type TrazabilidadRtmResponse,
  type ExportarPlacasBody,
  type LiquidacionBuscarPlacaMatch,
  type LiquidacionConvenio,
  type TipoListadoConvenio,
} from '@/services/reportesAdminService'
import TurnosDelDiaService from '@/services/turnosdeldiaService'
import AvisoCanal from '@/components/reportes/AvisoCanal.vue'
import MarcaTicketComision from './MarcaTicketComision.vue'
import DesgloseComisionCard from '@/components/comisiones/DesgloseComisionCard.vue'
import MarcaAjusteFactura from './MarcaAjusteFactura.vue'
import ConfirmarSinComisionDialog from './ConfirmarSinComisionDialog.vue'
import {
  conConfirmacionSinComision,
  textoDejadoDePagar,
  type ConflictoSinComision,
} from './ticketOrigen'
import { SIN_META_DEFINIDA, avanceMeta, bonoMeta, faltanteMeta, metaDelMes } from './metaMensual'
import {
  TEXTO_CAUSA_FUERA_LISTADO,
  conteoListas,
  conveniosFueraDeListados,
  entraAlListado,
  filaVisibleEnLista,
  idsParaListado,
  avisoListadoEsAdvertencia,
  textoAvisoListado,
  type ListaConvenioChip,
} from './listadoConvenios'
import { CEDULA_PENDIENTE, formatearCedulaConvenio } from '@/utils/cedulaConvenio'
import TurnoDetalleDialog, { type Turno as TurnoDetalle } from '@/components/rtm/TurnoDetalleDialog.vue'

/* ── Extended types ── */
interface ComisionListItemExtended extends ComisionListItem {
  monto_asesor?: number | null
  monto_convenio?: number | null
  es_avance?: boolean | null
  base?: number | null
  descuento_monto_aplicado?: number | null
  tipo_vehiculo?: 'MOTO' | 'VEHICULO' | null
  _selectable?: boolean
}

interface ComisionDetailExtended extends ComisionDetail {
  es_avance?: boolean | null
  base?: number | null
  descuento_monto_aplicado?: number | null
  tipo_vehiculo?: 'MOTO' | 'VEHICULO' | null
}

interface MetaMensualResumen extends MetaMensualRow {
  meta_global_rtm?: number | null
  porcentaje_comision?: number | null
}

interface PrintGroup {
  key: string
  nombre: string
  medioPago: string | null
  telefono: string | null
  esConvenio: boolean
  items: ComisionListItemExtended[]
  motosCount: number
  vehiculosCount: number
  totalIncentivo: number
  totalDateo: number
}

interface ConfirmComprobanteGroup {
  key: string
  nombre: string
  motosCount: number
  vehiculosCount: number
  totalDateo: number
  totalIncentivo: number
  esConvenio: boolean
  beneficiarioId: number | null
  medioPago: string | null
  telefono: string | null
  comisionIds: number[]
  placas: string[]
}

/* ── Estado general ── */
const activeTab = ref<'detalle' | 'metas' | 'historial'>('detalle')
const showFilters = ref(true)

const filters = ref<{
  desde: string
  hasta: string
  asesorId: number | null
  convenioId: number | null
  estado: ComisionEstado | ''
  tipoVehiculo: 'MOTO' | 'VEHICULO' | ''
  descuentoCodigo: string
  tipoAsesor: '' | 'ASESOR_COMERCIAL' | 'ASESOR_CONVENIO' | 'CONVENIO'
  tipoCaptacion: '' | 'NUEVO_DIRECTO' | 'CONVENIO'
  placa: string
  /** 🆕 '' = todas · con_ticket · sin_comision_ticket */
  origen: '' | 'con_ticket' | 'sin_comision_ticket'
}>({
  desde: '',
  hasta: '',
  asesorId: null,
  convenioId: null,
  estado: '',
  tipoVehiculo: '',
  descuentoCodigo: '',
  tipoAsesor: '',
  tipoCaptacion: '',
  placa: '',
  origen: '',
})

const activeFiltersCount = computed(() =>
  [filters.value.desde, filters.value.hasta, filters.value.asesorId, filters.value.convenioId,
   filters.value.estado, filters.value.tipoVehiculo, filters.value.descuentoCodigo,
   filters.value.origen]
   .filter(Boolean).length
)

// 🆕 Filtro "Origen" (ticket de Excepción de Dateo).
const origenItems = [
  { label: 'Todas', value: '' },
  { label: 'Con ticket', value: 'con_ticket' },
  { label: 'Sin comisión por ticket', value: 'sin_comision_ticket' },
]

/* 🆕 Confirmación de montos contra la decisión de un ticket "sin comisión" */
const confirmacionSinComision = ref<{
  visible: boolean
  conflicto: ConflictoSinComision | null
  resolver: ((ok: boolean) => void) | null
}>({ visible: false, conflicto: null, resolver: null })
function pedirConfirmacionSinComision(c: ConflictoSinComision) {
  return new Promise<boolean>((resolve) => {
    confirmacionSinComision.value = { visible: true, conflicto: c, resolver: resolve }
  })
}
function responderSinComision(ok: boolean) {
  const r = confirmacionSinComision.value.resolver
  confirmacionSinComision.value = { visible: false, conflicto: null, resolver: null }
  r?.(ok)
}

/* ── Scroll horizontal sincronizado (barra arriba + tabla ancha) ── */
const scrollWrapper = ref<HTMLDivElement | null>(null)
const scrollTop = ref<HTMLDivElement | null>(null)
const scrollContent = ref<HTMLDivElement | null>(null)
const innerWidth = ref(0)
let tableResizeObserver: ResizeObserver | null = null

function syncScroll(source: 'top' | 'content') {
  if (!scrollTop.value || !scrollContent.value) return
  if (source === 'top') {
    scrollContent.value.scrollLeft = scrollTop.value.scrollLeft
  } else {
    scrollTop.value.scrollLeft = scrollContent.value.scrollLeft
  }
}

/*
 * innerWidth alimenta la barra de scroll falsa de arriba (scroll-top):
 * antes era un valor fijo en 1400 que coincidía por casualidad con el
 * min-width fijo de la tabla. Ahora que la tabla se dimensiona por su
 * contenido real (sin min-width forzado), se mide con ResizeObserver
 * sobre el <table> real para que la barra de arriba siempre coincida
 * con el ancho verdadero, sin importar cuántas columnas quepan.
 */
function updateInnerWidth() {
  const table = scrollContent.value?.querySelector('table')
  if (table) innerWidth.value = table.scrollWidth
}

onMounted(() => {
  scrollTop.value?.addEventListener('scroll', () => syncScroll('top'))
  nextTick(() => {
    const table = scrollContent.value?.querySelector('table')
    updateInnerWidth()
    if (table) {
      tableResizeObserver = new ResizeObserver(updateInnerWidth)
      tableResizeObserver.observe(table)
    }
  })
})

onUnmounted(() => {
  tableResizeObserver?.disconnect()
})

/* ── Tabla detalle ── */
const headers = [
  { title: 'ID', key: 'id', sortable: true },
  { title: 'Estado', key: 'estado', sortable: true },
  { title: 'Vehículo', key: 'tipo_vehiculo', sortable: false },
  { title: 'Tipo cliente', key: 'tipo_cliente', sortable: false },
  // 🆕 Caso y regla con la que se calculó (el desglose completo, en el detalle)
  { title: 'Cálculo', key: 'calculo', sortable: false },
  { title: 'Turno', key: 'turno', sortable: false },
  { title: 'Asesor', key: 'asesor', sortable: false },
  { title: 'Convenio', key: 'convenio', sortable: false },
  { title: 'Descuento', key: 'descuento', sortable: false },
  { title: 'Descuento en caja', key: 'descuento_caja', sortable: false },
  // 🆕 Consecutivo del descuento (del ticket); "—" si no hay ticket o es anterior a la función
  {
    title: 'Consec. descuento',
    key: 'consecutivo_descuento',
    sortable: false,
    value: (item: ComisionListItemExtended) => item.consecutivo_descuento ?? '—',
  },
  { title: 'Dateo', key: 'valor_unitario', sortable: true },
  { title: 'Incentivo', key: 'valor_cliente', sortable: false },
  { title: 'Total', key: 'valor_total', sortable: true },
  { title: 'Fecha', key: 'generado_at', sortable: true },
  { title: 'Rep General', key: 'rep_general', sortable: false },
  { title: 'Acciones', key: 'acciones', sortable: false, align: 'end' as const },
]

const rows = ref<ComisionListItemExtended[]>([])
const totalItems = ref(0)
const page = ref(1)
const itemsPerPage = ref(10)
const sortBy = ref<Array<{ key: string; order: 'asc' | 'desc' }>>([{ key: 'id', order: 'desc' }])
const loading = ref(false)

const selectedIds = ref<ComisionListItemExtended[]>([])
const selectedItemsData = computed<ComisionListItemExtended[]>(() => selectedIds.value)

const filteredRows = computed<ComisionListItemExtended[]>(() => {
  let items = rows.value

  // NOTA: el filtro por descuentoCodigo sigue siendo client-side sobre la
  // página ya paginada (bug conocido, pendiente aparte — no incluido en este
  // lote). El filtro por tipoAsesor ya se envía al backend (ver loadItems),
  // así que rows.value ya viene filtrado por tipo y no hay que repetirlo acá.
  if (filters.value.descuentoCodigo) {
    const codigo = filters.value.descuentoCodigo.toUpperCase()
    items = items.filter((item) => item.descuento?.codigo?.toUpperCase() === codigo)
  }

  return items.map((item) => ({
    ...item,
    _selectable: item.estado === 'PENDIENTE' || item.estado === 'APROBADA',
  }))
})

const totalSeleccionado = computed(() =>
  selectedItemsData.value.reduce((acc, i) => acc + calcTotalItem(i), 0)
)

const canAprobarSelected = computed(() =>
  selectedItemsData.value.some((i) => i.estado === 'PENDIENTE')
)
const canPagarSelected = computed(() =>
  selectedItemsData.value.some((i) => i.estado === 'PENDIENTE' || i.estado === 'APROBADA')
)

/* ── Resumen agregado (tarjetas KPI: tipo de captación / estado) ──
   A propósito, esta llamada NUNCA incluye filters.value.estado: las
   tarjetas (tipo de captación, por estado, total generado) deben mostrar
   siempre los números reales completos, sin colapsar cuando el usuario
   hace clic en una tarjeta de estado (eso solo filtra la tabla de abajo,
   vía filtrarPorEstadoComision -> applyFilters -> loadItems). */
const resumenBucketVacio = { cantidad: 0, monto: 0 }
const resumenComisiones = ref<ResumenComisionesResponse | null>(null)
const resumenComisionesLoading = ref(false)

async function loadResumen() {
  resumenComisionesLoading.value = true
  try {
    resumenComisiones.value = await getResumenComisiones({
      desde: filters.value.desde || undefined,
      hasta: filters.value.hasta || undefined,
      asesorId: filters.value.asesorId || undefined,
      convenioId: filters.value.convenioId || undefined,
      tipoVehiculo: (filters.value.tipoVehiculo as 'MOTO' | 'VEHICULO') || undefined,
      placa: filters.value.placa || undefined,
      tipoAsesor: filters.value.tipoAsesor || undefined,
      origen: filters.value.origen || undefined,
    })
  } catch {
    resumenComisiones.value = null
  } finally {
    resumenComisionesLoading.value = false
  }
}

const resumenPorTipo = computed(
  () =>
    resumenComisiones.value?.por_tipo_captacion ?? {
      nuevo_directo: resumenBucketVacio,
      convenio: resumenBucketVacio,
      total: resumenBucketVacio,
    }
)
const resumenPorDescuentos = computed(
  () =>
    resumenComisiones.value?.resumen_descuentos ?? {
      total: { cantidad: 0, monto: 0 },
      por_tipo: [] as { descuento_id: number; nombre: string; cantidad: number; monto: number }[],
    }
)
const resumenPorEstadoComisiones = computed(
  () =>
    resumenComisiones.value?.por_estado ?? {
      PENDIENTE: resumenBucketVacio,
      APROBADA: resumenBucketVacio,
      PAGADA: resumenBucketVacio,
      ANULADA: resumenBucketVacio,
      total: resumenBucketVacio,
    }
)

// Suma Pendiente+Aprobada+Pagada (excluye Anulada) — resumenComisiones ya no
// depende de filters.value.estado, así que esto tampoco cambia con el clic.
const totalGeneradoSinAnuladas = computed(() => {
  const r = resumenComisiones.value?.por_estado
  if (!r) return { cantidad: 0, monto: 0 }
  return {
    cantidad: r.PENDIENTE.cantidad + r.APROBADA.cantidad + r.PAGADA.cantidad,
    monto: r.PENDIENTE.monto + r.APROBADA.monto + r.PAGADA.monto,
  }
})

function filtrarPorEstadoComision(estado: ComisionEstado) {
  filters.value.estado = estado
  applyFilters()
}

// Igual que filtrarPorEstadoComision: filtra la tabla/acordeón de abajo,
// pero las tarjetas de arriba (resumenPorTipo, resumenPorEstadoComisiones,
// totalGeneradoSinAnuladas) no cambian porque loadResumen() nunca envía
// tipoCaptacion (ver nota en loadResumen).
function filtrarPorTipoCaptacion(tipo: 'NUEVO_DIRECTO' | 'CONVENIO') {
  filters.value.tipoCaptacion = filters.value.tipoCaptacion === tipo ? '' : tipo
  applyFilters()
}

/* ── Resumen por asesor (lista expandible, pagos masivos) ── */
const resumenPorAsesorList = ref<ResumenAsesorItem[]>([])
const resumenPorAsesorLoading = ref(false)
const panelAbierto = ref<string | null>(null)

interface PanelDetalleState {
  loading: boolean
  rows: ComisionListItemExtended[]
  /** true si se alcanzó PANEL_DETALLE_MAX_PAGINAS sin agotar el resultado real */
  truncado: boolean
  totalReal: number
}
const panelDetalle = ref<PanelDetalleState>({ loading: false, rows: [], truncado: false, totalReal: 0 })
const panelSeleccionIds = ref<ComisionListItemExtended[]>([])

function panelKey(item: ResumenAsesorItem): string {
  // Agrupado: en los tabs de asesor la clave es el asesor; en CONVENIO,
  // como una fila ahora puede combinar varios asesores, la clave es el convenio.
  return filters.value.tipoAsesor === 'CONVENIO' ? `cv-${item.convenio_id}` : `as-${item.asesor_id}`
}
function nombreItem(item: ResumenAsesorItem): string {
  return filters.value.tipoAsesor === 'CONVENIO' ? (item.convenio_nombre ?? '—') : item.asesor_nombre
}

/**
 * El backend agrupa por (asesor, convenio, ...), así que un mismo asesor con
 * comisiones de varios convenios (o con y sin convenio) llega como varias
 * filas. Acá se consolida en una sola fila por asesor (o por convenio en el
 * tab CONVENIO, donde varios asesores pueden aportar al mismo convenio).
 */
const asesoresAgrupados = computed<ResumenAsesorItem[]>(() => {
  const map = new Map<string, ResumenAsesorItem>()

  for (const item of resumenPorAsesorList.value) {
    const key = panelKey(item)
    const existing = map.get(key)
    if (existing) {
      existing.pendientes += item.pendientes
      existing.aprobadas += item.aprobadas
      existing.pagadas += item.pagadas
      existing.total_por_pagar += item.total_por_pagar
      existing.total_pendiente += item.total_pendiente
      existing.total_aprobada += item.total_aprobada
    } else {
      map.set(key, { ...item })
    }
  }

  return Array.from(map.values()).sort((a, b) => b.total_por_pagar - a.total_por_pagar)
})

async function cargarResumenPorAsesor() {
  const tab = filters.value.tipoAsesor
  if (!tab) {
    resumenPorAsesorList.value = []
    return
  }
  resumenPorAsesorLoading.value = true
  panelAbierto.value = null
  try {
    const resp = await getResumenPorAsesor({
      tipo: tab,
      fechaInicio: filters.value.desde || undefined,
      fechaFin: filters.value.hasta || undefined,
      estado: filters.value.estado || undefined,
      tipoVehiculo: filters.value.tipoVehiculo || undefined,
      placa: filters.value.placa || undefined,
      asesorId: filters.value.asesorId || undefined,
      convenioId: filters.value.convenioId || undefined,
      tipoCaptacion: filters.value.tipoCaptacion || undefined,
    })
    resumenPorAsesorList.value = resp.asesores
  } catch (err) {
    resumenPorAsesorList.value = []
    snack.text = 'Error al cargar el resumen de asesores'
    snack.color = 'error'
    snack.show = true
  } finally {
    resumenPorAsesorLoading.value = false
  }
}

// Tope de seguridad del loop multi-página: 20 páginas * 100 = 2000 filas.
// Si se alcanza sin agotar el resultado real, se marca panelDetalle.truncado
// para que el template avise y bloquee "Pagar todas" (ver PanelDetalleState).
const PANEL_DETALLE_MAX_PAGINAS = 20
const PANEL_DETALLE_PER_PAGE = 100

async function cargarPanelDetalle(item: ResumenAsesorItem) {
  panelDetalle.value = { loading: true, rows: [], truncado: false, totalReal: 0 }
  panelSeleccionIds.value = []
  try {
    // ASESOR_COMERCIAL/ASESOR_CONVENIO: la fila es por asesor (puede abarcar
    // varios convenios) -> filtrar solo por asesorId, sin acotar convenio.
    // CONVENIO: la fila es por convenio (puede abarcar varios asesores) ->
    // filtrar solo por convenioId, sin acotar asesor.
    const baseQuery: Record<string, unknown> = {
      perPage: PANEL_DETALLE_PER_PAGE,
      desde: filters.value.desde || undefined,
      hasta: filters.value.hasta || undefined,
      estado: filters.value.estado || undefined,
      tipoVehiculo: filters.value.tipoVehiculo || undefined,
      placa: filters.value.placa || undefined,
      tipoCaptacion: filters.value.tipoCaptacion || undefined,
    }
    if (filters.value.tipoAsesor === 'CONVENIO') {
      baseQuery.convenioId = item.convenio_id ?? undefined
    } else {
      baseQuery.asesorId = item.asesor_id
    }

    // Trae TODAS las páginas (el backend limita perPage a 100 por request),
    // no solo la primera — "Pagar todas" depende de tener el set completo,
    // no solo lo que entra en una página.
    let acumulado: ComisionListItem[] = []
    let total = Infinity
    let pagina = 1
    let truncado = false
    while (acumulado.length < total && pagina <= PANEL_DETALLE_MAX_PAGINAS) {
      const res = await listComisiones({ ...baseQuery, page: pagina } as any)
      acumulado = acumulado.concat(res.data)
      total = res.total
      if (res.data.length === 0) break
      pagina++
    }
    if (acumulado.length < total) truncado = true

    if (truncado) {
      snack.text = `Se muestran las primeras ${acumulado.length} comisiones de ${total} totales — usa filtros más específicos (fechas, estado) para ver el resto.`
      snack.color = 'warning'
      snack.show = true
    }

    panelDetalle.value = {
      loading: false,
      rows: acumulado.map((r) => ({ ...r, _selectable: r.estado === 'PENDIENTE' || r.estado === 'APROBADA' })),
      truncado,
      totalReal: total,
    }
  } catch (err) {
    panelDetalle.value = { loading: false, rows: [], truncado: false, totalReal: 0 }
    snack.text = 'Error al cargar el detalle del asesor'
    snack.color = 'error'
    snack.show = true
  }
}

watch(panelAbierto, (key) => {
  if (!key) {
    panelDetalle.value = { loading: false, rows: [], truncado: false, totalReal: 0 }
    panelSeleccionIds.value = []
    return
  }
  const item = asesoresAgrupados.value.find((i) => panelKey(i) === key)
  if (item) cargarPanelDetalle(item)
})

function onCambiarTabTipo() {
  panelAbierto.value = null
  page.value = 1
  loadItems()
  loadResumen()
  if (filters.value.tipoAsesor) cargarResumenPorAsesor()
  else resumenPorAsesorList.value = []
}

const panelPuedeAprobar = computed(() => panelSeleccionIds.value.some((i) => i.estado === 'PENDIENTE'))
const panelPuedePagar = computed(() =>
  panelSeleccionIds.value.some((i) => i.estado === 'PENDIENTE' || i.estado === 'APROBADA')
)
const panelSeleccionTotal = computed(() => panelSeleccionIds.value.reduce((acc, i) => acc + calcTotalItem(i), 0))

function panelConfirmarAprobar(item: ResumenAsesorItem) {
  const elegibles = panelSeleccionIds.value.filter((i) => i.estado === 'PENDIENTE')
  abrirDialogAccionMasiva(
    'APROBAR',
    elegibles.map((i) => i.id),
    elegibles.reduce((acc, i) => acc + calcTotalItem(i), 0),
    nombreItem(item),
    'PANEL_ASESOR'
  )
}
function panelConfirmarPagar(item: ResumenAsesorItem) {
  const elegibles = panelSeleccionIds.value.filter((i) => i.estado === 'PENDIENTE' || i.estado === 'APROBADA')
  abrirDialogAccionMasiva(
    'PAGAR',
    elegibles.map((i) => i.id),
    elegibles.reduce((acc, i) => acc + calcTotalItem(i), 0),
    nombreItem(item),
    'PANEL_ASESOR'
  )
}

async function pagarTodasDelPanel(item: ResumenAsesorItem) {
  panelAbierto.value = panelKey(item)
  await cargarPanelDetalle(item)
  // No pagar "todas" si el fetch se truncó (tope de seguridad de páginas):
  // pagar solo lo cargado sería pagar de menos sin que el usuario lo note.
  if (panelDetalle.value.truncado) {
    snack.text = `"Pagar todas" se bloqueó: solo se cargaron ${panelDetalle.value.rows.length} de ${panelDetalle.value.totalReal} comisiones de este asesor. Aplica filtros más específicos (fechas, estado) para reducir el volumen antes de pagar en masa.`
    snack.color = 'error'
    snack.show = true
    return
  }
  const elegibles = panelDetalle.value.rows.filter((r) => r.estado === 'PENDIENTE' || r.estado === 'APROBADA')
  panelSeleccionIds.value = elegibles
  panelConfirmarPagar(item)
}

/* ── Tabla metas ── */
const metaHeaders = [
  { title: 'Asesor', key: 'asesor' },
  { title: 'RTM Motos', key: 'rtm_motos' },
  { title: 'RTM Vehículos', key: 'rtm_vehiculos' },
  { title: 'Total RTM', key: 'total_rtm' },
  { title: 'Meta facturación RTM', key: 'meta_rtm' },
  { title: '% Avance', key: 'avance' },
  { title: 'Faltante ($)', key: 'faltante' },
  { title: '% Comisión Meta', key: 'porcentaje_comision_meta' },
  { title: 'Comisión estimada', key: 'comision_estimada' },
]

const metaRows = ref<MetaMensualRow[]>([])
const metaLoading = ref(false)
const valorRtmMoto = ref(126100)
const valorRtmVehiculo = ref(208738)

/* ── Catálogos ── */
const asesoresLoading = ref(false)
const conveniosLoading = ref(false)
const allAsesores = ref<{ id: number; nombre: string; tipo: string; medioPago?: string | null; telefono?: string | null }[]>([])
const conveniosItems = ref<ConvenioItem[]>([])



const agentesVisiblesFiltro = computed(() => {
  const tipo = filters.value.tipoAsesor
  if (!tipo || tipo === 'CONVENIO') return allAsesores.value
  return allAsesores.value.filter((a) => {
    const u = (a.tipo ?? '').toUpperCase()
    if (tipo === 'ASESOR_COMERCIAL') return !u.includes('CONVENIO')
    if (tipo === 'ASESOR_CONVENIO') return u.includes('CONVENIO')
    return true
  })
})

const conveniosFiltroComercial = ref<{ id: number; nombre: string }[]>([])
const conveniosFiltroLoading = ref(false)

async function onFiltroAsesorChange(asesorId: number | null) {
  filters.value.convenioId = null
  conveniosFiltroComercial.value = []
  if (asesorId && filters.value.tipoAsesor === 'ASESOR_COMERCIAL') {
    conveniosFiltroLoading.value = true
    try {
      conveniosFiltroComercial.value = await listConveniosDeAsesor(asesorId)
    } finally {
      conveniosFiltroLoading.value = false
    }
  }
  page.value = 1
  loadItems()
  loadResumen()
  if (filters.value.tipoAsesor) cargarResumenPorAsesor()
}

const descuentosLoading = ref(false)
const descuentosItems = ref<{ codigo: string; label: string }[]>([])
const allDescuentos = ref<{ id: number; codigo: string; nombre: string }[]>([])
const conveniosAsignadosEdit = ref<{ id: number; nombre: string }[]>([])
const conveniosEditLoading = ref(false)

const estadoItems = [
  { label: 'Pendiente', value: 'PENDIENTE' },
  { label: 'Aprobada', value: 'APROBADA' },
  { label: 'Pagada', value: 'PAGADA' },
  { label: 'Anulada', value: 'ANULADA' },
]

const tipoVehiculoItems = [
  { label: '🏍️ Moto', value: 'MOTO' },
  { label: '🚗 Vehículo', value: 'VEHICULO' },
]

const totalPagina = computed(() => filteredRows.value.reduce((acc, r) => acc + calcTotalItem(r), 0))
const pendientesPagina = computed(() => filteredRows.value.filter((r) => r.estado === 'PENDIENTE').length)
const pagadasPagina = computed(() => filteredRows.value.filter((r) => r.estado === 'PAGADA').length)

/* ── Print dialog ── */
interface PrintDialogState {
  visible: boolean
  items: ComisionListItemExtended[]
  groups: PrintGroup[]
  fechaGeneracion: string
  estadoPagado: string
  comprobantes: ComprobantePagoDto[]
  totalMotos: number
  totalVehiculos: number
  totalGeneral: number
  totalDateoGlobal: number
  totalIncentivoGlobal: number
}

const printDialog = ref<PrintDialogState>({
  visible: false,
  items: [],
  groups: [],
  fechaGeneracion: '',
  estadoPagado: '',
  comprobantes: [],
  totalMotos: 0,
  totalVehiculos: 0,
  totalGeneral: 0,
  totalDateoGlobal: 0,
  totalIncentivoGlobal: 0,
})

/* ── Confirm comprobante ── */
const confirmComprobante = ref<{
  visible: boolean
  loading: boolean
  groups: ConfirmComprobanteGroup[]
  totalGeneral: number
  totalComisiones: number
  notas: string
}>({
  visible: false,
  loading: false,
  groups: [],
  totalGeneral: 0,
  totalComisiones: 0,
  notas: '',
})

/* ── Helpers ── */
function tipoClienteLabel(turno?: TurnoLight | null): string {
  if (!turno) return '—'
  if (turno.es_recuperacion) return '💛 Recuperación'
  if (turno.es_recurrente) return '🔄 Recurrente'
  return '🆕 Nuevo'
}

function tipoClienteColor(turno?: TurnoLight | null): string {
  if (!turno) return 'grey'
  if (turno.es_recuperacion) return 'amber-darken-2'
  if (turno.es_recurrente) return 'warning'
  return 'success'
}



function calcTotalItem(item: ComisionListItemExtended): number {
  if (item.monto_asesor != null && item.monto_convenio != null) {
    return Number(item.monto_asesor) + Number(item.monto_convenio)
  }
  return item.valor_total || 0
}

function calcTotalDetalle(item: ComisionDetailExtended | null): number {
  if (!item) return 0
  if (item.monto_asesor != null && item.monto_convenio != null) {
    return Number(item.monto_asesor) + Number(item.monto_convenio)
  }
  return item.valor_total || 0
}

/** Convierte el GROUP_CONCAT de estados de una fila agregada ("PENDIENTE,APROBADA") en la lista de valores distintos, para pintar un chip por cada uno en vez de mostrar el texto plano. */
function estadosDistintos(estados: string): ComisionEstado[] {
  return [...new Set(estados.split(',').filter(Boolean))] as ComisionEstado[]
}

function estadoColor(e: ComisionEstado) {
  switch (e) {
    case 'PENDIENTE': return 'warning'
    case 'APROBADA': return 'info'
    case 'PAGADA': return 'success'
    case 'ANULADA': return 'error'
    default: return undefined
  }
}

/**
 * dd/mm/aaaa hh:mm am/pm, SIEMPRE en hora de Bogotá (UTC-5, sin horario de
 * verano) sin importar la zona horaria del navegador — usa timeZone fijo en
 * vez de confiar en el default local, que antes causaba desfases de horas
 * cuando el valor venía en UTC (sufijo Z) y el navegador no estaba en
 * hora de Colombia. Se arma manualmente con formatToParts (locale en-US
 * solo para obtener "AM"/"PM" limpio, sin puntos) para no depender del
 * orden/puntuación que da 'es-CO' (que devuelve "a. m."/"p. m.").
 */
function formatDate(value?: string | null) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Bogota',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: true,
  }).formatToParts(d)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  const ampm = get('dayPeriod').toLowerCase().replace(/\./g, '')
  return `${get('day')}/${get('month')}/${get('year')} ${get('hour')}:${get('minute')} ${ampm}`
}
/* ── Editar comisión ── */
const editDialog = ref<{
  visible: boolean
  loading: boolean
  item: ComisionListItemExtended | null
  observacionOriginal: string
  form: {
    tipoAsesor: '' | 'COMERCIAL' | 'CONVENIO'
    asesorId: number | null
    convenioId: number | null
    montoAsesor: string
    montoConvenio: string
    tipoCliente: 'NUEVO' | 'RECURRENTE' | 'RECUPERACION'
    descuentoId: number | null
    observacionDateo: string
  }
}>({
  visible: false,
  loading: false,
  item: null,
  observacionOriginal: '',
  form: {
    tipoAsesor: '',
    asesorId: null,
    convenioId: null,
    montoAsesor: '',
    montoConvenio: '',
    tipoCliente: 'NUEVO',
    descuentoId: null,
    observacionDateo: '',
  },
})

// Asesores comerciales para el select del diálogo
const asesoresComerciales2 = computed(() =>
  allAsesores.value.filter(a => {
    const t = (a.tipo ?? '').toUpperCase()
    return !t.includes('CONVENIO')
  })
)

// Asesores convenio para el select del diálogo
const asesoresConvenio2 = computed(() =>
  allAsesores.value.filter(a => {
    const t = (a.tipo ?? '').toUpperCase()
    return t.includes('CONVENIO')
  })
)

// Convenios disponibles en el diálogo según tipo
const conveniosParaEdicion = computed(() => {
  if (editDialog.value.form.tipoAsesor === 'COMERCIAL') return conveniosAsignadosEdit.value
  if (editDialog.value.form.tipoAsesor === 'CONVENIO') return conveniosItems.value
  return []
})

function inferTipoAsesor(item: ComisionListItemExtended): '' | 'COMERCIAL' | 'CONVENIO' {
  if (!item.asesor) return ''
  const t = (item.asesor.tipo ?? '').toUpperCase()
  if (t.includes('CONVENIO')) return 'CONVENIO'
  return 'COMERCIAL'
}

function inferTipoCliente(
  turno?: { es_recurrente?: boolean; es_recuperacion?: boolean } | null
): 'NUEVO' | 'RECURRENTE' | 'RECUPERACION' {
  if (turno?.es_recuperacion) return 'RECUPERACION'
  if (turno?.es_recurrente) return 'RECURRENTE'
  return 'NUEVO'
}

async function cargarConveniosDeAsesor(asesorId: number | null) {
  conveniosAsignadosEdit.value = []
  if (!asesorId) return
  conveniosEditLoading.value = true
  try {
    conveniosAsignadosEdit.value = await listConveniosDeAsesor(asesorId)
  } finally {
    conveniosEditLoading.value = false
  }
}

function onTipoAsesorChange() {
  // Al cambiar tipo, resetear asesor y convenio
  editDialog.value.form.asesorId = null
  editDialog.value.form.convenioId = null
  conveniosAsignadosEdit.value = []
}

async function onAsesorEditChange(asesorId: number | null) {
  editDialog.value.form.convenioId = null
  conveniosAsignadosEdit.value = []
  if (!asesorId) return

  if (editDialog.value.form.tipoAsesor === 'COMERCIAL') {
    // Cargar convenios asignados a este comercial
    await cargarConveniosDeAsesor(asesorId)
  } else if (editDialog.value.form.tipoAsesor === 'CONVENIO') {
    // Para asesor convenio el backend asigna el convenio por nombre,
    // no se muestra al usuario ni se envía desde el frontend
    editDialog.value.form.convenioId = null
  }
}

async function abrirEditar(item: ComisionListItemExtended) {
  const tipoAsesor = inferTipoAsesor(item)
  const obsOriginal = (item as any).dateo_observacion ?? ''

  const descuentoActual = item.descuento?.id
    ?? allDescuentos.value.find(d => d.codigo === item.descuento?.codigo)?.id
    ?? null

  editDialog.value = {
    visible: true,
    loading: false,
    item,
    observacionOriginal: obsOriginal,
    form: {
      tipoAsesor,
      asesorId: item.asesor?.id ?? null,
      convenioId: item.convenio?.id ?? null,
      montoAsesor: String(item.monto_asesor ?? item.valor_unitario ?? 0),
      montoConvenio: String(item.monto_convenio ?? item.valor_cliente ?? 0),
      tipoCliente: inferTipoCliente(item.turno),
      descuentoId: descuentoActual,
      observacionDateo: obsOriginal,
    },
  }

  // Cargar convenios si es comercial con asesor ya asignado
  if (tipoAsesor === 'COMERCIAL' && item.asesor?.id) {
    await cargarConveniosDeAsesor(item.asesor.id)
  }
}

async function guardarEdicion() {
  const { item, form } = editDialog.value
  if (!item) return
  editDialog.value.loading = true
  try {
    const hecho = await conConfirmacionSinComision(
      (confirmar) =>
        patchComisionEditar(item.id, {
          asesor_id: form.asesorId,
          convenio_id: form.convenioId,
          monto_asesor: Number(form.montoAsesor) || 0,
          monto_convenio: Number(form.montoConvenio) || 0,
          tipo_cliente: form.tipoCliente,
          descuento_id: form.descuentoId,
          dateo_observacion: form.observacionDateo.trim() || null,
          ...(confirmar ? { confirmar_excepcion: true } : {}),
        }),
      pedirConfirmacionSinComision,
    )
    // Canceló en el diálogo del ticket "sin comisión": el formulario queda abierto.
    if (!hecho) return
    editDialog.value.visible = false
    await loadItems()
  } finally {
    editDialog.value.loading = false
  }
}
/* ── Carga de datos ── */
async function loadCatalogos() {
  asesoresLoading.value = true
  conveniosLoading.value = true
  descuentosLoading.value = true
  try {
    const [asesores, convenios, descuentos] = await Promise.all([
      listAgentesCaptacion(),
      listConvenios(),
      listDescuentos(),
    ])
    allAsesores.value = asesores
    conveniosItems.value = convenios
    descuentosItems.value = descuentos.map((d) => ({ codigo: d.codigo, label: d.nombre }))
    allDescuentos.value = descuentos.map((d) => ({ id: d.id, codigo: d.codigo, nombre: d.nombre }))
  } finally {
    asesoresLoading.value = false
    conveniosLoading.value = false
    descuentosLoading.value = false
  }
}

async function loadItems() {
  loading.value = true
  try {
    const sort = Array.isArray(sortBy.value) && sortBy.value[0]
      ? sortBy.value[0]
      : { key: 'id', order: 'desc' as const }

    const res = await listComisiones({
  page: page.value,
  perPage: itemsPerPage.value,
  desde: filters.value.desde || undefined,
  hasta: filters.value.hasta || undefined,
  asesorId: filters.value.asesorId || undefined,
  convenioId: filters.value.convenioId || undefined,
  estado: filters.value.estado || undefined,
  tipoVehiculo: (filters.value.tipoVehiculo as 'MOTO' | 'VEHICULO') || undefined,
  placa: filters.value.placa || undefined,
  tipoAsesor: filters.value.tipoAsesor || undefined,
  tipoCaptacion: filters.value.tipoCaptacion || undefined,
  origen: filters.value.origen || undefined,
  sortBy: sort.key,
  order: sort.order,
})
    rows.value = res.data as ComisionListItemExtended[]
    totalItems.value = res.total
  } catch {
    rows.value = []
    totalItems.value = 0
  } finally {
    loading.value = false
  }
}

function applyFilters() {
  page.value = 1
  selectedIds.value = []
  loadItems()
  loadResumen()
  if (filters.value.tipoAsesor) cargarResumenPorAsesor()
}

/* ── Modal Liquidación RTM ── */
// El desglose "por canal" es "¿Cómo se enteró de nosotros?" del turno: el
// backend manda las filas en orden fijo con su nombre (nombreCanalReporte).

/** Ayuda del chip "Pendiente" de la columna "Cédula convenio" (modal
 * Liquidación RTM y Trazabilidad; regla en formatearCedulaConvenio). */
const CEDULA_PENDIENTE_AYUDA =
  'Cédula sin registrar o temporal (9999…): hay que actualizarla en el convenio'

/** Clasificación de negocio de la placa en el drill-down (Comerciales /
 * Asesores Convenio / Convenios) — derivada de turnos_rtms.es_recurrente/
 * es_recuperacion (histórico completo, no depende de reglaAplicada). */
const ESCENARIO_LABELS: Record<string, string> = {
  NUEVO: 'Nuevo directo',
  RECURRENTE: 'Recurrente',
  RECUPERACION: 'Recuperación',
}
const CONTINUIDAD_LABELS: Record<string, string> = {
  CONTINUA: 'Continúa',
  ROTA: 'Rota',
  SIN_EVIDENCIA: 'Sin evidencia',
}

/** Tooltip de método de pago del convenio — se muestra con un ícono junto
 * al Estado en vez de una columna nueva, para no volver a saturar la tabla
 * tras la simplificación ya hecha. ("Reporta" se investigó y se descartó:
 * es un campo de ruteo interno inconsistente, no se muestra en ningún lado.) */
function tienePagoConvenio(p: any): boolean {
  return Boolean(p.metodo_pago)
}
function metaPagoTooltip(p: any): string {
  return `Método de pago: ${p.metodo_pago}${p.numero_metodo_pago ? ` (${p.numero_metodo_pago})` : ''}`
}

interface LiquidacionState {
  open: boolean
  loading: boolean
  error: string
  desde: string
  hasta: string
  data: LiquidacionRtmResponse | null
}
const liquidacion = ref<LiquidacionState>({
  open: false,
  loading: false,
  error: '',
  desde: '',
  hasta: '',
  data: null,
})

/**
 * Toma una "foto" del rango de fecha vigente en la vista principal
 * (Diario/Semanal/Quincenal/Mensual o manual) al momento de abrir el modal.
 * No se recalcula si el filtro de la vista principal cambia con el modal
 * abierto — para ver otro período hay que cerrar, cambiar el filtro y
 * volver a abrir.
 */
async function abrirLiquidacion() {
  const usaFallbackAyer = !filters.value.desde && !filters.value.hasta
  const ayerISO = toISODate(calcularAyer())
  const desde = filters.value.desde || ayerISO
  const hasta = filters.value.hasta || ayerISO
  liquidacion.value = { open: true, loading: true, error: '', desde, hasta, data: null }
  liquidacionFiltroRapido.value = usaFallbackAyer ? 'DIA_ANTERIOR' : ''
  limpiarSeleccionLiquidacion()
  limpiarExpansionYExportLiquidacion()
  try {
    liquidacion.value.data = await getLiquidacionRtm(desde, hasta)
  } catch (err) {
    liquidacion.value.error = 'Error al cargar la liquidación RTM del período'
  } finally {
    liquidacion.value.loading = false
  }
}

/** Scroll suave a una sección del modal (barra "Ir a:") — el v-dialog es
 * scrollable, así que el overflow real está en v-card-text; scrollIntoView
 * lo resuelve solo contra ese ancestro, sin necesidad de refs/offsets manuales. */
function scrollToSeccionLiquidacion(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

/* ── Buscador del modal Liquidación RTM (placa o nombre) ──
 * Enfoque en 3 capas:
 *  A) nombre de asesor/convenio/canal/tipo de descuento — en memoria, sobre
 *     liquidacion.value.data, instantáneo.
 *  B) placa dentro de filas YA expandidas/cacheadas — también en memoria.
 *  C) SOLO si A+B no encontraron nada: golpea buscar-placa (debounce), que
 *     devuelve en qué sección(es) está la placa y auto-expande esas filas.
 * Las filas NO se filtran del array (v-for sigue sobre el array completo)
 * para no romper los índices de los que dependen liquidacionExpandido /
 * liquidacionSeleccionExport / liquidacionDetalleCache — se ocultan con
 * v-show por fila en el template. */
const liquidacionBusqueda = ref('')
const liquidacionBusquedaNormalizada = computed(() => liquidacionBusqueda.value.trim().toUpperCase())
const liquidacionBusquedaLoading = ref(false)
const liquidacionBusquedaSinResultados = ref(false)
const liquidacionBusquedaMatches = ref<LiquidacionBuscarPlacaMatch[]>([])
/** Placa a resaltar en las filas de detalle ya expandidas — se mantiene en
 * sync con el texto buscado sin importar si vino de B o de C; el template
 * simplemente resalta cualquier placa visible que la contenga. */
const liquidacionPlacaResaltada = computed(() => liquidacionBusquedaNormalizada.value)
let liquidacionBusquedaTimer: ReturnType<typeof setTimeout> | null = null

function textoBusquedaFila(seccion: SeccionModal, row: any): string {
  const partes = [
    row.asesor_nombre,
    row.convenio_nombre,
    row.asesor_comercial_nombre,
    seccion === 'canal' ? tituloCanalReporte(row) : null,
    seccion === 'descuentos' ? row.nombre : null,
  ]
  return partes.filter(Boolean).join(' ').toUpperCase()
}

function coincideMatchBusqueda(m: LiquidacionBuscarPlacaMatch, seccion: SeccionModal, row: any): boolean {
  if (m.seccion !== seccion) return false
  if (seccion === 'canal') return m.canal === row.canal
  if (seccion === 'descuentos') return m.codigo === row.codigo
  if (seccion === 'convenios') return m.convenio_id === row.convenio_id
  return m.asesor_id === row.asesor_id
}

/** true si la fila debe verse (v-show) dado el texto buscado — combina A+B+C. */
/** Filtro de estado de comisión (Pendiente/Aprobada/Pagada/Anulada) —
 * combina en AND con el buscador de texto. Se aplica en dos niveles:
 * 1) A nivel de PLACA (dentro del drill-down ya expandido) con
 *    filaPlacaVisiblePorEstado(), cableado en Comerciales, Asesores
 *    Convenio, Convenios y Descuentos.
 * 2) A nivel de FILA AGREGADA usando el campo `estados` (el mismo
 *    GROUP_CONCAT que ya alimenta la columna "Estados" en pantalla) — si
 *    ninguna placa de esa fila tiene el estado filtrado, se oculta la fila
 *    completa para no invitar a expandir algo que va a salir vacío. Canal
 *    y Descuentos no traen `estados` a nivel agregado, así que sus filas
 *    nunca se ocultan por esta vía (se filtran solo a nivel de placa). */
const OPCIONES_ESTADO_LIQUIDACION = [
  { title: 'Todos', value: '' },
  { title: 'Pendiente', value: 'PENDIENTE' },
  { title: 'Aprobada', value: 'APROBADA' },
  { title: 'Pagada', value: 'PAGADA' },
  { title: 'Anulada', value: 'ANULADA' },
]
const liquidacionFiltroEstado = ref<'' | 'PENDIENTE' | 'APROBADA' | 'PAGADA' | 'ANULADA'>('')

function filaPlacaVisiblePorEstado(estado: string | null | undefined): boolean {
  if (!liquidacionFiltroEstado.value) return true
  return estado === liquidacionFiltroEstado.value
}

function filaVisibleBusqueda(seccion: SeccionModal, idx: number): boolean {
  const row = filasSeccionModal(seccion)[idx]
  if (!row) return true

  if (liquidacionFiltroEstado.value && typeof row.estados === 'string') {
    if (!row.estados.split(',').includes(liquidacionFiltroEstado.value)) return false
  }

  const texto = liquidacionBusquedaNormalizada.value
  if (!texto) return true
  if (textoBusquedaFila(seccion, row).includes(texto)) return true // A
  const cache = liquidacionDetalleCache.get(`${seccion}-${idx}`)
  if (cache?.some((p: any) => (p.placa ?? '').toUpperCase().includes(texto))) return true // B
  return liquidacionBusquedaMatches.value.some((m) => coincideMatchBusqueda(m, seccion, row)) // C
}

/** true si A o B ya encontraron algo en CUALQUIER sección — si es así, C
 * (buscar-placa) ni se llama, tal como se pidió. */
function hayCoincidenciaLocalBusqueda(texto: string): boolean {
  for (const seccion of SECCIONES_MODAL) {
    const rows = filasSeccionModal(seccion)
    for (let i = 0; i < rows.length; i++) {
      if (textoBusquedaFila(seccion, rows[i]).includes(texto)) return true
      const cache = liquidacionDetalleCache.get(`${seccion}-${i}`)
      if (cache?.some((p: any) => (p.placa ?? '').toUpperCase().includes(texto))) return true
    }
  }
  return false
}

/** Expande (si no lo está ya) cada fila que matcheó por buscar-placa, y
 * scrollea a la sección de la primera coincidencia. */
async function expandirYScrollearMatchesBusqueda(matches: LiquidacionBuscarPlacaMatch[]) {
  let primeraSeccion: SeccionModal | null = null
  for (const m of matches) {
    const rows = filasSeccionModal(m.seccion)
    const idx = rows.findIndex((r: any) => coincideMatchBusqueda(m, m.seccion, r))
    if (idx === -1) continue
    if (!liquidacionExpandido.value[m.seccion].has(idx)) {
      await toggleExpandFilaLiquidacion(m.seccion, idx)
    }
    if (!primeraSeccion) primeraSeccion = m.seccion
  }
  if (primeraSeccion) {
    await nextTick()
    scrollToSeccionLiquidacion(`liq-seccion-${primeraSeccion}`)
  }
}

watch(liquidacionBusqueda, () => {
  liquidacionBusquedaMatches.value = []
  liquidacionBusquedaSinResultados.value = false
  liquidacionBusquedaLoading.value = false
  if (liquidacionBusquedaTimer) clearTimeout(liquidacionBusquedaTimer)

  const texto = liquidacionBusquedaNormalizada.value
  if (!texto) return
  if (hayCoincidenciaLocalBusqueda(texto)) return // A/B ya resolvieron — no golpea backend

  liquidacionBusquedaTimer = setTimeout(async () => {
    liquidacionBusquedaLoading.value = true
    try {
      const res = await getLiquidacionRtmBuscarPlaca(texto, liquidacion.value.desde, liquidacion.value.hasta)
      // Ignora la respuesta si el usuario ya cambió el texto mientras esperaba.
      if (liquidacionBusquedaNormalizada.value !== texto) return
      if (res.matches.length) {
        liquidacionBusquedaMatches.value = res.matches
        await expandirYScrollearMatchesBusqueda(res.matches)
      } else {
        liquidacionBusquedaSinResultados.value = true
      }
    } catch {
      if (liquidacionBusquedaNormalizada.value === texto) liquidacionBusquedaSinResultados.value = true
    } finally {
      if (liquidacionBusquedaNormalizada.value === texto) liquidacionBusquedaLoading.value = false
    }
  }, 400)
})

/** Recarga los datos del modal ya abierto (mismo rango), tras un pago. */
async function recargarLiquidacion() {
  if (!liquidacion.value.open) return
  try {
    liquidacion.value.data = await getLiquidacionRtm(liquidacion.value.desde, liquidacion.value.hasta)
  } catch {
    // si falla el refresh, se deja el dato anterior — el usuario puede cerrar y reabrir
  }
}

/* ── Selección y pago por sección dentro del modal de Liquidación ── */
type SeccionLiquidacion = 'comerciales' | 'asesoresConvenio' | 'convenios'
const liquidacionSel = ref<Record<SeccionLiquidacion, Set<number>>>({
  comerciales: new Set(),
  asesoresConvenio: new Set(),
  convenios: new Set(),
})
function limpiarSeleccionLiquidacion() {
  liquidacionSel.value = { comerciales: new Set(), asesoresConvenio: new Set(), convenios: new Set() }
}

function filasSeccion(seccion: SeccionLiquidacion) {
  if (!liquidacion.value.data) return []
  return seccion === 'comerciales'
    ? liquidacion.value.data.comerciales
    : seccion === 'asesoresConvenio'
      ? liquidacion.value.data.asesores_convenio
      : liquidacion.value.data.convenios
}

function toggleFila(seccion: SeccionLiquidacion, idx: number) {
  const set = liquidacionSel.value[seccion]
  if (set.has(idx)) set.delete(idx)
  else set.add(idx)
  // Forzar reactividad: Set mutado in-place no dispara render por sí solo en algunos casos.
  liquidacionSel.value = { ...liquidacionSel.value }
}

function indicesPagables(seccion: SeccionLiquidacion): number[] {
  return filasSeccion(seccion)
    .map((r, i) => (r.comision_ids_pagables.length ? i : -1))
    .filter((i) => i >= 0)
}

function seccionTodosSeleccionados(seccion: SeccionLiquidacion): boolean {
  const pagables = indicesPagables(seccion)
  if (!pagables.length) return false
  return pagables.every((i) => liquidacionSel.value[seccion].has(i))
}

function toggleSeleccionarTodos(seccion: SeccionLiquidacion) {
  const pagables = indicesPagables(seccion)
  const set = liquidacionSel.value[seccion]
  if (seccionTodosSeleccionados(seccion)) pagables.forEach((i) => set.delete(i))
  else pagables.forEach((i) => set.add(i))
  liquidacionSel.value = { ...liquidacionSel.value }
}

const SECCION_LIQUIDACION_LABEL: Record<SeccionLiquidacion, { singular: string; plural: string }> = {
  comerciales: { singular: 'asesor comercial', plural: 'asesores comerciales' },
  asesoresConvenio: { singular: 'asesor convenio', plural: 'asesores convenio' },
  convenios: { singular: 'convenio', plural: 'convenios' },
}

function resumenSeleccionSeccion(seccion: SeccionLiquidacion): { ids: number[]; total: number; nombre: string } {
  const rows = filasSeccion(seccion)
  const seleccionadas = [...liquidacionSel.value[seccion]].map((i) => rows[i]).filter(Boolean)
  const ids = seleccionadas.flatMap((r) => r.comision_ids_pagables)
  const total = seleccionadas.reduce((acc, r) => acc + (r.monto_pagable || 0), 0)
  const n = seleccionadas.length
  const label = SECCION_LIQUIDACION_LABEL[seccion]
  const nombre = n === 1 ? `1 ${label.singular}` : `${n} ${label.plural}`
  return { ids, total, nombre }
}

function pagarSeleccionSeccion(seccion: SeccionLiquidacion) {
  const { ids, total, nombre } = resumenSeleccionSeccion(seccion)
  if (!ids.length) return
  liquidacionPagoPendiente.value = seccion
  abrirDialogAccionMasiva('PAGAR', ids, total, nombre, 'MODAL_LIQUIDAR')
}
/** Marca si el diálogo de pago compartido fue abierto desde el modal de
 * Liquidación (y desde qué sección), para saber qué refrescar/limpiar al
 * confirmar — el resto de callers de abrirDialogAccionMasiva lo dejan null. */
const liquidacionPagoPendiente = ref<SeccionLiquidacion | null>(null)

/* ── Drill-down a placa (expandir fila) + selección de exportación ──
 * Ambos son transversales a las 4 tablas del modal (a diferencia de
 * liquidacionSel, que es "Pagar seleccionados" y sigue siendo estrictamente
 * por sección — no se toca nada de eso). 'canal' se agrega acá porque Por
 * canal de captación también entra al drill-down/export, aunque no
 * participa de Pagar Seleccionados (esa tabla nunca tuvo botón de pago). */
type SeccionModal = 'canal' | 'descuentos' | SeccionLiquidacion

function filasSeccionModal(seccion: SeccionModal): any[] {
  if (!liquidacion.value.data) return []
  if (seccion === 'canal') return liquidacion.value.data.por_canal
  if (seccion === 'descuentos') return liquidacion.value.data.descuentos
  return filasSeccion(seccion)
}

const SECCIONES_MODAL: SeccionModal[] = ['canal', 'descuentos', 'comerciales', 'asesoresConvenio', 'convenios']
function estadoVacioExport(): Record<SeccionModal, Set<number>> {
  return { canal: new Set(), descuentos: new Set(), comerciales: new Set(), asesoresConvenio: new Set(), convenios: new Set() }
}

/** Expandir/colapsar el drill-down de placas de una fila. */
const liquidacionExpandido = ref<Record<SeccionModal, Set<number>>>(estadoVacioExport())
const liquidacionDetalleLoading = ref<Record<string, boolean>>({})
// any[]: el array es homogéneo en runtime (todo LiquidacionPlacaComision,
// todo LiquidacionPlacaCanal o todo LiquidacionPlacaDescuento según la
// sección), pero forzar el tipo union obligaría a castear en cada acceso
// del template (p.comision_id/p.ticket_id/p.tiene_comision).
const liquidacionDetalleCache = new Map<string, any[]>()

function limpiarExpansionYExportLiquidacion() {
  liquidacionExpandido.value = estadoVacioExport()
  liquidacionDetalleLoading.value = {}
  liquidacionDetalleCache.clear()
  liquidacionSeleccionExport.value = estadoVacioExport()
  liquidacionBusqueda.value = ''
  liquidacionBusquedaMatches.value = []
  liquidacionBusquedaSinResultados.value = false
  liquidacionBusquedaLoading.value = false
  liquidacionFiltroEstado.value = ''
}

async function toggleExpandFilaLiquidacion(seccion: SeccionModal, idx: number) {
  const set = liquidacionExpandido.value[seccion]
  if (set.has(idx)) {
    set.delete(idx)
    liquidacionExpandido.value = { ...liquidacionExpandido.value }
    return
  }
  set.add(idx)
  liquidacionExpandido.value = { ...liquidacionExpandido.value }

  const key = `${seccion}-${idx}`
  if (liquidacionDetalleCache.has(key)) return
  liquidacionDetalleLoading.value = { ...liquidacionDetalleLoading.value, [key]: true }
  try {
    const row = filasSeccionModal(seccion)[idx]
    if (seccion === 'canal') {
      const res = await getLiquidacionRtmDetallePlacasCanal(row.canal, liquidacion.value.desde, liquidacion.value.hasta)
      liquidacionDetalleCache.set(key, res.placas)
    } else if (seccion === 'descuentos') {
      const res = await getLiquidacionRtmDetallePlacasDescuento(row.codigo, liquidacion.value.desde, liquidacion.value.hasta)
      liquidacionDetalleCache.set(key, res.placas)
    } else {
      const res = await getLiquidacionRtmDetallePlacas(row.comision_ids ?? [])
      liquidacionDetalleCache.set(key, res.placas)
    }
  } catch {
    liquidacionDetalleCache.set(key, [])
  } finally {
    liquidacionDetalleLoading.value = { ...liquidacionDetalleLoading.value, [key]: false }
  }
}
function liquidacionDetalleFilas(seccion: SeccionModal, idx: number) {
  return liquidacionDetalleCache.get(`${seccion}-${idx}`) ?? []
}

/** Selección transversal para "Exportar placas seleccionadas" — un solo
 * botón visible en el modal, no uno por sección. Cualquier fila es
 * seleccionable acá (a diferencia de liquidacionSel, que solo habilita
 * filas con comisiones pagables): exportar placas no depende del estado
 * de pago de la comisión. */
const liquidacionSeleccionExport = ref<Record<SeccionModal, Set<number>>>(estadoVacioExport())
function toggleFilaExport(seccion: SeccionModal, idx: number) {
  const set = liquidacionSeleccionExport.value[seccion]
  if (set.has(idx)) set.delete(idx)
  else set.add(idx)
  liquidacionSeleccionExport.value = { ...liquidacionSeleccionExport.value }
}
function seccionTodosSeleccionadosExport(seccion: SeccionModal): boolean {
  const filas = filasSeccionModal(seccion)
  if (!filas.length) return false
  return filas.every((_, i) => liquidacionSeleccionExport.value[seccion].has(i))
}
function toggleSeleccionarTodosExport(seccion: SeccionModal) {
  const filas = filasSeccionModal(seccion)
  const set = liquidacionSeleccionExport.value[seccion]
  if (seccionTodosSeleccionadosExport(seccion)) filas.forEach((_, i) => set.delete(i))
  else filas.forEach((_, i) => set.add(i))
  liquidacionSeleccionExport.value = { ...liquidacionSeleccionExport.value }
}

const totalSeleccionadosExport = computed(() =>
  SECCIONES_MODAL.reduce((acc, s) => acc + liquidacionSeleccionExport.value[s].size, 0)
)

/* ── Listado PDF de convenios: listas por medio de pago ──
 * tipo_listado lo calcula el backend desde convenios.metodo_pago (EFECTIVO,
 * TRANSFERENCIA; NULL/TARJETA/CHEQUE/otro → OTROS) y en_listado dice si el
 * convenio tiene algo que cancelar (es una fila del PDF). La tabla tiene una
 * fila por convenio + asesor comercial: conteos y selección van por
 * convenio_id (una fila del PDF por convenio). Reglas en ./listadoConvenios.
 * 'TODAS' es la vista de siempre: no genera PDF porque cada PDF es de una
 * sola lista. */
const LISTAS_CONVENIO: { valor: ListaConvenioChip; titulo: string }[] = [
  { valor: 'TODAS', titulo: 'Todas' },
  { valor: 'EFECTIVO', titulo: 'Efectivo' },
  { valor: 'TRANSFERENCIA', titulo: 'Transferencia' },
  { valor: 'OTROS', titulo: 'Otros / sin método' },
]
const NOMBRE_LISTA_CONVENIO: Record<TipoListadoConvenio, string> = {
  EFECTIVO: 'efectivo',
  TRANSFERENCIA: 'transferencia',
  OTROS: 'otros / sin método',
}
const listaConvenioActiva = ref<ListaConvenioChip>('TODAS')

function tituloListaConvenio(valor: ListaConvenioChip): string {
  return LISTAS_CONVENIO.find((l) => l.valor === valor)?.titulo ?? valor
}

function filaVisibleListaConvenio(r: LiquidacionConvenio): boolean {
  return filaVisibleEnLista(r, listaConvenioActiva.value)
}

/** Convenios distintos por chip (lo que sería una fila del PDF; "Todas" = la tabla). */
const conteoListasConvenio = computed(() => conteoListas(liquidacion.value.data?.convenios ?? []))

/** Convenios de la tabla sin nada que cancelar (todas ANULADAS o $0): solo se ven en "Todas". */
const conveniosSinListado = computed(() =>
  conveniosFueraDeListados(liquidacion.value.data?.convenios ?? [])
)

/** Marcados en "Exportar", visibles (búsqueda/estado y chip) y del PDF de la lista activa. */
const conveniosSeleccionadosListado = computed<number[]>(() =>
  idsParaListado(
    liquidacion.value.data?.convenios ?? [],
    liquidacionSeleccionExport.value.convenios,
    listaConvenioActiva.value,
    (i) => filaVisibleBusqueda('convenios', i)
  )
)

const listadoPdfLoading = ref(false)
async function generarListadoPdf() {
  const tipo = listaConvenioActiva.value
  // Doble clic o lista "Todas": no se llama al backend (no se asignan consecutivos).
  if (listadoPdfLoading.value || tipo === 'TODAS' || !liquidacion.value.data) return
  listadoPdfLoading.value = true
  try {
    const ids = conveniosSeleccionadosListado.value
    const res = await generarListadoConveniosPdf({
      fecha_inicio: liquidacion.value.desde,
      fecha_fin: liquidacion.value.hasta,
      tipo,
      ...(ids.length ? { convenio_ids: ids } : {}),
    })
    descargarBlob(res.blob, res.nombreArchivo)
    snack.text = textoAvisoListado(NOMBRE_LISTA_CONVENIO[tipo], res)
    snack.color = avisoListadoEsAdvertencia(res) ? 'warning' : 'success'
    snack.show = true
  } catch (e) {
    // 400 con "Todas las sedes" y 422 (convenio fuera de la lista, lista vacía):
    // el mensaje del backend/servicio ya es el que debe ver el usuario.
    snack.text = e instanceof Error ? e.message : 'Error al generar el listado PDF de convenios'
    snack.color = e instanceof ListadoConveniosError && e.status < 500 ? 'warning' : 'error'
    snack.show = true
  } finally {
    listadoPdfLoading.value = false
  }
}

const liquidacionExportLoading = ref(false)
async function exportarPlacasSeleccionadas() {
  if (!totalSeleccionadosExport.value || !liquidacion.value.data) return
  liquidacionExportLoading.value = true
  try {
    const data = liquidacion.value.data
    const secciones: ExportarPlacasBody['secciones'] = {}

    const canalIdx = [...liquidacionSeleccionExport.value.canal]
    if (canalIdx.length) {
      secciones.canal = canalIdx.map((i) => ({
        nombre: tituloCanalReporte(data.por_canal[i]),
        canal: data.por_canal[i].canal,
      }))
    }
    const descuentosIdx = [...liquidacionSeleccionExport.value.descuentos]
    if (descuentosIdx.length) {
      secciones.descuentos = descuentosIdx.map((i) => ({
        nombre: data.descuentos[i].nombre,
        codigo: data.descuentos[i].codigo,
      }))
    }
    const comercialesIdx = [...liquidacionSeleccionExport.value.comerciales]
    if (comercialesIdx.length) {
      secciones.comerciales = comercialesIdx.map((i) => ({
        nombre: data.comerciales[i].asesor_nombre,
        comision_ids: data.comerciales[i].comision_ids,
      }))
    }
    const asesoresConvenioIdx = [...liquidacionSeleccionExport.value.asesoresConvenio]
    if (asesoresConvenioIdx.length) {
      secciones.asesoresConvenio = asesoresConvenioIdx.map((i) => ({
        nombre: data.asesores_convenio[i].asesor_nombre,
        comision_ids: data.asesores_convenio[i].comision_ids,
      }))
    }
    const conveniosIdx = [...liquidacionSeleccionExport.value.convenios]
    if (conveniosIdx.length) {
      secciones.convenios = conveniosIdx.map((i) => ({
        nombre: data.convenios[i].convenio_nombre,
        comision_ids: data.convenios[i].comision_ids,
      }))
    }

    const blob = await exportarLiquidacionRtmPlacas({
      fecha_inicio: liquidacion.value.desde,
      fecha_fin: liquidacion.value.hasta,
      secciones,
    })
    const nombreArchivo = `Liquidacion_Placas_${liquidacion.value.desde.replace(/-/g, '')}_a_${liquidacion.value.hasta.replace(/-/g, '')}.xlsx`
    descargarBlob(blob, nombreArchivo)
  } catch {
    snack.text = 'Error al exportar las placas seleccionadas'
    snack.color = 'error'
    snack.show = true
  } finally {
    liquidacionExportLoading.value = false
  }
}

/** Totales de fila TOTAL por tabla del modal — SIEMPRE sobre todas las
 * filas visibles del período (no solo lo seleccionado para pagar/exportar),
 * sumando directo las columnas que ya trae cada respuesta (cantidad_vehiculos
 * = turnos por fila), sin queries nuevas al backend. */
const totalesPorCanal = computed(() => {
  // Los subcanales de Asesor ya están dentro de la fila Asesor.
  const rows = (liquidacion.value.data?.por_canal ?? []).filter((r) => !r.es_subcanal)
  return {
    cantidad: rows.reduce((acc, r) => acc + r.cantidad, 0),
    monto: rows.reduce((acc, r) => acc + r.monto, 0),
  }
})
const totalesDescuentos = computed(() => {
  const rows = liquidacion.value.data?.descuentos ?? []
  return {
    cantidad: rows.reduce((acc, r) => acc + r.cantidad, 0),
    monto: rows.reduce((acc, r) => acc + r.total_descuentos, 0),
  }
})
const totalesComerciales = computed(() => {
  const rows = liquidacion.value.data?.comerciales ?? []
  return {
    cantidad: rows.reduce((acc, r) => acc + r.cantidad_vehiculos, 0),
    monto: rows.reduce((acc, r) => acc + r.total_asesor, 0),
  }
})
const totalesAsesoresConvenio = computed(() => {
  const rows = liquidacion.value.data?.asesores_convenio ?? []
  return {
    cantidad: rows.reduce((acc, r) => acc + r.cantidad_vehiculos, 0),
    montoAsesor: rows.reduce((acc, r) => acc + r.total_asesor, 0),
    montoConvenio: rows.reduce((acc, r) => acc + r.total_convenio, 0),
  }
})
const totalesConvenios = computed(() => {
  // Con una lista activa (chip), el TOTAL es el de esa lista (lo que se ve).
  const rows = (liquidacion.value.data?.convenios ?? []).filter(filaVisibleListaConvenio)
  return {
    cantidad: rows.reduce((acc, r) => acc + r.cantidad_vehiculos, 0),
    monto: rows.reduce((acc, r) => acc + r.total_convenio, 0),
  }
})

/* ── Filtro rápido de fecha (Diario/Semanal/Quincenal/Mensual) ── */
type FiltroRapidoFecha = '' | 'DIARIO' | 'SEMANAL' | 'QUINCENAL' | 'MENSUAL'
const filtroRapidoFecha = ref<FiltroRapidoFecha>('')
const menuSemanal = ref(false)
const menuQuincenal = ref(false)

interface RangoRapido { desde: string; hasta: string; label: string }

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}
function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}
/**
 * Default de "Diario" en Liquidación RTM: el día que normalmente se
 * liquida es el ANTERIOR (ya cerrado, con toda la facturación
 * confirmada) — no el día en curso. Exclusivo del flujo de Liquidación;
 * el filtro "Diario" de la lista principal de comisiones sigue en hoy
 * (calcularRangoRapido), es un caso de uso distinto.
 */
function calcularAyer(): Date {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return d
}

const MESES_ABREV = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
function labelRango(desde: Date, hasta: Date): string {
  const mismoMes = desde.getMonth() === hasta.getMonth() && desde.getFullYear() === hasta.getFullYear()
  if (mismoMes) return `${desde.getDate()} - ${hasta.getDate()} ${MESES_ABREV[desde.getMonth()]}`
  return `${desde.getDate()} ${MESES_ABREV[desde.getMonth()]} - ${hasta.getDate()} ${MESES_ABREV[hasta.getMonth()]}`
}

/**
 * Semanal = semana calendario lunes-domingo (no ventana rodante de 7 días).
 * Quincenal = quincena calendario: 1-15 o 16-último día del mes, según en
 * qué mitad caiga hoy (alineado a los ciclos reales de pago de comisiones).
 * Mensual = mes calendario completo (día 1 al último día del mes).
 */
function calcularRangoRapido(tipo: 'DIARIO' | 'MENSUAL'): { desde: string; hasta: string } {
  const hoy = new Date()
  if (tipo === 'DIARIO') {
    const s = toISODate(hoy)
    return { desde: s, hasta: s }
  }
  const anio = hoy.getFullYear()
  const mes = hoy.getMonth()
  return { desde: toISODate(new Date(anio, mes, 1)), hasta: toISODate(new Date(anio, mes + 1, 0)) }
}

function aplicarFiltroRapido(tipo: 'DIARIO' | 'MENSUAL') {
  const { desde, hasta } = calcularRangoRapido(tipo)
  filtroRapidoFecha.value = tipo
  filters.value.desde = desde
  filters.value.hasta = hasta
  applyFilters()
}

/**
 * Mes de referencia para las listas de Semanal/Quincenal: el mes de
 * filters.desde si ya hay un rango cargado (manual o de un filtro rápido
 * previo), o el mes actual si no hay nada seleccionado todavía. Así, si el
 * usuario navega a otro mes con el selector manual y luego abre Semanal o
 * Quincenal, ve las semanas/quincenas de ESE mes, no siempre las de hoy.
 */
const mesObjetivo = computed(() => {
  if (filters.value.desde) {
    const [y, m] = filters.value.desde.split('-').map(Number)
    return { anio: y, mes: m - 1 }
  }
  const hoy = new Date()
  return { anio: hoy.getFullYear(), mes: hoy.getMonth() }
})

function calcularSemanasDelMes(anio: number, mes: number): RangoRapido[] {
  const ultimoDia = new Date(anio, mes + 1, 0)
  const primerDia = new Date(anio, mes, 1)
  const diaSemana = primerDia.getDay() // 0=domingo … 6=sábado
  const offsetLunes = diaSemana === 0 ? -6 : 1 - diaSemana
  let inicioSemana = new Date(anio, mes, 1 + offsetLunes)

  const semanas: RangoRapido[] = []
  while (inicioSemana <= ultimoDia) {
    const finSemana = new Date(inicioSemana)
    finSemana.setDate(inicioSemana.getDate() + 6)
    semanas.push({ desde: toISODate(inicioSemana), hasta: toISODate(finSemana), label: labelRango(inicioSemana, finSemana) })
    inicioSemana = new Date(inicioSemana)
    inicioSemana.setDate(inicioSemana.getDate() + 7)
  }
  return semanas
}

function calcularQuincenasDelMes(anio: number, mes: number): RangoRapido[] {
  const primera: [Date, Date] = [new Date(anio, mes, 1), new Date(anio, mes, 15)]
  const segunda: [Date, Date] = [new Date(anio, mes, 16), new Date(anio, mes + 1, 0)]
  return [primera, segunda].map(([d, h]) => ({ desde: toISODate(d), hasta: toISODate(h), label: labelRango(d, h) }))
}

const MESES_NOMBRE = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]

/** Los 12 meses calendario del año dado (día 1 al último día de cada mes). */
function calcularMesesDelAnio(anio: number): RangoRapido[] {
  return MESES_NOMBRE.map((nombre, mes) => {
    const inicio = new Date(anio, mes, 1)
    const fin = new Date(anio, mes + 1, 0)
    return { desde: toISODate(inicio), hasta: toISODate(fin), label: nombre }
  })
}

const opcionesSemanales = computed<RangoRapido[]>(() => calcularSemanasDelMes(mesObjetivo.value.anio, mesObjetivo.value.mes))
const opcionesQuincenales = computed<RangoRapido[]>(() => calcularQuincenasDelMes(mesObjetivo.value.anio, mesObjetivo.value.mes))

function seleccionarRangoRapido(tipo: 'SEMANAL' | 'QUINCENAL', op: RangoRapido) {
  filtroRapidoFecha.value = tipo
  filters.value.desde = op.desde
  filters.value.hasta = op.hasta
  applyFilters()
}

// Click en el BOTÓN "Semanal"/"Quincenal" (no en una opción del dropdown ya
// abierto): SIEMPRE reinicia a la semana/quincena que contiene el día de HOY
// (mes real del sistema), sin importar qué mes hubiera quedado seleccionado
// en una interacción previa. Elegir una opción de otro mes desde el
// dropdown sigue funcionando y aplica ese filtro, pero no queda "pegada"
// como referencia para el próximo click del botón — cada click vuelve a hoy.
function onClickBotonConMenu(tipo: 'SEMANAL' | 'QUINCENAL') {
  const hoy = new Date()
  const opcionesDeHoy = tipo === 'SEMANAL'
    ? calcularSemanasDelMes(hoy.getFullYear(), hoy.getMonth())
    : calcularQuincenasDelMes(hoy.getFullYear(), hoy.getMonth())
  const hoyISO = toISODate(hoy)
  const actual = opcionesDeHoy.find((op) => hoyISO >= op.desde && hoyISO <= op.hasta)
  if (actual) seleccionarRangoRapido(tipo, actual)
}

// Si el usuario edita el rango manualmente y ya no coincide con ninguna
// opción vigente del filtro rápido activo, se desactiva visualmente.
watch([() => filters.value.desde, () => filters.value.hasta], ([desde, hasta]) => {
  const tipo = filtroRapidoFecha.value
  if (!tipo) return
  if (tipo === 'DIARIO' || tipo === 'MENSUAL') {
    const esperado = calcularRangoRapido(tipo)
    if (desde !== esperado.desde || hasta !== esperado.hasta) filtroRapidoFecha.value = ''
    return
  }
  const opciones = tipo === 'SEMANAL' ? opcionesSemanales.value : opcionesQuincenales.value
  const coincide = opciones.some((op) => op.desde === desde && op.hasta === hasta)
  if (!coincide) filtroRapidoFecha.value = ''
})

/**
 * Filtro rápido de fecha DENTRO del modal de Liquidación RTM. Reutiliza las
 * mismas funciones puras de cálculo de rangos (calcularRangoRapido,
 * calcularSemanasDelMes, calcularQuincenasDelMes, toISODate) pero con estado
 * propio (liquidacionFiltroRapido / liquidacionMenuSemanal / …), totalmente
 * aislado de filtroRapidoFecha / filters de la vista principal: cambiar el
 * período aquí NO toca ni recarga la tabla de atrás.
 */
/** Diario de la lista principal ('DIARIO') pasa a 2 conceptos claros en el modal: 'HOY' y 'DIA_ANTERIOR'. */
type FiltroRapidoFechaLiquidacion = '' | 'HOY' | 'DIA_ANTERIOR' | 'SEMANAL' | 'QUINCENAL' | 'MENSUAL' | 'PERSONALIZADO'
const liquidacionFiltroRapido = ref<FiltroRapidoFechaLiquidacion>('')
const liquidacionMenuSemanal = ref(false)
const liquidacionMenuQuincenal = ref(false)
const menuMensualLiquidacion = ref(false)

/** Rango libre ("Personalizado"): inputs propios, separados de
 * liquidacion.desde/hasta — solo se aplican al hacer click en "Aplicar",
 * para no disparar una consulta por cada tecla en el date picker. */
const liquidacionPersonalizadoDesde = ref('')
const liquidacionPersonalizadoHasta = ref('')
function abrirPersonalizadoLiquidacion() {
  liquidacionPersonalizadoDesde.value = liquidacion.value.desde
  liquidacionPersonalizadoHasta.value = liquidacion.value.hasta
  liquidacionFiltroRapido.value = 'PERSONALIZADO'
}
function aplicarPersonalizadoLiquidacion() {
  if (!liquidacionPersonalizadoDesde.value || !liquidacionPersonalizadoHasta.value) return
  cambiarPeriodoLiquidacion(liquidacionPersonalizadoDesde.value, liquidacionPersonalizadoHasta.value)
}

const liquidacionMesObjetivo = computed(() => {
  if (liquidacion.value.desde) {
    const [y, m] = liquidacion.value.desde.split('-').map(Number)
    return { anio: y, mes: m - 1 }
  }
  const hoy = new Date()
  return { anio: hoy.getFullYear(), mes: hoy.getMonth() }
})
const liquidacionOpcionesSemanales = computed<RangoRapido[]>(() =>
  calcularSemanasDelMes(liquidacionMesObjetivo.value.anio, liquidacionMesObjetivo.value.mes)
)
const liquidacionOpcionesQuincenales = computed<RangoRapido[]>(() =>
  calcularQuincenasDelMes(liquidacionMesObjetivo.value.anio, liquidacionMesObjetivo.value.mes)
)
/** Los 12 meses del año EN CURSO (sin selector de año). */
const liquidacionOpcionesMensuales = computed<RangoRapido[]>(() =>
  calcularMesesDelAnio(new Date().getFullYear())
)

/** Recarga el reporte del modal con un nuevo rango; limpia selección previa. */
async function cambiarPeriodoLiquidacion(desde: string, hasta: string) {
  liquidacion.value.desde = desde
  liquidacion.value.hasta = hasta
  liquidacion.value.loading = true
  liquidacion.value.error = ''
  limpiarSeleccionLiquidacion()
  limpiarExpansionYExportLiquidacion()
  try {
    liquidacion.value.data = await getLiquidacionRtm(desde, hasta)
  } catch {
    liquidacion.value.error = 'Error al cargar la liquidación RTM del período'
  } finally {
    liquidacion.value.loading = false
  }
}

function aplicarFiltroHoyLiquidacion() {
  const hoyISO = toISODate(new Date())
  liquidacionFiltroRapido.value = 'HOY'
  cambiarPeriodoLiquidacion(hoyISO, hoyISO)
}

function aplicarFiltroDiaAnteriorLiquidacion() {
  const ayerISO = toISODate(calcularAyer())
  liquidacionFiltroRapido.value = 'DIA_ANTERIOR'
  cambiarPeriodoLiquidacion(ayerISO, ayerISO)
}

function seleccionarRangoRapidoLiquidacion(tipo: 'SEMANAL' | 'QUINCENAL' | 'MENSUAL', op: RangoRapido) {
  liquidacionFiltroRapido.value = tipo
  cambiarPeriodoLiquidacion(op.desde, op.hasta)
}

// Mismo comportamiento que onClickBotonConMenu: el click en el botón
// "Semanal"/"Quincenal" (no en una opción del dropdown) siempre reinicia a
// la semana/quincena que contiene HOY, sin importar el mes que hubiera
// quedado seleccionado en una interacción previa dentro del modal.
function onClickBotonConMenuLiquidacion(tipo: 'SEMANAL' | 'QUINCENAL') {
  const hoy = new Date()
  const opcionesDeHoy = tipo === 'SEMANAL'
    ? calcularSemanasDelMes(hoy.getFullYear(), hoy.getMonth())
    : calcularQuincenasDelMes(hoy.getFullYear(), hoy.getMonth())
  const hoyISO = toISODate(hoy)
  const actual = opcionesDeHoy.find((op) => hoyISO >= op.desde && hoyISO <= op.hasta)
  if (actual) seleccionarRangoRapidoLiquidacion(tipo, actual)
}

// Mismo patrón para "Mensual": el click en el BOTON (no en una opción del
// dropdown) siempre reinicia al mes en curso, sin quedarse "pegado" a un
// mes elegido antes en la misma sesión.
function onClickBotonMensualLiquidacion() {
  const hoy = new Date()
  const meses = calcularMesesDelAnio(hoy.getFullYear())
  const actual = meses[hoy.getMonth()]
  seleccionarRangoRapidoLiquidacion('MENSUAL', actual)
}

/* ── TAB Historial de Liquidaciones ── */
const ORIGEN_LABELS: Record<string, string> = {
  MODAL_LIQUIDAR: 'Modal Liquidar',
  TABLA_GENERAL: 'Tabla general',
  PANEL_ASESOR: 'Panel por asesor',
}
const ORIGEN_COLORS: Record<string, string> = {
  MODAL_LIQUIDAR: 'deep-purple',
  TABLA_GENERAL: 'primary',
  PANEL_ASESOR: 'teal',
}

interface HistorialState {
  items: HistorialLiquidacionItem[]
  total: number
  page: number
  perPage: number
  loading: boolean
}
const historial = ref<HistorialState>({ items: [], total: 0, page: 1, perPage: 15, loading: false })
const historialExpandido = ref<number | null>(null)
const historialDetalle = ref<HistorialLiquidacionDetalleFila[]>([])
const historialDetalleLoading = ref(false)
const historialCache = new Map<number, HistorialLiquidacionDetalleFila[]>()

async function cargarHistorial() {
  historial.value.loading = true
  try {
    const res = await getHistorialLiquidaciones({
      page: historial.value.page,
      perPage: historial.value.perPage,
    })
    historial.value.items = res.data
    historial.value.total = res.total
  } catch {
    historial.value.items = []
  } finally {
    historial.value.loading = false
  }
}

function cambiarPaginaHistorial(delta: number) {
  const nuevaPagina = historial.value.page + delta
  if (nuevaPagina < 1) return
  historial.value.page = nuevaPagina
  historialExpandido.value = null
  cargarHistorial()
}

async function toggleHistorialExpand(id: number) {
  if (historialExpandido.value === id) {
    historialExpandido.value = null
    return
  }
  historialExpandido.value = id
  const cached = historialCache.get(id)
  if (cached) {
    historialDetalle.value = cached
    return
  }
  historialDetalleLoading.value = true
  try {
    const res = await getHistorialLiquidacionDetalle(id)
    historialDetalle.value = res.detalle
    historialCache.set(id, res.detalle)
  } catch {
    historialDetalle.value = []
  } finally {
    historialDetalleLoading.value = false
  }
}

/**
 * Filtro rápido de fecha de la Trazabilidad histórica (dentro de la misma
 * tab): mismos 4 botones y misma lógica pura de cálculo de rangos que ya
 * usan la vista principal y el modal de Liquidación RTM
 * (calcularRangoRapido/calcularSemanasDelMes/calcularQuincenasDelMes/
 * calcularMesesDelAnio), con estado propio y totalmente independiente —
 * cambiar el período aquí no afecta ni al filtro principal ni al del modal.
 */
const trazabilidadFiltroRapido = ref<FiltroRapidoFecha>('')
const trazabilidadMenuSemanal = ref(false)
const trazabilidadMenuQuincenal = ref(false)
const trazabilidadMenuMensual = ref(false)
const trazabilidadDesde = ref('')
const trazabilidadHasta = ref('')

interface TrazabilidadState {
  loading: boolean
  error: string
  data: TrazabilidadRtmResponse | null
}
const trazabilidad = ref<TrazabilidadState>({ loading: false, error: '', data: null })

const trazabilidadMesObjetivo = computed(() => {
  if (trazabilidadDesde.value) {
    const [y, m] = trazabilidadDesde.value.split('-').map(Number)
    return { anio: y, mes: m - 1 }
  }
  const hoy = new Date()
  return { anio: hoy.getFullYear(), mes: hoy.getMonth() }
})
const trazabilidadOpcionesSemanales = computed<RangoRapido[]>(() =>
  calcularSemanasDelMes(trazabilidadMesObjetivo.value.anio, trazabilidadMesObjetivo.value.mes)
)
const trazabilidadOpcionesQuincenales = computed<RangoRapido[]>(() =>
  calcularQuincenasDelMes(trazabilidadMesObjetivo.value.anio, trazabilidadMesObjetivo.value.mes)
)
/** Los 12 meses del año EN CURSO (sin selector de año). */
const trazabilidadOpcionesMensuales = computed<RangoRapido[]>(() =>
  calcularMesesDelAnio(new Date().getFullYear())
)

async function cargarTrazabilidad(desde: string, hasta: string) {
  trazabilidadDesde.value = desde
  trazabilidadHasta.value = hasta
  trazabilidad.value.loading = true
  trazabilidad.value.error = ''
  try {
    trazabilidad.value.data = await getTrazabilidadRtm(desde, hasta)
  } catch {
    trazabilidad.value.error = 'Error al cargar la trazabilidad histórica RTM'
  } finally {
    trazabilidad.value.loading = false
  }
}

function aplicarFiltroRapidoTrazabilidad(tipo: 'DIARIO') {
  const { desde, hasta } = calcularRangoRapido(tipo)
  trazabilidadFiltroRapido.value = tipo
  cargarTrazabilidad(desde, hasta)
}

function seleccionarRangoRapidoTrazabilidad(tipo: 'SEMANAL' | 'QUINCENAL' | 'MENSUAL', op: RangoRapido) {
  trazabilidadFiltroRapido.value = tipo
  cargarTrazabilidad(op.desde, op.hasta)
}

// Click en el BOTÓN "Semanal"/"Quincenal" (no en una opción del dropdown):
// siempre reinicia a la semana/quincena que contiene HOY.
function onClickBotonConMenuTrazabilidad(tipo: 'SEMANAL' | 'QUINCENAL') {
  const hoy = new Date()
  const opcionesDeHoy = tipo === 'SEMANAL'
    ? calcularSemanasDelMes(hoy.getFullYear(), hoy.getMonth())
    : calcularQuincenasDelMes(hoy.getFullYear(), hoy.getMonth())
  const hoyISO = toISODate(hoy)
  const actual = opcionesDeHoy.find((op) => hoyISO >= op.desde && hoyISO <= op.hasta)
  if (actual) seleccionarRangoRapidoTrazabilidad(tipo, actual)
}

// Click en el BOTÓN "Mensual" (no en una opción del dropdown): siempre
// reinicia al mes en curso, sin quedarse "pegado" a un mes elegido antes.
function onClickBotonMensualTrazabilidad() {
  const hoy = new Date()
  const meses = calcularMesesDelAnio(hoy.getFullYear())
  const actual = meses[hoy.getMonth()]
  seleccionarRangoRapidoTrazabilidad('MENSUAL', actual)
}

let historialTabCargada = false
watch(activeTab, (tab) => {
  if (tab === 'historial' && !historialTabCargada) {
    historialTabCargada = true
    cargarHistorial()
    onClickBotonMensualTrazabilidad()
  }
})

/* ── Exportar a Excel: el .xlsx se genera en el BACKEND con exceljs (ya
   instalado y usado en turnos_rtms_controller.ts), no con la librería
   'xlsx' del frontend — esa sí está instalada y se usa en varios reportes,
   pero su versión community no escribe negrita real al archivo (limitación
   confirmada inspeccionando el .xlsx generado: styles.xml queda sin ninguna
   fuente en negrita pese a asignar `.s = {font:{bold:true}}`). El frontend
   solo dispara la descarga del blob que devuelve el backend. ── */
function descargarBlob(blob: Blob, filename: string) {
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', filename)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(url)
}

const modalExcelLoading = ref(false)
async function descargarExcelModal() {
  if (!liquidacion.value.data) return
  modalExcelLoading.value = true
  try {
    const { desde, hasta } = liquidacion.value
    const blob = await descargarLiquidacionRtmExcel(desde, hasta)
    descargarBlob(blob, `Liquidacion_RTM_${desde}_${hasta}.xlsx`)
  } catch {
    snack.text = 'Error al generar el Excel de Liquidación RTM'
    snack.color = 'error'
    snack.show = true
  } finally {
    modalExcelLoading.value = false
  }
}

const trazabilidadExcelLoading = ref(false)
async function descargarExcelTrazabilidad() {
  if (!trazabilidad.value.data) return
  trazabilidadExcelLoading.value = true
  try {
    const { desde, hasta } = { desde: trazabilidadDesde.value, hasta: trazabilidadHasta.value }
    const blob = await descargarTrazabilidadRtmExcel(desde, hasta)
    descargarBlob(blob, `Trazabilidad_RTM_${desde}_${hasta}.xlsx`)
  } catch {
    snack.text = 'Error al generar el Excel de Trazabilidad'
    snack.color = 'error'
    snack.show = true
  } finally {
    trazabilidadExcelLoading.value = false
  }
}

/** Excel del listado de eventos de liquidación (Historial): el backend trae
 * TODOS los eventos que cumplan el filtro, sin paginar. */
const historialExportLoading = ref(false)
async function descargarExcelHistorial() {
  historialExportLoading.value = true
  try {
    const blob = await descargarHistorialLiquidacionesExcel()
    const hoy = toISODate(new Date())
    descargarBlob(blob, `Historial_Liquidaciones_${hoy}.xlsx`)
  } catch {
    snack.text = 'Error al generar el Excel del historial'
    snack.color = 'error'
    snack.show = true
  } finally {
    historialExportLoading.value = false
  }
}

async function loadMetas() {
  metaLoading.value = true
  try {
    let mes: string
    if (filters.value.desde) {
      mes = filters.value.desde.substring(0, 7)
    } else {
      const now = new Date()
      mes = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    }
    const res = await listMetasMensuales({ mes, asesorId: filters.value.asesorId || undefined })
    let data = res.data as MetaMensualRow[]
    data = data.filter((r) => !(r.asesor_tipo?.toUpperCase()?.includes('CONVENIO')))
    metaRows.value = data

    const rowMoto = metaRows.value.find((r) => r.valor_rtm_moto && r.valor_rtm_moto > 0)
    if (rowMoto?.valor_rtm_moto) valorRtmMoto.value = rowMoto.valor_rtm_moto
    const rowVehiculo = metaRows.value.find((r) => r.valor_rtm_vehiculo && r.valor_rtm_vehiculo > 0)
    if (rowVehiculo?.valor_rtm_vehiculo) valorRtmVehiculo.value = rowVehiculo.valor_rtm_vehiculo
  } catch {
    metaRows.value = []
  } finally {
    metaLoading.value = false
  }
}

function reload() {
  if (activeTab.value === 'detalle') {
    page.value = 1
    loadItems()
    loadResumen()
    if (filters.value.tipoAsesor) cargarResumenPorAsesor()
  } else {
    loadMetas()
  }
}

function resetFilters() {
  filters.value = { desde: '', hasta: '', asesorId: null, convenioId: null, estado: '', tipoVehiculo: '', descuentoCodigo: '', tipoAsesor: '', tipoCaptacion: '', placa: '', origen: '' }
  filtroRapidoFecha.value = ''
  conveniosFiltroComercial.value = []
  selectedIds.value = []
  reload()
}

/* ── Metas helpers ── */
function calcTotalRtm(item: MetaMensualRow): number {
  return (item.rtm_motos || 0) + (item.rtm_vehiculos || 0)
}

function getMetaDinero(item: MetaMensualRow): number | null {
  return metaDelMes(item)
}

function getTotalFacturacion(item: MetaMensualRow): number {
  const backend = item.total_facturacion_global ?? null
  if (backend != null && !Number.isNaN(backend)) return backend
  return (item.rtm_motos || 0) * valorRtmMoto.value + (item.rtm_vehiculos || 0) * valorRtmVehiculo.value
}

function calcAvance(item: MetaMensualRow): number {
  return avanceMeta(getMetaDinero(item), getTotalFacturacion(item))
}

function calcFaltante(item: MetaMensualRow): number {
  return faltanteMeta(getMetaDinero(item), getTotalFacturacion(item))
}

function calcComisionMeta(item: MetaMensualRow): number {
  const porcentaje = item.porcentaje_comision_meta ?? (item as MetaMensualResumen).porcentaje_comision ?? 0
  return bonoMeta(getMetaDinero(item), getTotalFacturacion(item), porcentaje)
}

/* ── Diálogos simples ── */
const dialog = ref<{
  visible: boolean; title: string; message: string; color: string; onConfirm: () => void
}>({ visible: false, title: '', message: '', color: 'primary', onConfirm: () => {} })

function openConfirm(title: string, message: string, color: string, onConfirm: () => void) {
  dialog.value = { visible: true, title, message, color, onConfirm }
}

function confirmAprobar(id: number) {
  openConfirm('Aprobar comisión', '¿Confirmas aprobar esta comisión?', 'info', async () => {
    dialog.value.visible = false
    await aprobarComision(id)
    loadItems()
  })
}

function confirmPagar(id: number) {
  openConfirm('Pagar comisión', '¿Confirmas registrar el pago?', 'success', async () => {
    dialog.value.visible = false
    await pagarComision(id)
    loadItems()
  })
}

function confirmAnular(id: number) {
  openConfirm('Anular comisión', '¿Seguro que deseas anularla?', 'error', async () => {
    dialog.value.visible = false
    await anularComision(id)
    loadItems()
  })
}

/* ── Detalle ── */
const detailDialog = ref<{
  visible: boolean
  item: ComisionDetailExtended | null
  loading: boolean
  clienteData: ClienteDetalle | null
  clienteLoading: boolean
}>({
  visible: false,
  item: null,
  loading: false,
  clienteData: null,
  clienteLoading: false,
})
async function verDetalle(item: ComisionListItem) {
  detailDialog.value = {
    visible: true,
    item: item as ComisionDetailExtended,
    loading: true,
    clienteData: null,
    clienteLoading: false,
  }

  // Cargar comisión completa y cliente en paralelo
  const placa = (item as any).turno?.placa ?? null

  const [full] = await Promise.all([
    getComision(item.id),
    placa ? cargarClientePorPlaca(placa) : Promise.resolve(),
  ])

  detailDialog.value.item = full as ComisionDetailExtended
  detailDialog.value.loading = false
}

async function cargarClientePorPlaca(placa: string) {
  detailDialog.value.clienteLoading = true
  try {
    const res = await ClientesService.list({ q: placa, perPage: 1 }) as any
    const clientes = res?.data ?? res ?? []
    const cliente = Array.isArray(clientes) ? clientes[0] : null
    if (cliente?.id) {
      detailDialog.value.clienteData = await ClientesService.detalle(cliente.id) as ClienteDetalle
    }
  } catch {
    detailDialog.value.clienteData = null
  } finally {
    detailDialog.value.clienteLoading = false
  }
}

/* ── Modal de detalle de turno (mismo componente que EstadoDeTurnos.vue) ── */
const turnoDetalleDialogOpen = ref(false)
const turnoDetalleSeleccionado = ref<TurnoDetalle | null>(null)

async function abrirDetalleTurno(turnoId: number) {
  try {
    // GET /turnos-rtm/:id ya devuelve el turno completo con todos los
    // preloads/campos derivados que necesita el modal (mismo shape que usa
    // EstadoDeTurnos.vue) — el tipo liviano declarado en
    // TurnosDelDiaService no lo expresa completo, de ahí el cast.
    const data = await TurnosDelDiaService.fetchTurnoById(turnoId)
    turnoDetalleSeleccionado.value = data as unknown as TurnoDetalle
    turnoDetalleDialogOpen.value = true
  } catch {
    snack.text = 'Error al cargar el detalle del turno'
    snack.color = 'error'
    snack.show = true
  }
}

/* ── Acciones Bulk (pago masivo vía /comisiones/pagar-masivo) ── */
const snack = reactive({ show: false, text: '', color: 'success' })

/** Origen del pago: de dónde se disparó, para el historial de liquidaciones. */
type OrigenPago = 'MODAL_LIQUIDAR' | 'TABLA_GENERAL' | 'PANEL_ASESOR'

interface BulkAccionDialogState {
  visible: boolean
  accion: 'APROBAR' | 'PAGAR'
  ids: number[]
  total: number
  nombre: string
  fechaPago: string
  loading: boolean
  origen: OrigenPago
}
const bulkAccionDialog = ref<BulkAccionDialogState>({
  visible: false,
  accion: 'APROBAR',
  ids: [],
  total: 0,
  nombre: '',
  fechaPago: '',
  loading: false,
  origen: 'TABLA_GENERAL',
})

function abrirDialogAccionMasiva(
  accion: 'APROBAR' | 'PAGAR',
  ids: number[],
  total: number,
  nombre: string,
  origen: OrigenPago
) {
  if (ids.length === 0) return
  bulkAccionDialog.value = {
    visible: true,
    accion,
    ids,
    total,
    nombre,
    fechaPago: new Date().toISOString().slice(0, 10),
    loading: false,
    origen,
  }
}

const nombreSeleccion = computed(() => {
  const nombres = new Set(selectedItemsData.value.map((i) => i.asesor?.nombre || etiquetaConvenio(i.convenio) || '—'))
  return nombres.size === 1 ? [...nombres][0] : `${nombres.size} beneficiarios`
})

function confirmBulkAprobar() {
  const elegibles = selectedItemsData.value.filter((i) => i.estado === 'PENDIENTE')
  abrirDialogAccionMasiva(
    'APROBAR',
    elegibles.map((i) => i.id),
    elegibles.reduce((acc, i) => acc + calcTotalItem(i), 0),
    nombreSeleccion.value,
    'TABLA_GENERAL'
  )
}

function confirmBulkPagar() {
  const elegibles = selectedItemsData.value.filter((i) => i.estado === 'PENDIENTE' || i.estado === 'APROBADA')
  abrirDialogAccionMasiva(
    'PAGAR',
    elegibles.map((i) => i.id),
    elegibles.reduce((acc, i) => acc + calcTotalItem(i), 0),
    nombreSeleccion.value,
    'TABLA_GENERAL'
  )
}

async function ejecutarAccionMasiva() {
  const { accion, ids, fechaPago, nombre, origen } = bulkAccionDialog.value
  bulkAccionDialog.value.loading = true
  try {
    const esDelModalLiquidacion = origen === 'MODAL_LIQUIDAR'
    const resp = await pagarMasivoComisiones({
      ids,
      accion,
      fecha_pago: accion === 'PAGAR' ? fechaPago : undefined,
      origen,
      // El período y el rango de fechas del evento solo se conocen cuando
      // el pago sale del modal Liquidar (que ya tiene un rango activo).
      // Para tabla general/panel, el backend calcula fecha_inicio/fecha_fin
      // a partir del min/max de fecha_calculo de las comisiones incluidas.
      // tipo_periodo del backend solo conoce 'DIARIO' (no distingue
      // Hoy/Día Anterior — esa distinción es puramente de la UI del modal).
      tipo_periodo: esDelModalLiquidacion && liquidacionFiltroRapido.value
        ? (liquidacionFiltroRapido.value === 'HOY' || liquidacionFiltroRapido.value === 'DIA_ANTERIOR'
            ? 'DIARIO'
            // 'PERSONALIZADO' no es un tipo_periodo que el backend reconozca —
            // se manda undefined y el backend calcula fecha_inicio/fecha_fin
            // a partir de fecha_inicio/fecha_fin (ya se envían siempre abajo).
            : liquidacionFiltroRapido.value === 'PERSONALIZADO'
              ? undefined
              : liquidacionFiltroRapido.value)
        : undefined,
      fecha_inicio: esDelModalLiquidacion ? liquidacion.value.desde : undefined,
      fecha_fin: esDelModalLiquidacion ? liquidacion.value.hasta : undefined,
    })
    const verbo = accion === 'APROBAR' ? 'aprobadas' : 'pagadas'
    snack.text = `${resp.actualizadas} comisiones ${verbo} a ${nombre}`
    snack.color = 'success'
    snack.show = true
    bulkAccionDialog.value.visible = false
    selectedIds.value = []
    panelSeleccionIds.value = []
    panelAbierto.value = null
    await loadItems()
    await cargarResumenPorAsesor()
    await loadResumen()
    // Si el pago se disparó desde una sección del modal de Liquidación RTM,
    // refresca sus datos (estados/montos actualizados) y limpia esa
    // selección puntual — las otras 2 secciones no se tocan.
    if (liquidacionPagoPendiente.value) {
      liquidacionSel.value[liquidacionPagoPendiente.value] = new Set()
      liquidacionSel.value = { ...liquidacionSel.value }
      liquidacionPagoPendiente.value = null
      await recargarLiquidacion()
    }
  } catch (err) {
    snack.text = err instanceof Error ? err.message : 'Error al procesar la acción masiva'
    snack.color = 'error'
    snack.show = true
  } finally {
    bulkAccionDialog.value.loading = false
  }
}

/* ── Comprobante / Print ── */
function buildPrintGroups(items: ComisionListItemExtended[]): PrintGroup[] {
  const groupsMap = new Map<string, PrintGroup>()

  for (const item of items) {
    const esConvenio = !!item.convenio
    const key = esConvenio ? `c-${item.convenio!.id}` : `a-${item.asesor?.id ?? 'sin'}`
    const nombre = item.convenio?.nombre || item.asesor?.nombre || 'Sin asignar'

    if (!groupsMap.has(key)) {
      let medioPago: string | null = null
      let telefono: string | null = null

      if (esConvenio) {
        const metodo = item.convenio?.metodo_pago ?? null
        const numero = item.convenio?.numero_metodo_pago ?? null
        if (metodo && numero) medioPago = `${metodo}: ${numero}`
        else if (numero) medioPago = numero
        else if (metodo) medioPago = metodo
      } else {
        const agenteInfo = item.asesor?.id ? allAsesores.value.find(a => a.id === item.asesor!.id) : null
        medioPago = agenteInfo?.medioPago ?? null
        telefono = agenteInfo?.telefono ?? null
      }

      groupsMap.set(key, { key, nombre, esConvenio, medioPago, telefono, items: [], motosCount: 0, vehiculosCount: 0, totalIncentivo: 0, totalDateo: 0 })
    }

    const g = groupsMap.get(key)!
    g.items.push(item)
    if (item.tipo_vehiculo === 'MOTO') g.motosCount++
    else g.vehiculosCount++
    g.totalIncentivo += Number(item.monto_convenio ?? item.valor_cliente ?? 0)
    g.totalDateo += Number(item.monto_asesor ?? item.valor_unitario ?? 0)
  }

  return Array.from(groupsMap.values())
}

function openPrintPreview(items: ComisionListItemExtended[], estadoPagado?: string, savedComprobantes?: ComprobantePagoDto[]) {
  const groups = buildPrintGroups(items)
  const totalMotos = items.filter((i) => i.tipo_vehiculo === 'MOTO').length
  const totalVehiculos = items.filter((i) => i.tipo_vehiculo === 'VEHICULO').length
  const totalDateoGlobal = items.reduce((acc, i) => acc + Number(i.monto_asesor ?? i.valor_unitario ?? 0), 0)
  const totalIncentivoGlobal = items.reduce((acc, i) => acc + Number(i.monto_convenio ?? i.valor_cliente ?? 0), 0)
  const totalGeneral = totalDateoGlobal + totalIncentivoGlobal
  const fechaGeneracion = new Intl.DateTimeFormat('es-CO', {
    year: 'numeric', month: 'long', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: true,
  }).format(new Date())

  printDialog.value = {
    visible: true,
    items,
    groups,
    fechaGeneracion,
    estadoPagado: estadoPagado || '',
    comprobantes: savedComprobantes ?? [],
    totalMotos,
    totalVehiculos,
    totalGeneral,
    totalDateoGlobal,
    totalIncentivoGlobal,
  }
}

/* ── Abrir confirmación de comprobante ── */
function abrirConfirmacionComprobante() {
  const items = selectedItemsData.value
  if (items.length === 0) return

  const groupsMap = new Map<string, ConfirmComprobanteGroup>()
  for (const item of items) {
    const esConvenio = !!item.convenio
    const key = esConvenio ? `c-${item.convenio!.id}` : `a-${item.asesor?.id ?? 'sin'}`
    const nombre = item.convenio?.nombre || item.asesor?.nombre || 'Sin asignar'

    if (!groupsMap.has(key)) {
      let medioPago: string | null = null
      let telefono: string | null = null
      let beneficiarioId: number | null = null

      if (esConvenio) {
        beneficiarioId = item.convenio?.id ?? null
        const metodo = item.convenio?.metodo_pago ?? null
        const numero = item.convenio?.numero_metodo_pago ?? null
        if (metodo && numero) medioPago = `${metodo}: ${numero}`
        else if (numero) medioPago = numero
        else if (metodo) medioPago = metodo
      } else {
        beneficiarioId = item.asesor?.id ?? null
        const ag = item.asesor?.id ? allAsesores.value.find(a => a.id === item.asesor!.id) : null
        medioPago = ag?.medioPago ?? null
        telefono = ag?.telefono ?? null
      }

      groupsMap.set(key, {
        key, nombre, esConvenio, beneficiarioId, medioPago, telefono,
        motosCount: 0, vehiculosCount: 0, totalDateo: 0, totalIncentivo: 0,
        comisionIds: [], placas: [],
      })
    }

    const g = groupsMap.get(key)!
    if (item.tipo_vehiculo === 'MOTO') g.motosCount++
    else g.vehiculosCount++
    g.totalDateo += Number(item.monto_asesor ?? item.valor_unitario ?? 0)
    g.totalIncentivo += Number(item.monto_convenio ?? item.valor_cliente ?? 0)
    g.comisionIds.push(item.id)
    if (item.turno?.placa) g.placas.push(item.turno.placa)
  }

  const groups = Array.from(groupsMap.values())
  confirmComprobante.value = {
    visible: true,
    loading: false,
    groups,
    totalGeneral: groups.reduce((acc, g) => acc + g.totalDateo + g.totalIncentivo, 0),
    totalComisiones: items.length,
    notas: '',
  }
}

/* ── Ejecutar generación y guardar en backend ── */
async function ejecutarGenerarComprobante() {
  confirmComprobante.value.loading = true
  try {
    const { groups, notas } = confirmComprobante.value
    const itemsSnapshot = [...selectedItemsData.value]

    const payload = {
      periodo_desde: filters.value.desde || undefined,
      periodo_hasta: filters.value.hasta || undefined,
      filtro_estado: filters.value.estado || undefined,
      filtro_tipo_vehiculo: filters.value.tipoVehiculo || undefined,
      notas: notas || undefined,
      groups: groups.map(g => ({
        beneficiario_tipo: g.esConvenio ? 'CONVENIO' as const : 'ASESOR' as const,
        beneficiario_id: g.beneficiarioId,
        beneficiario_nombre: g.nombre,
        medio_pago: g.medioPago,
        telefono: g.telefono,
        total_motos: g.motosCount,
        total_vehiculos: g.vehiculosCount,
        total_dateo: g.totalDateo,
        total_incentivo: g.totalIncentivo,
        total_general: g.totalDateo + g.totalIncentivo,
        comision_ids: g.comisionIds,
        placas: g.placas,
      })),
    }

    // Guarda en backend → devuelve un comprobante por beneficiario
    const savedList = await createComprobantes(payload)
    confirmComprobante.value.visible = false
    selectedIds.value = []

    // Abre el PDF con los números reales asignados
    openPrintPreview(itemsSnapshot, undefined, savedList)
  } finally {
    confirmComprobante.value.loading = false
  }
}

function doPrint() {
  const { groups, fechaGeneracion, totalMotos, totalVehiculos, totalGeneral, totalDateoGlobal, totalIncentivoGlobal } = printDialog.value

  const savedComprobantes = printDialog.value.comprobantes
  const numComp = savedComprobantes.length > 0
    ? savedComprobantes.map(c => `#${c.numero}`).join(', ')
    : null
  const numLabel = numComp
    ? `Comprobante${savedComprobantes.length > 1 ? 's' : ''} ${numComp}`
    : 'Vista previa'

  const periodoParts: string[] = []
  if (filters.value.desde || filters.value.hasta) {
    const rango = [filters.value.desde, filters.value.hasta].filter(Boolean).join(' → ')
    periodoParts.push(`Período: ${rango}`)
  }
  if (filters.value.tipoVehiculo) periodoParts.push(`Filtro: ${filters.value.tipoVehiculo === 'MOTO' ? 'Solo motos' : 'Solo vehículos'}`)
  if (filters.value.descuentoCodigo) periodoParts.push(`Descuento: ${filters.value.descuentoCodigo}`)

  const groupsHtml = groups.map((g, gIdx) => {
    const compNum = savedComprobantes[gIdx]?.numero ?? null
    const compLabel = compNum ? `Comprobante N° ${compNum}` : ''
    const totalGrupo = g.totalDateo + g.totalIncentivo

    const motoItems = g.items.filter(i => i.tipo_vehiculo === 'MOTO')
    const carroItems = g.items.filter(i => i.tipo_vehiculo === 'VEHICULO')

    const motosByValor = new Map<number, number>()
    motoItems.forEach(i => { const v = calcTotalItem(i); motosByValor.set(v, (motosByValor.get(v) || 0) + 1) })
    const carrosByValor = new Map<number, number>()
    carroItems.forEach(i => { const v = calcTotalItem(i); carrosByValor.set(v, (carrosByValor.get(v) || 0) + 1) })

    const desgloseMotoHtml = motoItems.length > 0
      ? Array.from(motosByValor.entries()).map(([val, cnt]) => {
          const label = val === 0
            ? motoItems.filter(i => calcTotalItem(i) === 0 && i.descuento?.nombre).map(i => i.descuento!.nombre)[0] ?? 'con descuento'
            : null
          const extra = label ? ` <span style="font-size:9px;color:#E65100">(${label})</span>` : ''
          return `<div class="desglose-row"><span>🏍️ ${cnt} moto${cnt !== 1 ? 's' : ''}${extra} × ${formatCOP(val)}</span><span class="desglose-val">${formatCOP(cnt * val)}</span></div>`
        }).join('') : ''

    const desgloseCarroHtml = carroItems.length > 0
      ? Array.from(carrosByValor.entries()).map(([val, cnt]) => {
          const label = val === 0
            ? carroItems.filter(i => calcTotalItem(i) === 0 && i.descuento?.nombre).map(i => i.descuento!.nombre)[0] ?? 'con descuento'
            : null
          const extra = label ? ` <span style="font-size:9px;color:#E65100">(${label})</span>` : ''
          return `<div class="desglose-row"><span>🚗 ${cnt} vehículo${cnt !== 1 ? 's' : ''}${extra} × ${formatCOP(val)}</span><span class="desglose-val">${formatCOP(cnt * val)}</span></div>`
        }).join('') : ''

    const medioPagoHtml = g.medioPago
      ? `<div class="pay-detail"><span class="pay-label">💳 Medio de pago</span><span class="pay-value">${g.medioPago}</span></div>`
      : `<div class="pay-detail pay-missing"><span class="pay-label">💳 Medio de pago</span><span class="pay-value">No registrado</span></div>`
    const telHtml = g.telefono
      ? `<div class="pay-detail"><span class="pay-label">📞 Teléfono</span><span class="pay-value">${g.telefono}</span></div>`
      : ''

    const rowsHtml = g.items.map((item, idx) => {
      const descNombre = item.descuento?.nombre ?? null
      const descOrigen = item.descuento_origen ?? null
      let descCell = '—'
      if (descNombre) {
        const origenLabel = descOrigen === 'caja' ? 'En caja' : 'Pre-marcado'
        descCell = `<span class="badge-desc-name">${descNombre}</span><br><span class="desc-origen">${origenLabel}</span>`
      }
      return `<tr>
        <td class="center">${idx + 1}</td>
        <td class="center bold">${item.turno?.placa || '—'}</td>
        <td class="center">${item.tipo_vehiculo === 'MOTO' ? '🏍️ Moto' : item.tipo_vehiculo === 'VEHICULO' ? '🚗 Carro' : '—'}</td>
        <td>${item.turno?.servicio?.nombre || item.turno?.servicio?.codigo || '—'}</td>
        <td>${descCell}</td>
        <td class="right">${formatCOP(Number(item.monto_asesor ?? item.valor_unitario ?? 0))}</td>
        <td class="right">${formatCOP(Number(item.monto_convenio ?? item.valor_cliente ?? 0))}</td>
        <td class="right bold-green">${formatCOP(calcTotalItem(item))}</td>
      </tr>`
    }).join('')

    return `<div class="group">
      <div class="recipient-header">
        <div class="recipient-left">
          <div class="recipient-label">${g.esConvenio ? 'PAGO A CONVENIO' : 'PAGO A ASESOR'}${compLabel ? ' · ' + compLabel : ''}</div>
          <div class="recipient-name">${g.nombre}</div>
          <div class="recipient-count">${g.items.length} comisión${g.items.length !== 1 ? 'es' : ''} · 🏍️ ${g.motosCount} · 🚗 ${g.vehiculosCount}</div>
        </div>
        <div class="recipient-right">${medioPagoHtml}${telHtml}</div>
      </div>
      <div class="pay-summary">
        <div class="pay-summary-title">RESUMEN DE PAGO</div>
        ${desgloseMotoHtml}${desgloseCarroHtml}
        <div class="pay-total-row"><span>TOTAL A PAGAR</span><span class="pay-total-amount">${formatCOP(totalGrupo)}</span></div>
      </div>
      <table>
        <thead><tr>
          <th class="center">#</th><th class="center">Placa</th><th class="center">Tipo</th>
          <th>Servicio</th><th>Descuento</th><th class="right">Dateo</th><th class="right">Incentivo</th><th class="right">Total</th>
        </tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>`
  }).join('')

  const printScript = '<scr' + 'ipt>window.onload = function() { window.print(); }</scr' + 'ipt>'
  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>${numLabel} – ${fechaGeneracion}</title>
  <style>
    * { margin:0; padding:0; box-sizing:border-box; }
    body { font-family: Arial, sans-serif; font-size:11px; color:#1a1a1a; padding:20px; background:#fff; }
    .doc-header { border-bottom:3px solid #1565C0; padding-bottom:12px; margin-bottom:16px; display:flex; justify-content:space-between; align-items:flex-end; }
    .doc-title { font-size:18px; font-weight:bold; color:#1565C0; letter-spacing:.3px; }
    .doc-meta { font-size:9.5px; color:#666; text-align:right; line-height:1.6; }
    .global-summary { display:flex; gap:0; margin-bottom:20px; border:1px solid #90CAF9; border-radius:6px; overflow:hidden; }
    .gs-item { flex:1; padding:8px 12px; text-align:center; background:#E3F2FD; border-right:1px solid #90CAF9; }
    .gs-item:last-child { border-right:none; background:#E8F5E9; }
    .gs-label { font-size:9px; color:#555; margin-bottom:3px; text-transform:uppercase; }
    .gs-value { font-size:15px; font-weight:bold; color:#1565C0; }
    .gs-item:last-child .gs-value { color:#1B5E20; font-size:17px; }
    .group { margin-bottom:24px; border:1px solid #ddd; border-radius:6px; overflow:hidden; page-break-inside:avoid; }
    .recipient-header { display:flex; justify-content:space-between; align-items:flex-start; padding:10px 14px; background:linear-gradient(135deg,#1565C0,#1976D2); color:white; }
    .recipient-label { font-size:9px; opacity:.8; text-transform:uppercase; letter-spacing:.5px; }
    .recipient-name { font-size:16px; font-weight:bold; margin:2px 0 4px; }
    .recipient-count { font-size:10px; opacity:.85; }
    .recipient-right { text-align:right; }
    .pay-detail { display:flex; gap:8px; justify-content:flex-end; align-items:center; margin-bottom:3px; }
    .pay-label { font-size:9px; opacity:.75; }
    .pay-value { font-size:11px; font-weight:bold; }
    .pay-missing .pay-value { opacity:.5; font-weight:normal; font-style:italic; }
    .pay-summary { background:#F8FFF8; border-bottom:1px solid #C8E6C9; padding:8px 14px; }
    .pay-summary-title { font-size:9px; font-weight:bold; color:#388E3C; text-transform:uppercase; letter-spacing:.4px; margin-bottom:5px; }
    .desglose-row { display:flex; justify-content:space-between; font-size:11px; color:#444; padding:1px 0; }
    .desglose-val { font-weight:bold; color:#1a1a1a; }
    .pay-total-row { display:flex; justify-content:space-between; align-items:center; margin-top:6px; padding-top:6px; border-top:1px solid #A5D6A7; }
    .pay-total-row span:first-child { font-size:11px; font-weight:bold; color:#2E7D32; text-transform:uppercase; }
    .pay-total-amount { font-size:17px; font-weight:bold; color:#1B5E20; }
    table { width:100%; border-collapse:collapse; }
    th { background:#E8EAF6; color:#283593; padding:5px 8px; border-bottom:2px solid #C5CAE9; font-size:9.5px; }
    td { padding:4px 8px; border-bottom:1px solid #EEE; font-size:10px; }
    tr:last-child td { border-bottom:none; }
    tr:nth-child(even) td { background:#FAFAFA; }
    .right { text-align:right; } .center { text-align:center; } .bold { font-weight:bold; }
    .bold-green { font-weight:bold; color:#2E7D32; }
    .badge-desc-name { background:#FFF3E0; color:#E65100; border:1px solid #FFCC80; border-radius:3px; padding:1px 5px; font-size:9px; font-weight:bold; }
    .desc-origen { font-size:8.5px; color:#888; }
    .grand-total { margin-top:20px; background:#E8F5E9; border:2px solid #A5D6A7; border-radius:6px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; }
    .grand-left .grand-label { font-size:11px; color:#555; }
    .grand-left .grand-breakdown { font-size:9.5px; color:#777; margin-top:3px; }
    .grand-amount { font-size:22px; font-weight:bold; color:#1B5E20; }
    .footer { margin-top:16px; text-align:center; font-size:9px; color:#bbb; border-top:1px solid #eee; padding-top:8px; }
    @media print { body { padding:10px; } .group { page-break-inside:avoid; } }
  </style>
</head>
<body>
  <div class="doc-header">
    <div>
      <div class="doc-title">COMPROBANTE DE PAGO DE COMISIONES</div>
      <div style="font-size:13px;color:#1565C0;font-weight:bold;margin-top:2px;">${numLabel}</div>
    </div>
    <div class="doc-meta">
      Generado: ${fechaGeneracion}<br>
      ${periodoParts.length ? periodoParts.join(' · ') : 'Sin filtro de período'}
    </div>
  </div>
  <div class="global-summary">
    <div class="gs-item"><div class="gs-label">Comisiones</div><div class="gs-value">${printDialog.value.items.length}</div></div>
    <div class="gs-item"><div class="gs-label">🏍️ Motos</div><div class="gs-value">${totalMotos}</div></div>
    <div class="gs-item"><div class="gs-label">🚗 Vehículos</div><div class="gs-value">${totalVehiculos}</div></div>
    <div class="gs-item"><div class="gs-label">Beneficiarios</div><div class="gs-value">${groups.length}</div></div>
    <div class="gs-item"><div class="gs-label">TOTAL GENERAL</div><div class="gs-value">${formatCOP(totalGeneral)}</div></div>
  </div>
  ${groupsHtml}
  <div class="grand-total">
    <div class="grand-left">
      <div class="grand-label">TOTAL GENERAL A PAGAR (${groups.length} beneficiario${groups.length !== 1 ? 's' : ''})</div>
      <div class="grand-breakdown">Dateo asesores: ${formatCOP(totalDateoGlobal)} &nbsp;·&nbsp; Incentivos convenios: ${formatCOP(totalIncentivoGlobal)}</div>
    </div>
    <div class="grand-amount">${formatCOP(totalGeneral)}</div>
  </div>
  <div class="footer">Comprobante generado automáticamente · Sistema de Comisiones · ${fechaGeneracion}</div>
  ${printScript}
</body>
</html>`

  const w = window.open('', '_blank')
  if (!w) return
  w.document.write(html)
  w.document.close()
  w.focus()
}
/* ── Justificación del pago ── */
interface JustificacionPago {
  icono: string
  titulo: string
  color: string
  descripcion: string
  lineas: Array<{ label: string; valor: string }>
}

function buildJustificacion(item: ComisionDetailExtended): JustificacionPago {
  const turno = item.turno
  const esRecurrente = turno?.es_recurrente ?? false
  const esRecuperacion = turno?.es_recuperacion ?? false
  const esNuevo = !esRecurrente && !esRecuperacion
  const tieneConvenio = !!item.convenio
  const montoAsesor = Number(item.monto_asesor ?? item.valor_unitario ?? 0)
  const montoConvenio = Number(item.monto_convenio ?? item.valor_cliente ?? 0)
  const tieneDescuento = !!item.descuento
  const esAvance = item.es_avance ?? false

  // ── CASO: AVANCE ──
  if (esAvance) {
    const base = Number(item.base ?? 0)
    const descMonto = Number(item.descuento_monto_aplicado ?? 0)
    return {
      icono: 'mdi-cash-fast',
      titulo: 'Avance aplicado en factura',
      color: 'purple',
      descripcion: 'El propietario recibió un descuento en la factura equivalente al incentivo. El convenio cobra solo la diferencia pendiente.',
      lineas: [
        { label: 'Incentivo base', valor: formatCOP(base) },
        { label: 'Avance cobrado en factura', valor: formatCOP(descMonto) },
        { label: 'Incentivo final para convenio', valor: formatCOP(montoConvenio) },
        { label: 'Dateo asesor comercial', valor: formatCOP(montoAsesor) },
      ],
    }
  }

  // ── CASO: NUEVO + INFORMATIVO ──
  if (esNuevo && tieneDescuento && montoConvenio === 0 && montoAsesor > 0 && montoAsesor < 10000) {
    return {
      icono: 'mdi-tag-check',
      titulo: 'Cliente nuevo con descuento informativo',
      color: 'orange-darken-2',
      descripcion: `Se aplicó el descuento "${item.descuento!.nombre}". El asesor cobra el valor de dateo recurrente en lugar del valor nuevo directo. El convenio no recibe incentivo.`,
      lineas: [
        { label: 'Descuento aplicado', valor: item.descuento!.nombre },
        { label: 'Origen descuento', valor: item.descuento_origen === 'caja' ? 'En caja' : 'Pre-marcado' },
        { label: 'Asesor cobra (reducido)', valor: formatCOP(montoAsesor) },
        { label: 'Convenio cobra', valor: formatCOP(montoConvenio) },
      ],
    }
  }

  // ── CASO: NUEVO con convenio (descuento caja → convenio $0) ──
  if (esNuevo && tieneDescuento && montoConvenio === 0 && montoAsesor === 0) {
    return {
      icono: 'mdi-tag-off',
      titulo: 'Cliente nuevo — descuento aplicado en caja',
      color: 'orange-darken-2',
      descripcion: `El descuento "${item.descuento!.nombre}" fue aplicado en caja. Ni el asesor ni el convenio reciben comisión en este caso.`,
      lineas: [
        { label: 'Descuento', valor: item.descuento!.nombre },
        { label: 'Dateo asesor', valor: formatCOP(montoAsesor) },
        { label: 'Incentivo convenio', valor: formatCOP(montoConvenio) },
      ],
    }
  }

  // ── CASO: NUEVO sin convenio ──
  if (esNuevo && !tieneConvenio) {
    return {
      icono: 'mdi-account-star',
      titulo: 'Cliente nuevo — asesor directo',
      color: 'success',
      descripcion: 'Primera visita del cliente. El asesor comercial lo dató directamente sin convenio, por lo que cobra el valor nuevo directo completo.',
      lineas: [
        { label: 'Tipo visita', valor: 'Primera visita' },
        { label: 'Canal', valor: 'Sin convenio (directo)' },
        { label: 'Asesor cobra', valor: formatCOP(montoAsesor) },
      ],
    }
  }

  // ── CASO: NUEVO con convenio — convenio datea ──
  // Con el fix: montoAsesor tiene el valor, montoConvenio siempre es $0
  if (esNuevo && tieneConvenio && montoConvenio === 0 && !tieneDescuento && !esAvance) {
    return {
      icono: 'mdi-account-star',
      titulo: 'Cliente nuevo — asesor convenio datea',
      color: 'success',
      descripcion: 'Primera visita del cliente. El propio asesor del convenio realizó el dateo, por lo que recibe el incentivo completo configurado para este tipo de vehículo.',
      lineas: [
        { label: 'Tipo visita', valor: 'Primera visita' },
        { label: 'Convenio', valor: item.convenio!.nombre },
        { label: 'Incentivo convenio cobra', valor: formatCOP(montoConvenio) },
      ],
    }
  }

  // ── CASO: NUEVO con convenio — comercial datea ──
  if (esNuevo && tieneConvenio && montoAsesor > 0 && montoConvenio > 0) {
    return {
      icono: 'mdi-account-star',
      titulo: 'Cliente nuevo — comercial datea con convenio',
      color: 'success',
      descripcion: 'Primera visita del cliente. Un asesor comercial realizó el dateo y existe un convenio activo, por lo que ambos reciben comisión.',
      lineas: [
        { label: 'Tipo visita', valor: 'Primera visita' },
        { label: 'Asesor comercial cobra', valor: formatCOP(montoAsesor) },
        { label: `Convenio "${item.convenio!.nombre}" cobra`, valor: formatCOP(montoConvenio) },
      ],
    }
  }

  // ── CASO: RECURRENTE con continuidad ──
  // Con el fix: montoAsesor tiene el valor (él es asesor Y convenio)
  if (esRecurrente && tieneConvenio && montoConvenio === 0 && montoAsesor > 0 && !esAvance) {
    const meses = turno?.meses_desde_ultima_visita ?? null
    return {
      icono: 'mdi-account-clock',
      titulo: 'Recurrente con continuidad de asesor',
      color: 'warning',
      descripcion: 'El cliente ya visitó antes y el mismo convenio lo dató en la visita anterior. Por continuidad, el convenio recibe el incentivo completo.',
      lineas: [
        { label: 'Meses desde última visita', valor: meses ? `${meses} meses` : '—' },
        { label: 'Turno anterior', valor: turno?.ultimo_turno_id ? `#${turno.ultimo_turno_id}` : '—' },
        { label: 'Continuidad', valor: '✅ Sí — mismo asesor/convenio' },
        { label: 'Asesor convenio cobra (él mismo dateó)', valor: formatCOP(montoAsesor) },
      ],
    }
  }

  // ── CASO: RECURRENTE sin continuidad ──
  if (esRecurrente && (montoAsesor > 0 || montoConvenio === 0)) {
    const meses = turno?.meses_desde_ultima_visita ?? null
    return {
      icono: 'mdi-account-clock',
      titulo: 'Recurrente sin continuidad',
      color: 'warning',
      descripcion: 'El cliente ya visitó antes, pero la visita anterior fue datada por un asesor distinto. Por eso el asesor actual solo cobra el valor de dateo recurrente, no el incentivo completo.',
      lineas: [
        { label: 'Meses desde última visita', valor: meses ? `${meses} meses` : '—' },
        { label: 'Turno anterior', valor: turno?.ultimo_turno_id ? `#${turno.ultimo_turno_id}` : '—' },
        { label: 'Continuidad', valor: '❌ No — diferente asesor en visita anterior' },
        { label: 'Asesor cobra (recurrente)', valor: formatCOP(montoAsesor) },
        { label: 'Convenio cobra', valor: formatCOP(montoConvenio) },
      ],
    }
  }

  // ── CASO: RECUPERACIÓN ──
  if (esRecuperacion) {
    const meses = turno?.meses_desde_ultima_visita ?? null
    return {
      icono: 'mdi-account-reactivate',
      titulo: 'Recuperación de cliente',
      color: 'amber-darken-2',
      descripcion: `El cliente llevaba ${meses ? `${meses} meses` : 'mucho tiempo'} sin visitar. Se aplica el valor de recuperación, mayor al recurrente normal, para incentivar la reactivación.`,
      lineas: [
        { label: 'Meses sin visitar', valor: meses ? `${meses} meses` : '—' },
        { label: 'Turno anterior', valor: turno?.ultimo_turno_id ? `#${turno.ultimo_turno_id}` : '—' },
        { label: 'Asesor cobra (recuperación)', valor: formatCOP(montoAsesor) },
        ...(montoConvenio > 0 ? [{ label: 'Convenio cobra', valor: formatCOP(montoConvenio) }] : []),
      ],
    }
  }

  // Fallback genérico
  return {
    icono: 'mdi-information',
    titulo: 'Comisión generada',
    color: 'grey',
    descripcion: 'Comisión calculada según las reglas de configuración vigentes.',
    lineas: [
      { label: 'Dateo asesor', valor: formatCOP(montoAsesor) },
      { label: 'Incentivo convenio', valor: formatCOP(montoConvenio) },
    ],
  }
}
/* ══════════════════════════════════════════════════════════
   CREAR COMISIÓN
══════════════════════════════════════════════════════════ */
const crearDialog = ref<{
  visible: boolean
  loading: boolean
  step: 1 | 2
  searchPlaca: string
  searchLoading: boolean
  searchResults: TurnoParaComision[]
  turnoSeleccionado: TurnoParaComision | null
  conveniosParaCrear: { id: number; nombre: string }[]
  conveniosCrearLoading: boolean
  form: {
    tipoAsesor: '' | 'COMERCIAL' | 'CONVENIO'
    asesorId: number | null
    convenioId: number | null
    montoAsesor: string
    montoConvenio: string
    tipoCliente: 'NUEVO' | 'RECURRENTE' | 'RECUPERACION'
    descuentoId: number | null
    observacionDateo: string
    esAvance: boolean
  }
}>({
  visible: false,
  loading: false,
  step: 1,
  searchPlaca: '',
  searchLoading: false,
  searchResults: [],
  turnoSeleccionado: null,
  conveniosParaCrear: [],
  conveniosCrearLoading: false,
  form: {
    tipoAsesor: '',
    asesorId: null,
    convenioId: null,
    montoAsesor: '0',
    montoConvenio: '0',
    tipoCliente: 'NUEVO',
    descuentoId: null,
    observacionDateo: '',
    esAvance: false,
  },
})

function turnoTipoVehiculoIcon(tv: string) {
  return (tv ?? '').includes('Moto') ? 'mdi-motorbike' : 'mdi-car'
}
function turnoTipoVehiculoColor(tv: string) {
  return (tv ?? '').includes('Moto') ? 'deep-purple' : 'teal'
}
function turnoTipoVehiculoLabel(tv: string) {
  return (tv ?? '').includes('Moto') ? 'Moto' : 'Vehículo'
}

async function abrirCrear() {
  crearDialog.value = {
    visible: true,
    loading: false,
    step: 1,
    searchPlaca: '',
    searchLoading: false,
    searchResults: [],
    turnoSeleccionado: null,
    conveniosParaCrear: [],
    conveniosCrearLoading: false,
    form: {
      tipoAsesor: '',
      asesorId: null,
      convenioId: null,
      montoAsesor: '0',
      montoConvenio: '0',
      tipoCliente: 'NUEVO',
      descuentoId: null,
      observacionDateo: '',
      esAvance: false,
    },
  }
  await cargarTurnosHoy()
}

async function cargarTurnosHoy() {
  crearDialog.value.searchLoading = true
  try {
    const hoy = new Date().toISOString().substring(0, 10)
    crearDialog.value.searchResults = await buscarTurnosParaComision({
      fechaInicio: hoy,
      fechaFin: hoy,
    })
  } finally {
    crearDialog.value.searchLoading = false
  }
}

async function buscarTurnosPorPlacaCrear() {
  const placa = crearDialog.value.searchPlaca.trim()
  if (!placa) { await cargarTurnosHoy(); return }
  crearDialog.value.searchLoading = true
  try {
    crearDialog.value.searchResults = await buscarTurnosParaComision({ placa })
  } finally {
    crearDialog.value.searchLoading = false
  }
}

function seleccionarTurnoParaComision(turno: TurnoParaComision) {
  crearDialog.value.turnoSeleccionado = turno
  crearDialog.value.step = 2
  const t = turno as any
  crearDialog.value.form.tipoCliente =
    (t.esRecuperacion ?? t.es_recuperacion)
      ? 'RECUPERACION'
      : (t.esRecurrente ?? t.es_recurrente)
      ? 'RECURRENTE'
      : 'NUEVO'
}

function volverABuscarTurno() {
  crearDialog.value.step = 1
  crearDialog.value.turnoSeleccionado = null
}

async function onTipoAsesorCrearChange() {
  crearDialog.value.form.asesorId = null
  crearDialog.value.form.convenioId = null
  crearDialog.value.conveniosParaCrear = []
}

async function onAsesorCrearChange(asesorId: number | null) {
  crearDialog.value.form.convenioId = null
  crearDialog.value.conveniosParaCrear = []
  if (!asesorId || crearDialog.value.form.tipoAsesor !== 'COMERCIAL') return
  crearDialog.value.conveniosCrearLoading = true
  try {
    crearDialog.value.conveniosParaCrear = await listConveniosDeAsesor(asesorId)
  } finally {
    crearDialog.value.conveniosCrearLoading = false
  }
}

async function guardarCreacion() {
  const { turnoSeleccionado, form } = crearDialog.value
  if (!turnoSeleccionado) return
  crearDialog.value.loading = true
  try {
    const hecho = await conConfirmacionSinComision(
      (confirmar) =>
        createComision({
          turno_id: turnoSeleccionado.id,
          asesor_id: form.asesorId,
          convenio_id: form.convenioId,
          monto_asesor: Number(form.montoAsesor) || 0,
          monto_convenio: Number(form.montoConvenio) || 0,
          tipo_cliente: form.tipoCliente,
          descuento_id: form.descuentoId,
          dateo_observacion: form.observacionDateo.trim() || null,
          es_avance: form.esAvance,
          ...(confirmar ? { confirmar_excepcion: true } : {}),
        }),
      pedirConfirmacionSinComision,
    )
    if (!hecho) return
    crearDialog.value.visible = false
    await loadItems()
  } finally {
    crearDialog.value.loading = false
  }
}

const asesoresComerciales3 = computed(() =>
  allAsesores.value.filter((a) => !String(a.tipo ?? '').toUpperCase().includes('CONVENIO'))
)
const asesoresConvenio3 = computed(() =>
  allAsesores.value.filter((a) => String(a.tipo ?? '').toUpperCase().includes('CONVENIO'))
)
/* ── Watchers ── */
watch(activeTab, (val) => {
  if (val === 'metas' && metaRows.value.length === 0) loadMetas()
})

/* ── Init ── */
loadCatalogos()
loadItems()
loadResumen()
</script>

<style scoped>
.scroll-wrapper {
  position: relative;
}
/*
 * Nota: se intentó un breakout con margin-right negativo para ganar el
 * padding de v-main (pa-15), pero el v-card que envuelve TODA la vista
 * (rounded-xl) tiene overflow:hidden (para recortar las esquinas
 * redondeadas) y recorta cualquier contenido que intente salir de su
 * propio borde ANTES de llegar al padding de v-main — verificado con
 * Playwright (el borde real del card queda ~60px adentro del borde de
 * v-container). Cualquier breakout real requeriría sacar la tabla fuera
 * del v-card (cambio estructural mayor, no incluido aquí). Por eso todo
 * el ahorro de espacio viene de compactar la tabla misma (ver abajo).
 */

/*
 * El scroll horizontal no era por falta de espacio de sobra: era
 * min-width:1400px fijo + padding por defecto de Vuetify en 14 columnas
 * + una columna "Placa" duplicada (el dato ya vive en "Turno"). Se quitó
 * esa columna, se compacta el padding/tipografía, se permite wrap en
 * columnas de texto largo (Asesor/Convenio) en vez de forzar una sola
 * línea, se redujeron los botones de Acciones, y se recupera el padding
 * fijo de v-main con el margin-right de arriba.
 */
.scroll-content :deep(table td),
.scroll-content :deep(table th) {
  padding: 0 4px !important;
}
.scroll-content :deep(table) {
  font-size: 0.8125rem;
}
.cell-wrap {
  display: inline-block;
  white-space: normal;
  max-width: 130px;
  line-height: 1.25;
  word-break: break-word;
}
.acciones-cell {
  gap: 0;
}
.acciones-cell :deep(.v-btn) {
  min-width: 26px;
}
.descuento-chip.v-chip {
  height: auto;
  min-height: 20px;
  white-space: normal;
  max-width: 105px;
}
.descuento-chip :deep(.v-chip__content) {
  white-space: normal;
  line-height: 1.2;
  padding: 2px 0;
}
.scroll-top {
  overflow-x: auto;
  overflow-y: hidden;
}
.scroll-content {
  overflow-x: auto;
}

.rounded-xl { border-radius: 16px; }
.kpi-card { height: 100%; }
.kpi-clickable {
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}
.kpi-clickable:hover { transform: translateY(-2px); }
.kpi-active {
  border: 2px solid rgba(var(--v-theme-on-surface), 0.87);
}
.kpi-active-check {
  position: absolute;
  top: 8px;
  right: 8px;
  color: white;
}
.celda-calculo {
  min-width: 170px;
  max-width: 240px;
}
.regla-corta {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
}
.regla-larga {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  word-break: break-word;
}
</style>
