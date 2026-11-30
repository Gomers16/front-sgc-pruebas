<template>
  <v-container class="mt-4 mt-sm-6">
    <v-card elevation="8" class="pa-0 rounded-xl rounded-sm-2xl card-surface">
      <!-- Header corporativo -->
      <div class="card-header px-4 px-sm-6 py-3 py-sm-5">
        <div class="header-left">
          <div class="icon-pill d-none d-sm-inline-flex">
            <v-icon size="22">mdi-clipboard-text-outline</v-icon>
          </div>
          <div class="title-group">
            <h2 class="title text-h6 text-sm-h5">Crear Turno</h2>
            <p class="subtitle d-none d-sm-block">Registra un nuevo turno con los datos mínimos requeridos</p>
          </div>
        </div>

        <div class="d-flex align-center flex-wrap" style="gap:6px">
          <v-chip
            class="turno-chip"
            :size="$vuetify.display.xs ? 'small' : 'default'"
            variant="elevated"
            prepend-icon="mdi-counter"
          >
            <span class="d-none d-sm-inline">Global: </span>{{ turnoNumeroGlobalNext ?? '...' }}
          </v-chip>
          <v-chip
            class="turno-chip"
            :size="$vuetify.display.xs ? 'small' : 'default'"
            variant="elevated"
            prepend-icon="mdi-counter"
          >
            {{ servicioCodigoActual || 'SERV' }}: {{ turnoNumeroServicioNext ?? '...' }}
          </v-chip>
        </div>
      </div>

      <v-divider class="mx-4 mx-sm-6 divider-muted" />

      <div class="pa-4 pa-sm-6 pa-md-8">
        <!-- 🔎 BARRA DE BÚSQUEDA — oculta en TRAMITES -->
        <v-row v-if="!esTramites" class="mb-3 mb-sm-4" align="end" dense>
          <v-col cols="12" sm="4">
            <v-text-field
              v-model="form.placa"
              label="Buscar por Placa"
              variant="outlined"
              :density="$vuetify.display.xs ? 'compact' : 'comfortable'"
              prepend-inner-icon="mdi-car-search"
              @input="onPlacaInput"
              @keydown.enter="doSearch(true)"
              :disabled="buscando"
              hint="Ej: ABC123"
              persistent-hint
            />
          </v-col>
          <v-col cols="12" sm="4">
            <v-text-field
              v-model="telefonoBusqueda"
              label="Buscar por Teléfono"
              variant="outlined"
              :density="$vuetify.display.xs ? 'compact' : 'comfortable'"
              prepend-inner-icon="mdi-phone-search"
              @keydown.enter="doSearch(true)"
              :disabled="buscando"
              hint="Opcional. Solo dígitos"
              persistent-hint
            />
          </v-col>
          <v-col cols="12" sm="4" class="d-flex gap-2">
            <v-btn
              color="primary"
              class="font-weight-bold"
              :block="$vuetify.display.xs"
              :size="$vuetify.display.xs ? 'small' : 'default'"
              :loading="buscando"
              @click="doSearch(true)"
            >
              <v-icon left>mdi-magnify</v-icon>
              Buscar
            </v-btn>
            <v-btn
              color="grey-darken-1"
              variant="outlined"
              :block="$vuetify.display.xs"
              :size="$vuetify.display.xs ? 'small' : 'default'"
              @click="resetBusqueda"
              :disabled="buscando"
            >
              <v-icon left>mdi-broom</v-icon>
              <span class="d-none d-sm-inline">Limpiar</span>
            </v-btn>
          </v-col>
        </v-row>

        <!-- Mensaje cuando no hay resultados pero se ingresó algo -->
        <v-alert
          v-if="noResultados && !esTramites"
          type="info"
          variant="tonal"
          class="mb-3 mb-sm-4"
          :density="$vuetify.display.xs ? 'compact' : 'default'"
          :text="mensajeNoResultados"
        />

        <v-form ref="formRef" @submit.prevent="openConfirmDialog">
          <v-row dense>
            <!-- Servicio -->
            <v-col cols="12">
              <v-select
                v-model="form.servicioId"
                :items="serviciosItems"
                :loading="serviciosLoading"
                label="Servicio"
                variant="outlined"
                required
                :density="$vuetify.display.xs ? 'compact' : 'comfortable'"
                hide-details
                prepend-inner-icon="mdi-wrench-cog"
                class="servicio-fit"
                :rules="[(v: any) => !!v || 'El servicio es requerido']"
              />
            </v-col>

            <!-- Fecha y Hora -->
            <v-col cols="12" sm="6">
              <v-text-field
                v-model="form.fecha"
                label="Fecha"
                variant="outlined"
                readonly
                :density="$vuetify.display.xs ? 'compact' : 'comfortable'"
                prepend-inner-icon="mdi-calendar"
              />
            </v-col>
            <v-col cols="12" sm="6">
              <v-text-field
                :model-value="formattedHoraIngreso"
                label="Hora de Ingreso"
                variant="outlined"
                readonly
                :density="$vuetify.display.xs ? 'compact' : 'comfortable'"
                prepend-inner-icon="mdi-clock-time-four-outline"
              />
            </v-col>

            <!-- ========== CAMPOS TRAMITES ========== -->
            <template v-if="esTramites">
              <v-col cols="12">
                <v-alert type="info" variant="tonal" density="comfortable" icon="mdi-information-outline" class="rounded-lg">
                  Completa los datos del solicitante. El tipo de trámite se puede categorizar después.
                </v-alert>
              </v-col>
              <v-col cols="12" sm="6">
                <v-text-field v-model="tramiteForm.nombreCliente" label="Nombre completo *" variant="outlined" :density="$vuetify.display.xs ? 'compact' : 'comfortable'" prepend-inner-icon="mdi-account" :rules="[(v: any) => !!v || 'El nombre es requerido']" />
              </v-col>
              <v-col cols="12" sm="6">
                <v-text-field v-model="tramiteForm.cedula" label="Cédula *" variant="outlined" :density="$vuetify.display.xs ? 'compact' : 'comfortable'" prepend-inner-icon="mdi-card-account-details-outline" :rules="[(v: any) => !!v || 'La cédula es requerida']" />
              </v-col>
              <v-col cols="12" sm="6">
                <v-text-field v-model="tramiteForm.telefono" label="Teléfono *" variant="outlined" :density="$vuetify.display.xs ? 'compact' : 'comfortable'" prepend-inner-icon="mdi-phone-outline" :rules="[(v: any) => !!v || 'El teléfono es requerido']" />
              </v-col>
              <v-col cols="12" sm="6">
                <v-text-field
                  v-model="tramiteForm.placa"
                  label="Placa del vehículo"
                  @input="tramiteForm.placa = ($event.target as HTMLInputElement).value.toUpperCase().replace(/\s/g, '')"
                  variant="outlined"
                  :density="$vuetify.display.xs ? 'compact' : 'comfortable'"
                  prepend-inner-icon="mdi-car"
                  hint="Opcional · ej: ABC123"
                  persistent-hint
                  maxlength="10"
                  clearable
                />
              </v-col>
            </template>
            <!-- ======================================= -->
            <!-- Placa — oculta en TRAMITES -->
            <v-col v-if="!esTramites" cols="12" sm="6">
              <v-text-field
                v-model="form.placa"
                label="Placa del Vehículo"
                variant="outlined"
                required
                :density="$vuetify.display.xs ? 'compact' : 'comfortable'"
                prepend-inner-icon="mdi-car-info"
                @input="onPlacaInput"
                :rules="[(v: any) => !!v || 'La placa es requerida']"
              />
            </v-col>

            <!-- Tipo de Vehículo — oculto en TRAMITES -->
            <v-col v-if="!esTramites" cols="12" sm="6">
              <v-select
                v-model="form.tipoVehiculo"
                :items="tipoVehiculoItems"
                label="Tipo de Vehículo"
                variant="outlined"
                required
                :density="$vuetify.display.xs ? 'compact' : 'comfortable'"
                prepend-inner-icon="mdi-car-multiple"
                :rules="[(v: any) => !!v || 'El tipo de vehículo es requerido']"
              />
            </v-col>

            <!-- ¿Cómo se enteró de nosotros? — oculto en TRAMITES -->
            <v-col v-if="!esTramites" cols="12" sm="6">
              <v-select
                v-model="form.medioEntero"
                :items="medioEnteroItems"
                label="¿Cómo se enteró de nosotros?"
                variant="outlined"
                required
                :density="$vuetify.display.xs ? 'compact' : 'comfortable'"
                prepend-inner-icon="mdi-account-question"
                :rules="[(v: any) => !!v || 'Este campo es requerido']"
              />
            </v-col>

            <!-- Campos específicos cuando el medio es ASESOR -->
            <template v-if="form.medioEntero === 'asesor'">
              <v-col cols="12" sm="6">
                <v-text-field
                  v-model="form.asesorNombre"
                  label="Nombre del Asesor"
                  variant="outlined"
                  :density="$vuetify.display.xs ? 'compact' : 'comfortable'"
                  prepend-inner-icon="mdi-account-tie"
                  :rules="[(v: any) => !!v || 'El nombre del asesor es requerido']"
                />
              </v-col>
            </template>

            <!-- 🆕 Telemercadeo: asesor de Telemercadeo y origen (obligatorios, sin dateo nuevo) -->
            <template v-if="form.medioEntero === 'call_center'">
              <v-col cols="12" sm="6">
                <v-autocomplete
                  v-model="form._teleAgenteId"
                  :items="opcionesTele.asesores"
                  item-title="nombre"
                  item-value="id"
                  label="Asesor de Telemercadeo *"
                  variant="outlined"
                  :loading="cargandoOpcionesTele"
                  :density="$vuetify.display.xs ? 'compact' : 'comfortable'"
                  prepend-inner-icon="mdi-headset"
                  :rules="[(v: any) => !!v || 'El asesor de Telemercadeo es requerido']"
                />
              </v-col>
              <v-col cols="12" sm="6">
                <v-select
                  v-model="form._teleOrigenId"
                  :items="opcionesTele.origenes"
                  item-title="nombre"
                  item-value="id"
                  label="Origen *"
                  variant="outlined"
                  :loading="cargandoOpcionesTele"
                  :density="$vuetify.display.xs ? 'compact' : 'comfortable'"
                  prepend-inner-icon="mdi-source-branch"
                  :rules="[(v: any) => !!v || 'El origen es requerido']"
                />
              </v-col>
            </template>

            <!-- Aviso: el dateo encontrado es de otro servicio -->
            <v-col cols="12" v-if="dateoServicioDesajustado">
              <v-alert
                type="warning"
                icon="mdi-alert-decagram"
                variant="tonal"
                density="comfortable"
                border="start"
                prominent
                class="rounded-lg"
              >
                Este dateo fue registrado para <strong>{{ busquedaDateo?.servicioCodigo }}</strong>.
              </v-alert>
            </v-col>

            <!-- 👇 Panel "Datos detectados" SOLO si hay resultados y NO es TRAMITES -->
            <v-col cols="12" v-if="hasBusqueda && !esTramites">
              <v-card variant="tonal" class="pa-3 pa-sm-4 rounded-xl">
                <div class="d-flex align-center justify-space-between mb-2 mb-sm-3">
                  <div class="d-flex align-center" style="gap:8px">
                    <v-icon :size="$vuetify.display.xs ? 18 : 20">mdi-magnify</v-icon>
                    <strong class="text-caption text-sm-body-2">Datos detectados</strong>
                    <v-progress-circular v-if="buscando" indeterminate size="18" class="ml-2" />
                  </div>

                  <!-- CHIP sugerencia de captación -->
                  <v-chip
                    v-if="captacionChipText"
                    color="primary"
                    variant="elevated"
                    :size="$vuetify.display.xs ? 'x-small' : 'small'"
                    prepend-icon="mdi-bullhorn"
                  >
                    <span class="text-caption">{{ captacionChipText }}</span>
                  </v-chip>
                </div>

                <!-- 💙 FILA CHIPS: CONVENIO / ASESOR / ÚLTIMA VISITA -->
                <div class="d-flex flex-wrap mb-2 mb-sm-3" style="gap:6px">
                  <!-- Convenio detectado (sin SIN-COD) -->
                  <v-chip
                    v-if="convenioDetectado"
                    color="deep-purple-accent-4"
                    class="text-white"
                    variant="elevated"
                    :size="$vuetify.display.xs ? 'x-small' : 'small'"
                    prepend-icon="mdi-file-document-outline"
                  >
                    <span class="text-caption">Convenio: {{ formatConvenioChip(convenioDetectado) }}</span>
                  </v-chip>

                  <!-- Asesor asignado (sin el texto 'Asesor convenio') -->
                  <v-chip
                    v-if="asesorAsignadoLabel"
                    color="indigo"
                    class="text-white"
                    variant="elevated"
                    :size="$vuetify.display.xs ? 'x-small' : 'small'"
                    prepend-icon="mdi-account-tie"
                  >
                    <span class="text-caption">{{ asesorAsignadoLabel }}</span>
                  </v-chip>

                  <!-- Última visita -->
                  <v-chip
                    v-if="ultimaVisitaChip"
                    color="teal"
                    class="text-white"
                    variant="elevated"
                    :size="$vuetify.display.xs ? 'x-small' : 'small'"
                    prepend-icon="mdi-calendar-clock"
                  >
                    <span class="text-caption">{{ ultimaVisitaChip }}</span>
                  </v-chip>
                </div>

                <v-row dense>
                  <!-- Vehículo -->
                  <v-col cols="12" md="3" v-if="busquedaVehiculo?.clase?.nombre">
                    <v-text-field
                      :model-value="busquedaVehiculo?.clase?.nombre || ''"
                      label="Clase (detectada)"
                      readonly
                      variant="outlined"
                      :density="$vuetify.display.xs ? 'compact' : 'comfortable'"
                      prepend-inner-icon="mdi-label-outline"
                    />
                  </v-col>
                  <v-col cols="12" md="3" v-if="busquedaVehiculo?.marca">
                    <v-text-field
                      :model-value="busquedaVehiculo?.marca"
                      label="Marca (detectada)"
                      readonly
                      variant="outlined"
                      :density="$vuetify.display.xs ? 'compact' : 'comfortable'"
                      prepend-inner-icon="mdi-car-estate"
                    />
                  </v-col>
                  <v-col cols="12" md="3" v-if="busquedaVehiculo?.linea">
                    <v-text-field
                      :model-value="busquedaVehiculo?.linea"
                      label="Línea (detectada)"
                      readonly
                      variant="outlined"
                      :density="$vuetify.display.xs ? 'compact' : 'comfortable'"
                      prepend-inner-icon="mdi-car-sports"
                    />
                  </v-col>
                  <v-col cols="12" md="3" v-if="busquedaVehiculo?.modelo !== undefined">
                    <v-text-field
                      :model-value="String(busquedaVehiculo?.modelo ?? '')"
                      label="Modelo (detectado)"
                      readonly
                      variant="outlined"
                      :density="$vuetify.display.xs ? 'compact' : 'comfortable'"
                      prepend-inner-icon="mdi-numeric"
                    />
                  </v-col>

                  <!-- Cliente detectado -->
                  <v-col cols="12" md="4" v-if="busquedaCliente?.nombre">
                    <v-text-field
                      :model-value="busquedaCliente?.nombre"
                      label="Cliente"
                      readonly
                      variant="outlined"
                      :density="$vuetify.display.xs ? 'compact' : 'comfortable'"
                      prepend-inner-icon="mdi-account"
                    />
                  </v-col>
                  <v-col cols="12" md="4" v-if="busquedaCliente?.telefono">
                    <v-text-field
                      :model-value="busquedaCliente?.telefono"
                      label="Teléfono"
                      readonly
                      variant="outlined"
                      :density="$vuetify.display.xs ? 'compact' : 'comfortable'"
                      prepend-inner-icon="mdi-phone"
                    />
                  </v-col>
                  <v-col cols="12" md="4" v-if="busquedaCliente?.email">
                    <v-text-field
                      :model-value="busquedaCliente?.email"
                      label="Email"
                      readonly
                      variant="outlined"
                      :density="$vuetify.display.xs ? 'compact' : 'comfortable'"
                      prepend-inner-icon="mdi-email-outline"
                    />
                  </v-col>

                  <!-- 👇 PANEL DATEO (si hay dateo) - ACTUALIZADO -->
                  <v-col cols="12" v-if="busquedaDateo">
                    <v-card class="pa-2 pa-sm-4 rounded-lg dateo-card" variant="outlined">
                      <div class="d-flex align-center justify-space-between flex-wrap" style="gap:8px">
                        <div class="d-flex align-center" style="gap:10px">
                          <v-avatar :size="$vuetify.display.xs ? 56 : 72" variant="elevated">
                            <v-img
                              v-if="busquedaDateo.imagen_url"
                              :src="busquedaDateo.imagen_url"
                              alt="Evidencia placa/telefono"
                            />
                            <v-icon v-else :size="$vuetify.display.xs ? 32 : 40">mdi-image-off-outline</v-icon>
                          </v-avatar>
                          <div>
                            <div class="text-caption text-sm-subtitle-1 font-weight-600">
                              Dateo: <strong>{{ busquedaDateo.canal }}</strong>
                              <span v-if="busquedaDateo.agente" class="d-none d-sm-inline"> — {{ busquedaDateo.agente.nombre }}</span>
                            </div>
                            <div class="text-caption text-sm-body-2 text-medium-emphasis">
                              Registrado: {{ dateoFechaHora }}
                            </div>

                            <!-- 👇 NUEVO: Chip para ver observaciones -->
                            <div class="mt-2" v-if="busquedaDateo.observacion">
                              <v-chip
                                color="amber-darken-2"
                                variant="elevated"
                                :size="$vuetify.display.xs ? 'x-small' : 'small'"
                                prepend-icon="mdi-comment-text-outline"
                                @click="mostrarObservacionesDateo = true"
                                class="cursor-pointer"
                              >
                                <span class="text-caption">Ver observaciones del dateo</span>
                              </v-chip>
                            </div>

                            <!-- Convenio del dateo (sin SIN-COD) -->
                            <div class="mt-2" v-if="busquedaDateoConvenio">
                              <v-chip
                                color="deep-purple"
                                text-color="white"
                                variant="elevated"
                                :size="$vuetify.display.xs ? 'x-small' : 'small'"
                                prepend-icon="mdi-file-document-multiple-outline"
                              >
                                Convenio (dateo): {{ formatConvenioChip(busquedaDateoConvenio) }}
                              </v-chip>
                            </div>
                          </div>
                        </div>

                        <div class="d-flex align-center flex-wrap" style="gap:6px">
                          <v-chip
                            color="primary"
                            variant="elevated"
                            :size="$vuetify.display.xs ? 'x-small' : 'small'"
                            prepend-icon="mdi-bullhorn"
                          >
                            <span class="text-caption">
                              Captación: {{ busqueda?.captacionSugerida?.canal }}
                              <span v-if="busqueda?.captacionSugerida?.agente" class="d-none d-sm-inline"> — {{ busqueda?.captacionSugerida?.agente?.nombre }}</span>
                            </span>
                          </v-chip>

                          <v-chip
                            v-if="reservaVigente"
                            color="success"
                            variant="elevated"
                            :size="$vuetify.display.xs ? 'x-small' : 'small'"
                            prepend-icon="mdi-lock-clock"
                          >
                            <span class="text-caption d-none d-sm-inline">Reserva vigente hasta {{ reservaBloqueaHasta }}</span>
                            <span class="text-caption d-sm-none">Reservado</span>
                          </v-chip>
                          <v-chip
                            v-else
                            color="grey"
                            variant="tonal"
                            :size="$vuetify.display.xs ? 'x-small' : 'small'"
                            prepend-icon="mdi-lock-open-outline"
                          >
                            <span class="text-caption">Sin reserva</span>
                          </v-chip>
                        </div>
                      </div>
                    </v-card>
                  </v-col>
                </v-row>
              </v-card>
            </v-col>

            <v-col cols="12" v-if="alertaVentanaServicio">
              <v-alert
                type="warning"
                icon="mdi-clock-alert"
                variant="tonal"
                density="comfortable"
                class="rounded-lg"
              >
                <template v-if="alertaVentanaServicio.tipo === 'EN_VENTANA'">
                  <strong>⚠️ {{ alertaVentanaServicio.servicio }} próxima a vencer</strong><br />
                  Estás dentro de los {{ DIAS_VENTANA_PRE_VENCIMIENTO }} días antes del vencimiento
                  ({{ alertaVentanaServicio.vencimiento }}).
                  El turno se puede crear con normalidad.
                </template>
                <template v-else>
                  <strong>⚠️ {{ servicioAnterior(alertaVentanaServicio.servicio) }} vigente hasta {{ alertaVentanaServicio.vencimiento }}</strong><br />
                  Faltan {{ alertaVentanaServicio.diasRestantes }} días para el vencimiento.
                  Puedes crear el turno, pero al crearlo se pedirá confirmación.
                </template>
              </v-alert>
            </v-col>

            <!-- Segunda vez gratuita (RTM/PREV rechazado en las últimas 360 h) -->
            <v-col cols="12" v-if="ventanaSV && (ventanaSVAbierta || puedeForzarSV)">
              <v-alert
                v-if="ventanaSVAbierta"
                type="info"
                color="deep-purple"
                icon="mdi-autorenew"
                variant="tonal"
                density="comfortable"
                class="rounded-lg"
              >
                <strong>Segunda vez gratuita hasta {{ svHastaTexto }}</strong><br />
                Rechazada en el turno {{ ventanaSV.origenTurnoCodigo }} ({{ ventanaSV.origenFecha }}).
                Sin facturación, sin dateo y sin comisión: solo Puerta y Certificación.
                <v-checkbox
                  v-model="segundaVezConfirmada"
                  :disabled="svExcepcion === 'NO_APLICADA'"
                  label="Confirmo que el vehículo regresa por su segunda vez gratuita"
                  density="compact"
                  hide-details
                  class="mt-2"
                />
                <template v-if="puedeExcepcionSV">
                  <v-checkbox
                    :model-value="svExcepcion === 'NO_APLICADA'"
                    label="Excepción: no aplicar la segunda vez (se cobra como turno normal)"
                    density="compact"
                    hide-details
                    @update:model-value="toggleExcepcionSV('NO_APLICADA', $event)"
                  />
                  <v-text-field
                    v-if="svExcepcion === 'NO_APLICADA'"
                    v-model="svMotivo"
                    label="Motivo de la excepción (obligatorio)"
                    maxlength="255"
                    counter="255"
                    density="compact"
                    variant="outlined"
                    class="mt-2"
                  />
                </template>
              </v-alert>
              <v-alert
                v-else
                type="warning"
                icon="mdi-shield-key"
                variant="tonal"
                density="comfortable"
                class="rounded-lg"
              >
                <strong>
                  Segunda vez {{ ventanaSV.estado === 'VENCIDA' ? 'vencida' : 'ya no disponible' }}
                </strong>
                (turno {{ ventanaSV.origenTurnoCodigo }}, válida hasta {{ svHastaTexto }}).
                <v-checkbox
                  :model-value="svExcepcion === 'FORZADA'"
                  label="Excepción: forzar la segunda vez gratuita"
                  density="compact"
                  hide-details
                  @update:model-value="toggleExcepcionSV('FORZADA', $event)"
                />
                <v-text-field
                  v-if="svExcepcion === 'FORZADA'"
                  v-model="svMotivo"
                  label="Motivo de la excepción (obligatorio)"
                  maxlength="255"
                  counter="255"
                  density="compact"
                  variant="outlined"
                  class="mt-2"
                />
              </v-alert>
            </v-col>

            <v-col cols="12">
              <v-textarea
                v-model="form.observaciones"
                label="Observaciones (opcional)"
                :rows="$vuetify.display.xs ? 2 : 3"
                auto-grow
                variant="outlined"
                :density="$vuetify.display.xs ? 'compact' : 'comfortable'"
                prepend-inner-icon="mdi-comment-text-multiple"
              />
            </v-col>

            <!-- Botón crear -->
            <v-col cols="12" class="text-right mt-2 mt-sm-4">
              <v-btn
                color="primary"
                @click="openConfirmDialog"
                class="font-weight-bold action-btn"
                :block="$vuetify.display.xs"
                :size="$vuetify.display.xs ? 'default' : 'large'"
                :loading="isSubmitting"
                :disabled="isSubmitting"
              >
                <v-icon left>mdi-plus-circle</v-icon>
                <span v-if="$vuetify.display.xs">Crear turno</span>
                <span v-else>Crear nuevo turno</span>
              </v-btn>
            </v-col>
          </v-row>
        </v-form>
      </div>
    </v-card>

    <!-- Snackbar -->
    <v-snackbar
      v-model="snackbar.show"
      :color="snackbar.color"
      :timeout="snackbar.timeout"
      location="top right"
    >
      {{ snackbar.message }}
      <template #actions>
        <v-btn color="white" variant="text" @click="snackbar.show = false">Cerrar</v-btn>
      </template>
    </v-snackbar>

    <!-- Confirmación -->
    <v-dialog
      v-model="showConfirmDialog"
      max-width="340"
    >
      <v-card class="rounded-xl">
        <v-card-title class="headline text-center text-primary font-weight-bold pa-3 pa-sm-4 text-subtitle-1 text-sm-h6">
          {{ confirmDialogTitle }}
        </v-card-title>
        <v-card-text class="text-center text-caption text-sm-body-1 pa-3 pa-sm-4">
          {{ confirmDialogMessage }}
        </v-card-text>
        <v-card-actions class="justify-center pa-3 pa-sm-4">
          <v-btn
            color="grey-darken-1"
            variant="outlined"
            :size="$vuetify.display.xs ? 'small' : 'default'"
            @click="handleCancelAction"
          >
            Cancelar
          </v-btn>
          <v-btn
            :color="confirmDialogConfirmColor"
            variant="elevated"
            :size="$vuetify.display.xs ? 'small' : 'default'"
            @click="handleConfirmAction"
            class="bordered-dialog-button"
          >
            {{ confirmDialogConfirmText }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- RTM/SOAT antes de la ventana previa al vencimiento (409 WINDOW_BLOCK_CONFIRMABLE) -->
    <v-dialog
      v-model="showVentanaVigenciaDialog"
      :max-width="$vuetify.display.xs ? '100%' : '500'"
      :fullscreen="$vuetify.display.xs"
      persistent
    >
      <v-card class="rounded-xl">
        <v-card-title class="d-flex align-center justify-center py-4 py-sm-6">
          <v-icon color="warning" :size="$vuetify.display.xs ? 48 : 60">mdi-calendar-alert</v-icon>
        </v-card-title>
        <v-card-text class="text-center px-3 px-sm-4">
          <div class="text-subtitle-1 text-sm-h5 font-weight-bold mb-3">
            {{ servicioAnterior(ventanaVigenciaInfo?.servicio) }} sigue vigente
          </div>
          <div class="text-caption text-sm-body-1 text-left mx-auto" style="max-width: 360px">
            <div>Placa: <strong>{{ ventanaVigenciaInfo?.placa }}</strong></div>
            <div>
              Turno anterior de {{ ventanaVigenciaInfo?.servicio ?? 'este servicio' }}:
              <strong>{{ ventanaVigenciaInfo?.lastFinalizedOn }}</strong>
            </div>
            <div>Vence el: <strong>{{ ventanaVigenciaInfo?.vencimientoDate }}</strong></div>
            <div>
              Faltan <strong>{{ ventanaVigenciaInfo?.diasAntesDelVencimiento }}</strong>
              día{{ ventanaVigenciaInfo?.diasAntesDelVencimiento === 1 ? '' : 's' }} para el vencimiento.
            </div>
          </div>
          <div class="text-body-2 text-sm-subtitle-1 font-weight-medium mt-4">
            ¿Crear el turno de todas formas?
          </div>
        </v-card-text>
        <v-card-actions class="justify-center pb-4 pb-sm-6 gap-2">
          <v-btn
            variant="text"
            :size="$vuetify.display.xs ? 'small' : 'default'"
            :disabled="enviandoVentanaVigencia"
            @click="cancelarVentanaVigencia"
          >
            Cancelar
          </v-btn>
          <v-btn
            color="warning"
            variant="elevated"
            :size="$vuetify.display.xs ? 'small' : 'default'"
            :loading="enviandoVentanaVigencia"
            :disabled="enviandoVentanaVigencia"
            @click="confirmarVentanaVigencia"
          >
            Crear turno
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- 👇 NUEVO: Modal para mostrar observaciones del dateo -->
    <v-dialog
      v-model="mostrarObservacionesDateo"
      :max-width="$vuetify.display.xs ? '95%' : '600'"
      :fullscreen="$vuetify.display.xs"
    >
      <v-card class="rounded-xl">
        <v-card-title class="d-flex align-center justify-space-between pa-3 pa-sm-4 bg-amber-lighten-5">
          <div class="d-flex align-center" style="gap:8px">
            <v-icon color="amber-darken-2" :size="$vuetify.display.xs ? 20 : 24">
              mdi-comment-text-multiple-outline
            </v-icon>
            <span class="text-subtitle-1 text-sm-h6 font-weight-bold">
              Observaciones del Dateo
            </span>
          </div>
          <v-btn
            icon
            variant="text"
            :size="$vuetify.display.xs ? 'small' : 'default'"
            @click="mostrarObservacionesDateo = false"
          >
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-card-title>

        <v-divider />

        <v-card-text class="pa-3 pa-sm-5">
          <!-- Información del dateo -->
          <div class="mb-3 mb-sm-4">
            <div class="d-flex flex-wrap mb-2" style="gap:6px">
              <v-chip
                color="primary"
                variant="tonal"
                :size="$vuetify.display.xs ? 'x-small' : 'small'"
                prepend-icon="mdi-source-branch"
              >
                {{ busquedaDateo?.canal }}
              </v-chip>
              <v-chip
                v-if="busquedaDateo?.agente"
                color="indigo"
                variant="tonal"
                :size="$vuetify.display.xs ? 'x-small' : 'small'"
                prepend-icon="mdi-account-tie"
              >
                {{ busquedaDateo?.agente?.nombre }}
              </v-chip>
              <v-chip
                color="grey"
                variant="tonal"
                :size="$vuetify.display.xs ? 'x-small' : 'small'"
                prepend-icon="mdi-calendar-clock"
              >
                {{ dateoFechaHora }}
              </v-chip>
            </div>
          </div>

          <!-- Observaciones -->
          <v-card variant="tonal" class="pa-3 pa-sm-4 rounded-lg bg-amber-lighten-5">
            <div class="text-caption text-sm-body-2 font-weight-medium text-amber-darken-3 mb-2">
              📝 Observaciones registradas:
            </div>
            <div class="text-body-2 text-sm-body-1" style="white-space: pre-wrap;">
              {{ busquedaDateo?.observacion || 'Sin observaciones' }}
            </div>
          </v-card>

          <!-- Imagen si existe -->
          <div v-if="busquedaDateo?.imagen_url" class="mt-3 mt-sm-4">
            <div class="text-caption text-sm-body-2 font-weight-medium mb-2">
              📸 Evidencia fotográfica:
            </div>
            <v-img
              :src="busquedaDateo.imagen_url"
              :max-height="$vuetify.display.xs ? 250 : 400"
              class="rounded-lg"
              cover
            />
          </div>
        </v-card-text>

        <v-divider />

        <v-card-actions class="justify-end pa-3 pa-sm-4">
          <v-btn
            color="primary"
            variant="elevated"
            @click="mostrarObservacionesDateo = false"
            :size="$vuetify.display.xs ? 'small' : 'default'"
          >
            Cerrar
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<style scoped>
/* El select de servicio se ve "corto" aunque esté en una fila completa */
.servicio-fit { display:inline-block; min-width:120px; max-width:180px; }
.servicio-fit :deep(.v-input__control) { width:100%; }

/* —— Card base —— */
.card-surface {
  background: linear-gradient(180deg, #ffffff 0%, #f8f9fb 100%);
  border: 1px solid rgba(16,24,40,0.06);
}

/* —— Header —— */
.card-header {
  display:flex; align-items:center; justify-content:space-between; gap:12px;
  background:
    radial-gradient(1200px 200px at 20% -50%, rgba(25,118,210,.08), transparent 60%),
    radial-gradient(900px 180px at 80% -60%, rgba(76,175,80,.10), transparent 60%),
    linear-gradient(180deg, #ffffff, #f7f9fc);
  border-top-left-radius:12px; border-top-right-radius:12px;
}

@media (min-width: 600px) {
  .card-header {
    gap:16px;
    border-top-left-radius:16px; border-top-right-radius:16px;
  }
}

.header-left { display:flex; align-items:center; gap:12px; }
.icon-pill {
  display:inline-flex; align-items:center; justify-content:center;
  height:40px; width:40px; border-radius:10px;
  border:1px solid rgba(16,24,40,0.08); background:#fff;
  box-shadow:0 1px 2px rgba(16,24,40,0.06);
}
.title-group .title { margin:0; font-weight:700; letter-spacing:.2px; line-height:1.2; color:#0f172a; }
.title-group .subtitle { margin:2px 0 0 0; font-size:.925rem; color:#475569; }

.turno-chip :deep(.v-chip__content) { font-weight:600; }
.turno-chip {
  --chip-bg:#0ea5e9; background: linear-gradient(180deg,#0ea5e9,#0284c7);
  color:#fff; box-shadow:0 4px 12px rgba(2,132,199,0.25);
}

@media (min-width: 600px) {
  .turno-chip {
    box-shadow:0 6px 16px rgba(2,132,199,0.25);
  }
}

/* —— Divider —— */
.divider-muted { border-color: rgba(16,24,40,0.08) !important; }

/* —— Inputs —— */
:deep(.v-text-field .v-input__control),
:deep(.v-select .v-input__control) { border-radius:8px; }

@media (min-width: 600px) {
  :deep(.v-text-field .v-input__control),
  :deep(.v-select .v-input__control) { border-radius:10px; }
}

:deep(.v-input__prepend-inner .v-icon) { color:#1976D2; }

/* —— Button principal —— */
.action-btn {
  border-radius:10px !important; text-transform:none; letter-spacing:.2px;
  box-shadow:0 4px 12px rgba(25,118,210,.25) !important;
  border:1px solid rgba(16,24,40,0.06);
}

@media (min-width: 600px) {
  .action-btn {
    border-radius:12px !important;
    box-shadow:0 6px 16px rgba(25,118,210,.25) !important;
  }
}

.action-btn:hover {
  transform: translateY(-1px);
  box-shadow:0 10px 20px rgba(25,118,210,.28) !important;
}

/* —— Diálogo —— */
.bordered-dialog-button { box-shadow:0 2px 4px rgba(0,0,0,0.1), 0 0 0 1px black !important; }

/* —— Dateo panel —— */
.dateo-card {
  border: 1px dashed rgba(16,24,40,0.12);
  background: linear-gradient(180deg, #ffffff 0%, #f9fbfe 100%);
}

/* 👇 NUEVO: Estilos para el chip clickeable */
.cursor-pointer {
  cursor: pointer;
}

.cursor-pointer:hover {
  opacity: 0.9;
  transform: translateY(-1px);
  transition: all 0.2s ease;
}

/* util */
.d-flex.gap-2 { gap: 8px; }
.radio-row :deep(.v-label) { font-weight: 500; }
</style>

<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import { DateTime } from 'luxon'
import { authSetStore } from '@/stores/AuthStore'
import type { VForm } from 'vuetify/components'
import TurnosDelDiaService, {
  type CreateTurnoPayload,
  type OpcionesTelemercadeoTurno,
  type VentanaVigenciaConfirmable,
} from '@/services/turnosdeldiaService'
import { HttpError } from '@/services/http'
import { BusquedasService } from '@/services/busquedas_service'
import { TramitesService } from '@/services/tramitesService'
import {
  canalToMedio,
  medioEnteroItems,
  resolverCaptacionTurno,
  faltaDatosTelemercadeo,
  type CanalAtrib,
  type MedioEntero,
} from './canalCaptacion'
import { DIAS_VENTANA_PRE_VENCIMIENTO } from '@/utils/ventanaRtm'
import { etiquetaConvenioConCodigo } from '@/services/conveniosService'

/** ===== Parámetros de búsqueda ===== **/
const PLACA_REGEX = /^(?:[A-Z]{3}\d{3}|[A-Z]{3}\d{2}[A-Z]?|\d{3}[A-Z]{3})$/
// Solo para el disparo AUTOMÁTICO mientras se escribe: exige el patrón de
// 6 caracteres (el formato más común). Las placas de moto de 5 caracteres
// siguen funcionando vía PLACA_REGEX + botón "Buscar" manual (doSearch(true)).
const PLACA_COMPLETA_AUTO_REGEX = /^(?:[A-Z]{3}\d{3}|[A-Z]{3}\d{2}[A-Z]|\d{3}[A-Z]{3})$/
const TEL_LEN = 10
const AUTO_SEARCH_ON_COMPLETE = true

/** ===== Tipos ===== **/
type TipoVehiculoFrontend =
  | 'Liviano Particular'
  | 'Liviano Taxi'
  | 'Liviano Público'
  | 'Motocicleta'

type AgenteTipo = 'ASESOR_INTERNO' | 'ASESOR_EXTERNO' | 'TELEMERCADEO' | string

interface ServicioDTO { id: number; codigo: string; nombre: string }
interface ServicioItem { title: string; value: number }

interface SnackbarState { show: boolean; message: string; color: string; timeout: number }

interface ClaseVehiculoDTO { codigo?: string; nombre?: string }
interface VehiculoDTO {
  id?: number; placa?: string; marca?: string; linea?: string; modelo?: number;
  clase?: ClaseVehiculoDTO | null; clienteId?: number | null
}
interface ClienteDTO { id?: number; nombre?: string; telefono?: string; email?: string }

interface AgenteDTO { id: number; nombre: string; tipo: AgenteTipo }
interface ConvenioDTO { id: number; nombre: string; codigo: string | null; establecimiento?: string | null }
interface DateoRecienteDTO {
  id: number; canal: CanalAtrib; agente: AgenteDTO | null;
  placa: string | null; telefono: string | null; origen: string | null;
  observacion: string | null; imagen_url: string | null; created_at: string;
  consumido_turno_id: number | null; consumido_at: string | null;
  convenio?: ConvenioDTO | null;
  servicioId?: number | null;
  servicioCodigo?: string | null;
  /** 🆕 origen de Telemercadeo del dateo */
  telemercadeo_origen_id?: number | null;
}
interface ReservaDTO { vigente: boolean; bloqueaHasta: string | null }
interface CaptacionSugeridaDTO {
  canal: CanalAtrib; agente: AgenteDTO | null;
  /** 🆕 origen de Telemercadeo del dateo sugerido */
  telemercadeo_origen_id?: number | null;
}
type OrigenBusqueda = 'placa' | 'telefono'
interface UltimaVisitaDTO {
  fecha: string | null; servicioCodigo: string | null; servicioNombre: string | null;
  sedeNombre: string | null; estado: string | null;
  placa?: string | null;
  clase?: ClaseVehiculoDTO | null;
  marca?: string | null; linea?: string | null; modelo?: number | null;
}

interface VehiculosDynamicField {
  vehiculos?: VehiculoDTO[] | null
  vehiculosCliente?: VehiculoDTO[] | null
}

interface ClienteConVehiculos {
  vehiculos?: VehiculoDTO[] | null
}

interface BusquedaResp {
  vehiculo: VehiculoDTO | null
  cliente: ClienteDTO | null
  dateoReciente: DateoRecienteDTO | null
  reserva: ReservaDTO | null
  captacionSugerida: CaptacionSugeridaDTO | null
  convenio: ConvenioDTO | null
  asesorAsignado: AgenteDTO | null
  origenBusqueda: OrigenBusqueda
  detectadoPorConvenio: boolean
  ultimaVisita: UltimaVisitaDTO | null
  vehiculos?: VehiculoDTO[] | null
  vehiculosCliente?: VehiculoDTO[] | null
  ventanaSegundaVez?: VentanaSegundaVezDTO | null
  ventanasSegundaVez?: VentanaSegundaVezDTO[]
}

interface VentanaSegundaVezDTO {
  estado: 'ABIERTA' | 'USADA' | 'VENCIDA' | 'ANULADA' | 'SUPERADA' | 'NO_APLICA'
  origenId: number
  origenTurnoCodigo: string
  origenFecha: string | null
  servicioId: number
  servicioCodigo?: string
  rechazadoAt: string | null
  hasta: string
  horasRestantes: number
  hijoActivoId: number | null
}

/** ===== Stores y estado base ===== **/
const authStore = authSetStore()
const turnoNumeroGlobalNext = ref<number | null>(null)
const turnoNumeroServicioNext = ref<number | null>(null)
const formRef = ref<VForm | null>(null)
const isSubmitting = ref(false)

const serviciosItems = ref<ServicioItem[]>([])
const serviciosLoading = ref<boolean>(false)
const serviciosMapById = ref<Record<number, ServicioDTO>>({})

const telefonoBusqueda = ref<string>('')
const buscando = ref<boolean>(false)
const busqueda = ref<BusquedaResp | null>(null)
const abortCtrl = ref<AbortController | null>(null)

const lastSearched = ref<{ placa: string, tel: string }>({ placa: '', tel: '' })

// 👇 NUEVA VARIABLE para el modal de observaciones
const mostrarObservacionesDateo = ref(false)
/**
 * Aviso de vigencia RTM/SOAT del servicio que se está creando:
 *  - EN_VENTANA:   dentro de los 16 días previos al vencimiento → se crea normal.
 *  - CONFIRMABLE:  RTM o SOAT antes de la ventana → al crear se pedirá
 *                  confirmación (409 WINDOW_BLOCK_CONFIRMABLE).
 */
const alertaVentanaServicio = ref<{
  tipo: 'EN_VENTANA' | 'CONFIRMABLE'
  servicio: string
  vencimiento: string
  diasRestantes: number
} | null>(null)

/** ===== WINDOW_BLOCK_CONFIRMABLE (RTM/SOAT antes de la ventana) ===== **/
// El backend responde 409 con los datos del turno anterior; el operador
// confirma en el modal y se reenvía el MISMO payload con confirmar_ventana_vigencia.
const showVentanaVigenciaDialog = ref(false)
const ventanaVigenciaInfo = ref<VentanaVigenciaConfirmable | null>(null)
const ventanaVigenciaPayloadPendiente = ref<CreateTurnoPayload | null>(null)
const enviandoVentanaVigencia = ref(false)

/** ===== Segunda vez (backend: segunda_vez_service.ts) ===== **/
// La ventana llega en la búsqueda unificada (ventanasSegundaVez) o en el 409
// SEGUNDA_VEZ_DISPONIBLE de POST /turnos-rtm. El backend revalida siempre.
const ventanaSV409 = ref<VentanaSegundaVezDTO | null>(null)
const segundaVezConfirmada = ref(false)
const svExcepcion = ref<'FORZADA' | 'NO_APLICADA' | null>(null)
const svMotivo = ref('')
const puedeExcepcionSV = computed(() => authStore.hasAnyRole(['SUPER_ADMIN', 'GERENCIA']))
const ventanaSV = computed<VentanaSegundaVezDTO | null>(() => {
  const sid = form.value.servicioId
  if (!sid) return null
  if (ventanaSV409.value?.servicioId === sid) return ventanaSV409.value
  return (busqueda.value?.ventanasSegundaVez ?? []).find((v) => v.servicioId === sid) ?? null
})
const ventanaSVAbierta = computed(() => ventanaSV.value?.estado === 'ABIERTA')
const puedeForzarSV = computed(
  () =>
    puedeExcepcionSV.value &&
    !!ventanaSV.value &&
    ['VENCIDA', 'SUPERADA'].includes(ventanaSV.value.estado)
)
const svHastaTexto = computed(() =>
  ventanaSV.value
    ? DateTime.fromISO(ventanaSV.value.hasta, { zone: 'America/Bogota' }).toFormat('dd/LL/yyyy hh:mm a')
    : ''
)
function toggleExcepcionSV(tipo: 'FORZADA' | 'NO_APLICADA', activo: boolean | null) {
  svExcepcion.value = activo ? tipo : null
  if (activo) segundaVezConfirmada.value = false
  if (!activo) svMotivo.value = ''
}
function resetSegundaVez() {
  ventanaSV409.value = null
  segundaVezConfirmada.value = false
  svExcepcion.value = null
  svMotivo.value = ''
}

const tipoVehiculoItems: ReadonlyArray<TipoVehiculoFrontend> = [
  'Liviano Particular',
  'Liviano Taxi',
  'Liviano Público',
  'Motocicleta',
] as const

interface TurnoForm {
  fecha: string
  horaIngreso: string
  placa: string
  tipoVehiculo: TipoVehiculoFrontend | null
  medioEntero: MedioEntero | null
  observaciones: string
  usuarioId: number
  servicioId: number | null
  asesorNombre: string | null
  _dateoId?: number | null
  _captacionCanal?: CanalAtrib | null
  _captacionAgenteId?: number | null
  /** 🆕 Telemercadeo: asesor y origen elegidos (precargados desde el dateo TELE). */
  _teleAgenteId?: number | null
  _teleOrigenId?: number | null
}

const form = ref<TurnoForm>({
  fecha: '',
  horaIngreso: '',
  placa: '',
  tipoVehiculo: null,
  medioEntero: null,
  observaciones: '',
  usuarioId: 0,
  servicioId: null,
  asesorNombre: null,
  _dateoId: null,
  _captacionCanal: null,
  _captacionAgenteId: null,
  _teleAgenteId: null,
  _teleOrigenId: null,
})

/* ── 🆕 Telemercadeo: opciones del selector (asesores y orígenes activos) ── */
const opcionesTele = ref<OpcionesTelemercadeoTurno>({ asesores: [], origenes: [] })
const cargandoOpcionesTele = ref(false)
async function cargarOpcionesTele() {
  if (cargandoOpcionesTele.value || opcionesTele.value.origenes.length) return
  cargandoOpcionesTele.value = true
  try {
    opcionesTele.value = await TurnosDelDiaService.getOpcionesTelemercadeo()
  } catch {
    opcionesTele.value = { asesores: [], origenes: [] }
  } finally {
    cargandoOpcionesTele.value = false
  }
}


// ===== Formulario trámite =====
interface TramiteForm {
  nombreCliente: string; cedula: string; telefono: string; placa: string
}
const tramiteForm = ref<TramiteForm>({
  nombreCliente: '', cedula: '', telefono: '', placa: '',
})
/** ===== Computed ===== **/
const esTramites = computed<boolean>(() => {
  const id = form.value.servicioId
  if (!id) return false
  return (serviciosMapById.value[id]?.codigo ?? '').toUpperCase() === 'TRAMITES'
})
const hasBusqueda = computed(() => !!busqueda.value)
const busquedaVehiculo = computed(() => busqueda.value?.vehiculo ?? null)
const busquedaCliente  = computed(() => busqueda.value?.cliente ?? null)
const busquedaDateo    = computed(() => busqueda.value?.dateoReciente ?? null)
const busquedaDateoConvenio = computed(() => busqueda.value?.dateoReciente?.convenio ?? null)
const reserva          = computed(() => busqueda.value?.reserva ?? null)

/** Aviso simple: el dateo encontrado fue registrado para un servicio distinto
 *  al que el operador tiene seleccionado en el dropdown. Recordatorio, no
 *  bloquea nada — solo si el dateo trae servicioId (los viejos no lo tienen). */
const dateoServicioDesajustado = computed(() => {
  const servicioIdDateo = busquedaDateo.value?.servicioId
  if (servicioIdDateo == null) return false
  if (!form.value.servicioId) return false
  return servicioIdDateo !== form.value.servicioId
})

const convenioDetectado = computed<ConvenioDTO | null>(() => {
  return busquedaDateoConvenio.value || busqueda.value?.convenio || null
})

function shortAsesorRol(tipo?: string): string {
  const t = (tipo || '').toUpperCase()
  if (t.includes('COMERCIAL')) return 'Comercial'
  if (t.includes('CONVENIO')) return 'Convenio'
  if (t.includes('INTERNO')) return 'Interno'
  if (t.includes('EXTERNO')) return 'Externo'
  if (t.includes('TELE')) return 'Telemercadeo'
  return tipo || ''
}
const asesorAsignadoLabel = computed<string | null>(() => {
  const a = busqueda.value?.asesorAsignado
  return a ? `${a.nombre} (${shortAsesorRol(a.tipo)})` : null
})

const ultimaVisitaChip = computed<string | null>(() => {
  const u = busqueda.value?.ultimaVisita
  if (!u || !u.fecha) return null
  const svc = u.servicioCodigo ? `${u.servicioCodigo}` : 'SERV'
  const sede = u.sedeNombre ? ` • ${u.sedeNombre}` : ''
  const est = u.estado ? ` • ${u.estado}` : ''
  return `Última: ${u.fecha} • ${svc}${sede}${est}`
})

const noResultados = computed(() =>
  !buscando.value && (form.value.placa || telefonoBusqueda.value) && !busqueda.value
)
const mensajeNoResultados = computed(() => {
  const por = telefonoBusqueda.value ? 'placa/teléfono' : 'placa'
  return `No encontramos registros por ${por}. Puedes crear el turno y se atribuye por defecto a FACHADA.`
})

const clienteNombre   = ref<string>('')
const clienteTelefono = ref<string>('')
const clienteEmail    = ref<string>('')

const formattedHoraIngreso = computed<string>(() => {
  const value = form.value.horaIngreso
  if (!value) return ''
  const time = DateTime.fromFormat(value, 'HH:mm', { zone: 'America/Bogota' })
  return time.isValid ? time.toFormat('hh:mm a') : value
})

const servicioCodigoActual = computed<string | null>(() => {
  const id = form.value.servicioId
  if (!id) return null
  return serviciosMapById.value[id]?.codigo ?? null
})

const dateoFechaHora = computed(() => {
  const iso = busquedaDateo.value?.created_at
  if (!iso) return ''
  const dt = DateTime.fromISO(iso).setZone('America/Bogota')
  return dt.isValid ? dt.toFormat('dd LLL yyyy • hh:mm a') : ''
})
const reservaVigente = computed(() => !!reserva.value?.vigente)
const reservaBloqueaHasta = computed(() => {
  const iso = reserva.value?.bloqueaHasta
  if (!iso) return ''
  const dt = DateTime.fromISO(iso).setZone('America/Bogota')
  return dt.isValid ? dt.toFormat('dd LLL yyyy') : ''
})

function formatConvenioChip(c?: ConvenioDTO | null): string {
  return etiquetaConvenioConCodigo(c)
}

/** ===== Snackbar ===== **/
const snackbar = ref<SnackbarState>({ show: false, message: '', color: '', timeout: 4000 })
function showSnackbar(message: string, color: string = 'info', timeout: number = 4000) {
  snackbar.value = { show: true, message, color, timeout }
}

/** ===== Util ===== **/
function normalizePhone(s: string) { return s.replace(/\D/g, '') }
function onPlacaInput(e: Event) {
  const target = e.target as HTMLInputElement | null
  if (target) form.value.placa = target.value.toUpperCase().replace(/\s|-/g, '')
}

function mapClaseToTipo(clase?: { codigo?: string; nombre?: string } | null): TipoVehiculoFrontend | null {
  if (!clase) return null
  const code = String(clase.codigo || '').toUpperCase()
  const name = String(clase.nombre || '').toUpperCase()
  if (code.includes('MOTO') || name.includes('MOTO')) return 'Motocicleta'
  if (code.includes('LIV_TAXI') || name.includes('TAXI')) return 'Liviano Taxi'
  if (code.includes('LIV_PUBLICO') || name.includes('PÚBLIC') || name.includes('PUBLIC')) return 'Liviano Público'
  if (code.includes('LIV_PART') || name.includes('PARTIC')) return 'Liviano Particular'
  if (name.includes('LIVIANO')) return 'Liviano Particular'
  return null
}


const captacionChipText = computed(() => {
  const s = busqueda.value?.captacionSugerida
  if (!s) return ''
  const a = s.agente ? ` — ${s.agente.nombre}` : ''
  return `Sugerencia: ${s.canal}${a}`
})

/**
 * Ventana de vigencia RTM/SOAT para el chip de alerta. Mismo criterio que
 * bloqueoMesesPorServicio() en turnos_rtms_controller.ts::store(): busca el
 * último turno FINALIZADO de esta placa para el MISMO servicio que se está
 * creando (servicioId + estado='finalizado'), no la "última visita" general
 * (que puede ser de otro servicio más reciente y ocultar/confundir la alerta).
 * Solo aplica a RTM/SOAT — los demás servicios no tienen ventana de bloqueo.
 */
const MESES_VIGENCIA_RTM_SOAT = 12

/** "La RTM anterior" / "El SOAT anterior" (mismo texto que el 409 del backend). */
function servicioAnterior(codigo?: string | null): string {
  const c = (codigo ?? '').toUpperCase()
  if (c === 'RTM') return 'La RTM anterior'
  return c ? `El ${c} anterior` : 'El servicio anterior'
}

async function refreshAlertaVentanaServicio() {
  alertaVentanaServicio.value = null

  const cod = (servicioCodigoActual.value ?? '').toUpperCase()
  if (cod !== 'RTM' && cod !== 'SOAT') return

  const placaActual = (form.value.placa || '').trim().toUpperCase()
  if (!placaActual || !form.value.servicioId) return

  try {
    const turnos = await TurnosDelDiaService.fetchTurnos({
      placa: placaActual,
      servicioId: form.value.servicioId,
      estado: 'finalizado',
      // El backend sube cualquier perPage < 10 a 10. Pedimos 20 explícito
      // para que, saltando los RECHAZADOS de abajo, quede margen de sobra.
      perPage: 20,
      page: 1,
    })
    // El filtro de placa del backend es LIKE (substring) — nos aseguramos acá
    // de quedarnos solo con coincidencias exactas antes de tomar la primera
    // (ya vienen ordenadas por fecha desc, turno_numero desc).
    // Un turno certificado RECHAZADO no da vigencia (mismo criterio que
    // whereTurnoDaVigencia en el backend): se salta.
    const lastFinalizado = (turnos ?? []).find(
      (t) =>
        (t.placa || '').trim().toUpperCase() === placaActual &&
        t.resultadoCertificacion !== 'RECHAZADA'
    )
    if (!lastFinalizado?.fecha) return

    const fechaUltima = DateTime.fromISO(lastFinalizado.fecha, { zone: 'America/Bogota' })
    if (!fechaUltima.isValid) return

    const vencimiento = fechaUltima.plus({ months: MESES_VIGENCIA_RTM_SOAT }).startOf('day')
    const ventanaDesde = vencimiento.minus({ days: DIAS_VENTANA_PRE_VENCIMIENTO })
    // Misma referencia que el backend: la fecha del turno (hoy si no hay).
    const fechaForm = form.value.fecha
      ? DateTime.fromISO(form.value.fecha, { zone: 'America/Bogota' })
      : null
    const hoy = (fechaForm?.isValid ? fechaForm : DateTime.now().setZone('America/Bogota')).startOf('day')
    if (hoy >= vencimiento) return

    const base = {
      servicio: cod,
      vencimiento: vencimiento.toISODate()!,
      diasRestantes: Math.round(vencimiento.diff(hoy, 'days').days),
    }
    if (hoy >= ventanaDesde) {
      alertaVentanaServicio.value = { tipo: 'EN_VENTANA', ...base }
    } else {
      alertaVentanaServicio.value = { tipo: 'CONFIRMABLE', ...base }
    }
  } catch (err) {
    console.error('Error calculando ventana de vigencia RTM/SOAT:', err)
  }
}

/** ===== Buscar ===== **/
async function doSearch(force: boolean = false) {
  const placa = (form.value.placa || '').trim().toUpperCase()
  const telRaw = normalizePhone(telefonoBusqueda.value || '')

  const placaOk = !!placa && PLACA_REGEX.test(placa)
  const telOk   = !!telRaw && telRaw.length === TEL_LEN

  if (!force) {
    if (!AUTO_SEARCH_ON_COMPLETE) return
    if (!(placaOk || telOk)) return
    if ((placaOk && placa === lastSearched.value.placa) ||
        (telOk && telRaw === lastSearched.value.tel)) return
  } else {
    if (!placaOk && !telOk) {
      if (placa && !PLACA_REGEX.test(placa) && !telRaw) {
        showSnackbar('Formato de placa inválido (ej: ABC123 o ABC12).', 'warning')
      } else if (telRaw && telRaw.length !== TEL_LEN && !placa) {
        showSnackbar(`El teléfono debe tener ${TEL_LEN} dígitos.`, 'warning')
      } else {
        showSnackbar('Ingresa una placa válida o un teléfono de 10 dígitos.', 'warning')
      }
      return
    }
  }

  const placaToSend = placaOk ? placa : undefined
  const telToSend   = telOk   ? telRaw : undefined
  if (!placaToSend && !telToSend) return

  if (abortCtrl.value) abortCtrl.value.abort()
  abortCtrl.value = new AbortController()

  buscando.value = true
  try {
    const resp = await BusquedasService.unificada(
      { placa: placaToSend, telefono: telToSend },
      { signal: abortCtrl.value.signal }
    ) as BusquedaResp

    lastSearched.value = {
      placa: placaToSend ?? lastSearched.value.placa,
      tel: telToSend ?? lastSearched.value.tel,
    }

    busqueda.value = resp || null

    let vehPreferido: VehiculoDTO | null = null
    const uv = (resp?.ultimaVisita ?? null) as UltimaVisitaDTO | null
    const placaUV = uv?.placa ? String(uv.placa).toUpperCase() : null
    if (placaUV) {
      vehPreferido = {
        placa: placaUV,
        clase: uv?.clase ?? null,
        marca: uv?.marca ?? undefined,
        linea: uv?.linea ?? undefined,
        modelo: typeof uv?.modelo === 'number' ? uv?.modelo : undefined,
      }
    }
    if (!vehPreferido && resp?.vehiculo?.placa) vehPreferido = resp.vehiculo
    if (!vehPreferido) {
      const respConVehiculos = resp as BusquedaResp & VehiculosDynamicField
      const clienteConVehiculos = resp?.cliente as (ClienteDTO & ClienteConVehiculos) | null

      const candidatos: Array<VehiculoDTO[] | undefined | null> = [
        respConVehiculos?.vehiculos,
        respConVehiculos?.vehiculosCliente,
        clienteConVehiculos?.vehiculos,
      ]
      for (const arr of candidatos) {
        if (Array.isArray(arr) && arr.length) {
          vehPreferido = arr.find(v => !!v?.placa) ?? arr[0] ?? null
          if (vehPreferido) break
        }
      }
    }

    if ((!placaOk || !form.value.placa) && vehPreferido?.placa) {
      form.value.placa = String(vehPreferido.placa).toUpperCase()
    }
    const claseFuente = vehPreferido?.clase ?? resp?.vehiculo?.clase ?? null
    const tipoDetectado = mapClaseToTipo(claseFuente)
    if (tipoDetectado) form.value.tipoVehiculo = tipoDetectado

    if (busqueda.value && vehPreferido) {
      busqueda.value = { ...busqueda.value, vehiculo: vehPreferido }
    }

    clienteNombre.value   = resp?.cliente?.nombre   ?? ''
    clienteTelefono.value = resp?.cliente?.telefono ?? (telOk ? telRaw : '')
    clienteEmail.value    = resp?.cliente?.email    ?? ''

    // Ventana de vigencia RTM/SOAT (mismo criterio que el backend, ver
    // refreshAlertaVentanaServicio): usa form.value.placa/servicioId, no
    // resp.ultimaVisita (que no filtra por servicio ni por estado).
    await refreshAlertaVentanaServicio()

    if (resp?.captacionSugerida) {
      const canal = resp.captacionSugerida.canal
      const agente = resp.captacionSugerida.agente
      form.value.medioEntero = canalToMedio(canal)
      form.value._captacionCanal = canal
      form.value._captacionAgenteId = agente?.id ?? null
      form.value.asesorNombre = canal === 'ASESOR' ? (agente?.nombre ?? '') : null
      // 🆕 Dateo de Telemercadeo: precarga asesor y origen (editables).
      form.value._teleAgenteId = canal === 'TELE' ? (agente?.id ?? null) : null
      form.value._teleOrigenId =
        canal === 'TELE'
          ? (resp.captacionSugerida.telemercadeo_origen_id ??
            resp.dateoReciente?.telemercadeo_origen_id ??
            null)
          : null
    } else {
      form.value.medioEntero = 'fachada'
      form.value._captacionCanal = null
      form.value._captacionAgenteId = null
      form.value.asesorNombre = null
      form.value._teleAgenteId = null
      form.value._teleOrigenId = null
    }

    form.value._dateoId = resp?.dateoReciente?.id ?? null
  } catch (err) {
    if ((err as { name?: string })?.name === 'AbortError') return
    console.error('Error en búsqueda:', err)
    showSnackbar('Error realizando la búsqueda', 'error')
  } finally {
    buscando.value = false
  }
}

function resetBusqueda() {
  telefonoBusqueda.value = ''
  busqueda.value = null
  form.value.medioEntero = null
  form.value.asesorNombre = null
  lastSearched.value = { placa: '', tel: '' }
}

/** ===== Servicios catálogo ===== **/
async function loadServicios() {
  serviciosLoading.value = true
  try {
    const data: ServicioDTO[] = await TurnosDelDiaService.getServicios()
    serviciosItems.value = data.map((s) => ({ title: `${s.codigo} — ${s.nombre}`, value: s.id }))
    serviciosMapById.value = Object.fromEntries(data.map((s) => [s.id, s]))
    if (!form.value.servicioId && data.length >= 1) {
      const rtm = data.find((s) => s.codigo?.toUpperCase() === 'RTM')
      form.value.servicioId = rtm?.id ?? data[0].id
    }
  } catch (err) {
    console.error('Error al cargar servicios:', err)
    showSnackbar('No se pudieron cargar los servicios', 'error')
    serviciosItems.value = []
  } finally {
    serviciosLoading.value = false
  }
}

/** ===== Consecutivos ===== **/
async function fetchNextTurnNumbers() {
  try {
    if (!form.value.usuarioId) return
    if (esTramites.value) {
      const resp = await TramitesService.siguienteNumero(form.value.usuarioId)
      turnoNumeroGlobalNext.value   = resp?.siguiente ?? null
      turnoNumeroServicioNext.value = null
    } else {
      const resp = await TurnosDelDiaService.fetchNextTurnNumber(form.value.usuarioId, form.value.servicioId ?? undefined)
      turnoNumeroGlobalNext.value   = typeof resp?.siguiente === 'number' ? resp.siguiente : null
      turnoNumeroServicioNext.value = typeof resp?.siguientePorServicio === 'number' ? resp.siguientePorServicio : null
    }
  } catch (err) {
    console.error('Error al cargar consecutivos:', err)
    showSnackbar('Error al cargar consecutivos', 'error')
    turnoNumeroGlobalNext.value = turnoNumeroGlobalNext.value ?? 1
    turnoNumeroServicioNext.value = turnoNumeroServicioNext.value ?? 1
  }
}

async function resetFormFields() {
  const now = DateTime.now().setZone('America/Bogota')
  const keepServicioId = form.value.servicioId ?? null

  form.value = {
    fecha: now.toISODate() || '',
    horaIngreso: now.toFormat('HH:mm'),
    placa: '',
    tipoVehiculo: null,
    medioEntero: null,
    observaciones: '',
    usuarioId: form.value.usuarioId,
    servicioId: keepServicioId,
    asesorNombre: null,
    _dateoId: null,
    _captacionCanal: null,
    _captacionAgenteId: null,
    _teleAgenteId: null,
    _teleOrigenId: null,
  }
  telefonoBusqueda.value = ''
  busqueda.value = null
  lastSearched.value = { placa: '', tel: '' }
  tramiteForm.value = { nombreCliente: '', cedula: '', telefono: '', placa: '' }
  resetSegundaVez()
  await fetchNextTurnNumbers()
  formRef.value?.resetValidation()
}

/** ===== Lifecycle ===== **/
onMounted(async () => {
  const userUnknown: unknown = authStore.user
  const userId = ((): number | null => {
    if (typeof userUnknown === 'object' && userUnknown !== null) {
      const maybe = userUnknown as Record<string, unknown>
      return typeof maybe.id === 'number' ? maybe.id : null
    }
    return null
  })()
  if (userId !== null) form.value.usuarioId = userId

  await loadServicios()
  await resetFormFields()
})

watch(() => form.value.placa, () => {
  // Otra placa: la confirmación/excepción de segunda vez no se arrastra.
  resetSegundaVez()
  if (!AUTO_SEARCH_ON_COMPLETE || esTramites.value) return
  const p = (form.value.placa || '').trim().toUpperCase()
  if (PLACA_COMPLETA_AUTO_REGEX.test(p)) doSearch(false)
})
watch(() => telefonoBusqueda.value, () => {
  if (!AUTO_SEARCH_ON_COMPLETE || esTramites.value) return
  const t = normalizePhone(telefonoBusqueda.value || '')
  if (t.length === TEL_LEN) doSearch(false)
})
watch(() => form.value.medioEntero, () => {
  if (form.value.medioEntero !== 'asesor') {
    form.value.asesorNombre = null
  }
  if (form.value.medioEntero === 'call_center') void cargarOpcionesTele()
})
watch(() => form.value.servicioId, async () => {
  segundaVezConfirmada.value = false
  svExcepcion.value = null
  svMotivo.value = ''
  tramiteForm.value = { nombreCliente: '', cedula: '', telefono: '', placa: '' }
  await fetchNextTurnNumbers()
  await refreshAlertaVentanaServicio()
})

/** ===== Confirmación y submit ===== **/
const showConfirmDialog = ref(false)
const confirmDialogTitle = ref('')
const confirmDialogMessage = ref('')
const confirmDialogConfirmText = ref('')
const confirmDialogConfirmColor = ref('')
type ActionType = 'create_turno' | 'create_tramite'
const currentAction = ref<ActionType | ''>('')

async function openConfirmDialog() {
  if (!formRef.value) {
    showSnackbar('Error interno: formulario no inicializado.', 'error')
    return
  }
  if (!form.value.servicioId) {
    showSnackbar('Selecciona un servicio.', 'warning')
    return
  }
  const { valid } = await formRef.value.validate()
  if (!valid) {
    showSnackbar('Completa los campos requeridos.', 'warning')
    return
  }
  if (esTramites.value) {
    if (!tramiteForm.value.nombreCliente) { showSnackbar('El nombre es requerido.', 'warning'); return }
    if (!tramiteForm.value.cedula)        { showSnackbar('La cédula es requerida.', 'warning'); return }
    if (!tramiteForm.value.telefono)      { showSnackbar('El teléfono es requerido.', 'warning'); return }
    confirmDialogTitle.value        = 'Confirmar Creación de Trámite'
    confirmDialogMessage.value      = `¿Crear trámite para ${tramiteForm.value.nombreCliente}?`
    confirmDialogConfirmText.value  = 'Crear Trámite'
    confirmDialogConfirmColor.value = 'deep-purple'
    currentAction.value = 'create_tramite'
  } else {
    if (form.value.medioEntero === 'asesor' && !form.value.asesorNombre) {
      showSnackbar('Indica el nombre del asesor.', 'warning'); return
    }
    if (
      faltaDatosTelemercadeo(form.value.medioEntero, {
        agenteId: form.value._teleAgenteId,
        origenId: form.value._teleOrigenId,
      })
    ) {
      showSnackbar('Con Telemercadeo, elige el asesor de Telemercadeo y el origen.', 'warning'); return
    }
    confirmDialogTitle.value        = 'Confirmar Creación de Turno'
    confirmDialogMessage.value      = '¿Estás seguro de que quieres crear este turno?'
    confirmDialogConfirmText.value  = 'Crear Turno'
    confirmDialogConfirmColor.value = 'primary'
    currentAction.value = 'create_turno'
  }
  showConfirmDialog.value = true
}

async function handleConfirmAction() {
  showConfirmDialog.value = false
  isSubmitting.value = true
  try {
   if (currentAction.value === 'create_tramite') await submitTramite()
    else if (currentAction.value === 'create_turno') await submitForm()
  } finally {
    currentAction.value = ''
    isSubmitting.value = false
  }
}

function handleCancelAction() {
  showConfirmDialog.value = false
  currentAction.value = ''
  showSnackbar('Creación de turno cancelada.', 'info')
}


async function submitTramite() {
  try {
    const resp = await TramitesService.create({
      usuarioId:     form.value.usuarioId,
      servicioId:    form.value.servicioId!,
      nombreCliente: tramiteForm.value.nombreCliente,
      cedula:        tramiteForm.value.cedula,
      telefono:      tramiteForm.value.telefono || undefined,
      placa:         tramiteForm.value.placa    || null,
      observaciones: form.value.observaciones   || undefined,
      fecha:         form.value.fecha,
      horaIngreso:   form.value.horaIngreso,
    })
    if (resp.advertencia) {
      showSnackbar(`⚠️ ${resp.advertencia}`, 'warning', 7000)
    } else {
      showSnackbar('✅ Trámite creado exitosamente', 'success')
    }
    await resetFormFields()
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error desconocido al crear el trámite.'
    console.error('Error al crear trámite:', err)
    showSnackbar(`❌ ${message}`, 'error')
  }
}
async function submitForm() {
  try {
    if (!form.value.servicioId) {
      showSnackbar('Selecciona un servicio.', 'warning')
      return
    }

    // Segunda vez: confirmación del operador o excepción con motivo.
    if (svExcepcion.value && svMotivo.value.trim().length < 5) {
      showSnackbar('Indica el motivo de la excepción (mínimo 5 caracteres).', 'warning')
      return
    }
    if (ventanaSVAbierta.value && !segundaVezConfirmada.value && svExcepcion.value !== 'NO_APLICADA') {
      showSnackbar('Esta placa tiene una segunda vez gratuita: confírmala en el aviso.', 'warning')
      return
    }
    const origenSV = ventanaSV.value?.origenId ?? null
    const segundaVezPayload =
      svExcepcion.value === 'NO_APLICADA' && ventanaSVAbierta.value
        ? { segundaVezExcepcion: 'NO_APLICADA' as const, segundaVezMotivo: svMotivo.value.trim() }
        : svExcepcion.value === 'FORZADA' && puedeForzarSV.value
          ? {
              segundaVezOrigenId: origenSV,
              segundaVezExcepcion: 'FORZADA' as const,
              segundaVezMotivo: svMotivo.value.trim(),
            }
          : ventanaSVAbierta.value && segundaVezConfirmada.value
            ? { segundaVezOrigenId: origenSV }
            : {}

    // Se guarda lo que quedó elegido en el desplegable, aunque la búsqueda
    // haya sugerido otro canal (ver resolverCaptacion).
    const { canal, agenteCaptacionId, telemercadeoOrigenId } = resolverCaptacionTurno(
      form.value.medioEntero,
      { canal: form.value._captacionCanal, agenteId: form.value._captacionAgenteId },
      { agenteId: form.value._teleAgenteId, origenId: form.value._teleOrigenId },
    )

    // Payload base con campos requeridos
    const payload = {
      placa: form.value.placa,
      tipoVehiculo: form.value.tipoVehiculo as TipoVehiculoFrontend,
      observaciones: form.value.observaciones,
      fecha: form.value.fecha,
      horaIngreso: form.value.horaIngreso,
      usuarioId: form.value.usuarioId,
      servicioId: form.value.servicioId,
      canal,
      // Campos opcionales
      ...(form.value._dateoId && { dateoId: form.value._dateoId }),
      ...(agenteCaptacionId && { agenteCaptacionId }),
      ...(telemercadeoOrigenId && { telemercadeoOrigenId }),
      ...(!busquedaCliente.value?.telefono && clienteTelefono.value && {
        clienteTelefono: clienteTelefono.value.replace(/\D/g, '')
      }),
      ...(!busquedaCliente.value?.nombre && clienteNombre.value && {
        clienteNombre: clienteNombre.value
      }),
      ...(!busquedaCliente.value?.email && clienteEmail.value && {
        clienteEmail: clienteEmail.value
      }),
      ...(convenioDetectado.value?.id && { convenioId: convenioDetectado.value.id }),
      ...segundaVezPayload,
    }

    await enviarTurno(payload)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error desconocido al crear el turno.'
    console.error('Error al crear turno:', err)
    showSnackbar(`❌ ${message}`, 'error')
  }
}

/**
 * POST del turno con el manejo de respuestas. Lo usan submitForm() y el
 * reenvío confirmado de WINDOW_BLOCK_CONFIRMABLE (mismo payload + flag).
 */
async function enviarTurno(payload: CreateTurnoPayload) {
  try {
    await TurnosDelDiaService.createTurno(payload)
    showSnackbar(
      'segundaVezOrigenId' in payload
        ? '✅ Turno de segunda vez creado (sin facturación)'
        : '✅ Turno creado exitosamente',
      'success'
    )
    await resetFormFields()
  } catch (err) {
    // 409 de segunda vez: se muestra/actualiza el aviso con la ventana que
    // devolvió el backend y el operador confirma y vuelve a crear.
    const data = err instanceof HttpError ? (err.data as Record<string, unknown> | undefined) : undefined
    const code = data?.code
    // RTM/SOAT antes de la ventana previa al vencimiento: advertencia confirmable.
    if (code === 'WINDOW_BLOCK_CONFIRMABLE' && !payload.confirmar_ventana_vigencia) {
      ventanaVigenciaInfo.value = data as unknown as VentanaVigenciaConfirmable
      ventanaVigenciaPayloadPendiente.value = { ...payload }
      showVentanaVigenciaDialog.value = true
      return
    }
    if (code === 'SEGUNDA_VEZ_DISPONIBLE' || code === 'SEGUNDA_VEZ_NO_DISPONIBLE') {
      ventanaSV409.value = (data?.ventana as VentanaSegundaVezDTO | null) ?? null
      segundaVezConfirmada.value = false
      showSnackbar(
        code === 'SEGUNDA_VEZ_DISPONIBLE'
          ? 'Esta placa tiene una segunda vez gratuita: confírmala en el aviso y vuelve a crear el turno.'
          : `${(err as Error).message} Vuelve a crear el turno como turno normal.`,
        'warning',
        7000
      )
      return
    }
    const message = err instanceof Error ? err.message : 'Error desconocido al crear el turno.'
    console.error('Error al crear turno:', err)
    showSnackbar(`❌ ${message}`, 'error')
  }
}

/** El operador confirmó: se reenvía el mismo payload con confirmar_ventana_vigencia. */
async function confirmarVentanaVigencia() {
  // Lock anti doble click: un solo reenvío en vuelo.
  if (enviandoVentanaVigencia.value || !ventanaVigenciaPayloadPendiente.value) return
  enviandoVentanaVigencia.value = true
  isSubmitting.value = true
  const payload = { ...ventanaVigenciaPayloadPendiente.value, confirmar_ventana_vigencia: true }
  try {
    await enviarTurno(payload)
  } finally {
    showVentanaVigenciaDialog.value = false
    ventanaVigenciaPayloadPendiente.value = null
    ventanaVigenciaInfo.value = null
    enviandoVentanaVigencia.value = false
    isSubmitting.value = false
  }
}

function cancelarVentanaVigencia() {
  if (enviandoVentanaVigencia.value) return
  showVentanaVigenciaDialog.value = false
  ventanaVigenciaPayloadPendiente.value = null
  ventanaVigenciaInfo.value = null
  showSnackbar('Creación de turno cancelada.', 'info')
}
</script>
