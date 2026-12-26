<script setup lang="ts">
import type { ContainerProps, ContainerStyle } from '@ui-builder/project-preset/containerStyle'

import {
  dashboardColors,
  dashboardThemes,
  isGlassDashboardTheme,
  dashboardGlassControls,
  dashboardGlassKeys,
  type DashboardTheme,
} from '@ui-builder/dashboard/dashboardTheme'

import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'
import {
  dashboardPeriods,
  dashboardViews,
  type DashboardPeriod,
  type DashboardView,
} from '@ui-builder/dashboard/dashboardOptions'
import DashboardDataEditor from '../records/DashboardDataEditor.vue'
import ContainerLayoutSettings from './ContainerLayoutSettings.vue'
import ContainerSpacingFields from './ContainerSpacingFields.vue'

const props = defineProps<{ settings: ContainerProps }>()

const emit = defineEmits<{
  change: [settings: Partial<ContainerStyle>]
}>()

const fieldClass =
  'w-full min-w-0 rounded-[0.4rem] border border-field-edge bg-white px-2 py-1.5 font-normal text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

function changeGlassValue(event: Event, key: (typeof dashboardGlassKeys)[number]) {
  const input = event.currentTarget as HTMLInputElement
  const value = input.valueAsNumber
  if (!input.validity.valid || !Number.isInteger(value)) {
    input.value = String(props.settings[key] ?? dashboardGlassControls[key].defaultValue)

    return
  }

  emit('change', { [key]: value })
}

function changeAnchor(event: Event) {
  const input = event.currentTarget as HTMLInputElement

  if (input.validity.valid) {
    emit('change', { sectionAnchor: input.value })
  } else {
    input.value = props.settings.sectionAnchor
  }
}

function changeLandmark(event: Event) {
  const { value } = event.currentTarget as HTMLSelectElement

  if (value === 'div' || value === 'section' || value === 'footer' || value === 'header') {
    emit('change', { landmark: value })
  }
}
</script>

<template>
  <details class="style-section container-design-options" :open="settings.layout === 'dashboard'">
    <summary>Container settings <WorkspaceIcon name="chevron" /></summary>
    <div class="style-section-content">
      <label class="flex items-center gap-2 font-semibold">
        <input
          type="checkbox"
          data-guide-control="skeleton-loader"
          :checked="settings.skeleton ?? false"
          @change="emit('change', { skeleton: ($event.currentTarget as HTMLInputElement).checked })"
        />
        Skeleton loader
      </label>
      <label
        v-if="settings.landmark === 'section' && settings.layout !== 'dashboard'"
        class="grid gap-1 font-semibold"
      >
        Dashboard view
        <select
          :class="fieldClass"
          :value="settings.dashboardReportView ?? ''"
          @change="
            emit('change', {
              dashboardReportView: (($event.currentTarget as HTMLSelectElement).value ||
                undefined) as DashboardView | undefined,
            })
          "
        >
          <option value="">All views</option>
          <option v-for="view in dashboardViews" :key="view">{{ view }}</option>
        </select>
      </label>
      <template v-if="settings.layout === 'dashboard'">
        <label class="grid gap-1 font-semibold">
          Default date range
          <select
            :class="fieldClass"
            :value="settings.dashboardInitialPeriod ?? 'all'"
            @change="
              emit('change', {
                dashboardInitialPeriod: ($event.currentTarget as HTMLSelectElement)
                  .value as DashboardPeriod,
              })
            "
          >
            <option v-for="{ value, label } in dashboardPeriods" :key="value" :value="value">
              {{ label }}
            </option>
          </select>
        </label>
        <label class="grid gap-1 font-semibold">
          Navigation position
          <select
            :class="fieldClass"
            :value="settings.dashboardNavigation ?? 'side'"
            @change="
              emit('change', {
                dashboardNavigation:
                  ($event.currentTarget as HTMLSelectElement).value === 'top' ? 'top' : 'side',
              })
            "
          >
            <option value="side">Sidebar</option>
            <option value="top">Top bar</option>
          </select>
        </label>
        <label class="grid gap-1 font-semibold">
          Dashboard theme
          <select
            :class="fieldClass"
            :value="settings.dashboardTheme"
            @change="
              emit('change', {
                dashboardTheme: ($event.currentTarget as HTMLSelectElement).value as DashboardTheme,
              })
            "
          >
            <option v-for="(preset, key) in dashboardThemes" :key="key" :value="key">
              {{ preset.label }}
            </option>
          </select>
        </label>
        <details
          v-if="isGlassDashboardTheme(settings.dashboardTheme)"
          class="style-section style-subsection"
        >
          <summary>Glass effects <WorkspaceIcon name="chevron" /></summary>
          <div class="style-subsection-content grid gap-3">
            <div v-for="key in dashboardGlassKeys" :key="key" class="grid gap-1">
              <div class="flex items-center justify-between gap-2">
                <span class="container-label">{{ dashboardGlassControls[key].label }}</span>
                <div class="flex items-center gap-1 text-muted">
                  <input
                    type="number"
                    min="0"
                    :max="dashboardGlassControls[key].max"
                    step="1"
                    required
                    inputmode="numeric"
                    :aria-label="`${dashboardGlassControls[key].label} value`"
                    class="dashboard-glass-number"
                    :value="settings[key] ?? dashboardGlassControls[key].defaultValue"
                    @change="changeGlassValue($event, key)"
                    @keydown.enter.prevent="($event.currentTarget as HTMLInputElement).blur()"
                  />
                  <span class="text-xs" aria-hidden="true">{{
                    dashboardGlassControls[key].unit
                  }}</span>
                </div>
              </div>
              <input
                type="range"
                min="0"
                :max="dashboardGlassControls[key].max"
                step="1"
                :aria-label="dashboardGlassControls[key].label"
                class="w-full accent-accent"
                :value="settings[key] ?? dashboardGlassControls[key].defaultValue"
                @change="changeGlassValue($event, key)"
              />
            </div>
          </div>
        </details>

        <details class="style-section style-subsection">
          <summary>Colors <WorkspaceIcon name="chevron" /></summary>
          <div class="style-subsection-content grid gap-3">
            <div
              v-for="[key, label, token] in dashboardColors"
              :key="key"
              class="flex items-center gap-2"
            >
              <label class="flex flex-1 items-center justify-between gap-2 font-semibold">
                {{ label }}
                <input
                  type="color"
                  :value="
                    settings[key] ?? dashboardThemes[settings.dashboardTheme ?? 'dark'][token]
                  "
                  @change="
                    emit('change', { [key]: ($event.currentTarget as HTMLInputElement).value })
                  "
                />
              </label>
              <button
                v-if="settings[key]"
                type="button"
                class="toolbar-button"
                :aria-label="`Reset ${label.toLowerCase()} color`"
                @click="emit('change', { [key]: null })"
              >
                Reset
              </button>
            </div>
          </div>
        </details>

        <details class="style-section style-subsection">
          <summary>Analytics data <WorkspaceIcon name="chevron" /></summary>
          <div class="style-subsection-content">
            <DashboardDataEditor
              :source="settings.dashboardRows ?? ''"
              @save="emit('change', { dashboardRows: $event })"
            />
          </div>
        </details>
      </template>

      <ContainerLayoutSettings :settings="settings" @change="emit('change', $event)" />

      <ContainerSpacingFields :settings="settings" @change="emit('change', $event)" />

      <div v-if="settings.layout !== 'dashboard'" class="grid gap-1">
        <span class="container-label">Background color</span>
        <div class="flex flex-wrap items-center gap-2">
          <template v-if="settings.background === null">
            <span class="text-muted">Transparent</span>
            <button
              class="toolbar-button"
              type="button"
              @click="emit('change', { background: '#ffffff' })"
            >
              Set color
            </button>
          </template>
          <template v-else>
            <input
              class="h-8 w-12 cursor-pointer rounded-[0.4rem] border border-field-edge bg-white p-0.5"
              type="color"
              aria-label="Background color"
              :value="settings.background"
              @change="
                emit('change', { background: ($event.currentTarget as HTMLInputElement).value })
              "
            />
            <button
              class="toolbar-button"
              type="button"
              aria-label="Clear background color"
              @click="emit('change', { background: null })"
            >
              Clear
            </button>
          </template>
        </div>
      </div>

      <details class="style-section style-subsection">
        <summary>Page structure <WorkspaceIcon name="chevron" /></summary>
        <div class="style-subsection-content grid gap-2">
          <label class="grid gap-1 font-semibold">
            Section anchor ID
            <input
              :class="fieldClass"
              data-guide-control="section-anchor"
              :value="settings.sectionAnchor"
              pattern="[a-z0-9\-]*"
              maxlength="60"
              placeholder="e.g. shop"
              aria-describedby="section-anchor-help"
              @change="changeAnchor"
            />
          </label>

          <p id="section-anchor-help" class="m-0 text-xs font-normal text-muted">
            Use lowercase letters, numbers, or hyphens. This ID appears in the Section link target
            picker.
          </p>

          <label class="grid gap-1 font-semibold">
            Page landmark
            <select :class="fieldClass" :value="settings.landmark" @change="changeLandmark">
              <option value="div">None</option>
              <option value="section">Section</option>
              <option value="footer">Footer</option>
              <option value="header">Header</option>
              <option value="nav">Navigation</option>
            </select>
          </label>
        </div>
      </details>
    </div>
  </details>
</template>
