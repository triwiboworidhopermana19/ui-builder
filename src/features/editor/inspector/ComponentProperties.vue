<script setup lang="ts">
import { computed } from 'vue'
import { propertySections, type BlockProps } from '@ui-builder/project-preset/componentDefinitions'
import { isExtensionComponentKey } from '@ui-builder/core'
import type { EditorField } from '../builder-extensions'
import { componentRegistry } from '../component-registry'
import { findLayoutNode, type LayoutNode } from '@ui-builder/core/layout'
import { buttonActions } from '@ui-builder/project-preset/pageActions'
import BuilderBlockField from './BuilderBlockField.vue'
import CodeWorkspaceFilesEditor from './CodeWorkspaceFilesEditor.vue'
import DashboardDataEditor from '../records/DashboardDataEditor.vue'
import SectionTargetField from './SectionTargetField.vue'
import TableDataEditor from '../records/TableDataEditor.vue'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'

const props = defineProps<{
  node: LayoutNode
  nodes: LayoutNode[]
  catalogFields?: Partial<BlockProps>
}>()

const emit = defineEmits<{
  updateField: [key: EditorField['key'], value: string | boolean]
  updateFields: [changes: Record<string, string | boolean>]
  endTextEdit: []
  updateDashboardData: [id: string, source: string]
  showActions: []
}>()

type RecordsField = { key: 'dataRows' | 'text'; kind: 'chart' | 'table' | 'list' | 'dashboard' }

const recordsFields: Partial<Record<LayoutNode['type'], RecordsField>> = {
  chart: { key: 'dataRows', kind: 'chart' },
  rankedList: { key: 'dataRows', kind: 'chart' },
  dataTable: { key: 'dataRows', kind: 'table' },
  dashboard: { key: 'dataRows', kind: 'dashboard' },
  dashboardSidebar: { key: 'dataRows', kind: 'list' },
  list: { key: 'text', kind: 'list' },
}

const recordsField = computed(() => recordsFields[props.node.type])

const linkedDashboard = computed(() => {
  const { node, nodes } = props

  const linkedChart =
    node.type === 'chart' && node.props.dashboardChart && node.props.dashboardChart !== 'manual'

  const linkedTable = node.type === 'dataTable' && node.props.dashboardTable === 'channels'

  if (!linkedChart && !linkedTable) {
    return
  }

  let location = findLayoutNode(nodes, node.id)

  while (location?.parentId) {
    location = findLayoutNode(nodes, location.parentId)
    const parent = location?.node

    if (parent?.type === 'container' && parent.props.layout === 'dashboard') {
      return parent
    }
  }

  return undefined
})

function isVisibleField({ key, section }: EditorField) {
  const { node, catalogFields } = props

  if (catalogFields && key in catalogFields) {
    return false
  }
  if (node.type === 'dataTable' && (section === 'Appearance' || key === 'tableWideSummaryField')) {
    return false
  }
  if (node.props.bareData && key === 'description') {
    return false
  }
  if (key === 'tableStatusFilters' || key === 'tableRowDetails') {
    return node.props.bareData === true && node.props.dashboardTable === 'manual'
  }
  if (key === 'tableDetailColumns') {
    return (
      node.props.bareData === true &&
      node.props.dashboardTable === 'manual' &&
      node.props.tableRowDetails === true
    )
  }
  if (node.type === 'button' && key === 'imageSource') {
    return node.props.buttonStyle === 'tile'
  }

  const opensBag = node.props.action?.kind === 'openBag'

  if (key === 'bagCounter') {
    return opensBag
  }
  if (key === 'bagBadgeColor' || key === 'bagBadgePosition') {
    return opensBag && node.props.bagCounter === 'badge'
  }

  return true
}

const fieldGroups = computed(() => {
  const { node } = props
  const definition = componentRegistry[node.type]

  const visibleFields = isExtensionComponentKey(node.type)
    ? definition.fields.filter(({ key }) => node.type !== 'code/workspace' || key !== 'initialPath')
    : definition.fields.filter(isVisibleField)

  const fields = visibleFields.map((field) => {
    if (field.key !== 'text') {
      return field
    }
    if (node.props.bareData) {
      return { ...field, label: 'Accessible name' }
    }
    if (node.type === 'container') {
      return { ...field, label: 'Title' }
    }

    return field
  })

  return propertySections
    .map((section) => ({ section, fields: fields.filter((field) => field.section === section) }))
    .filter(({ fields }) => fields.length)
})

const pressActionLabel = computed(
  () => buttonActions.find(({ value }) => value === props.node.props.action?.kind)?.label ?? 'None',
)

function editableValue(value: unknown) {
  return typeof value === 'string' || typeof value === 'boolean' ? value : undefined
}

function commitField(key: EditorField['key'], value: string) {
  emit('updateField', key, value)
  emit('endTextEdit')
}

function sectionTitle(section: (typeof propertySections)[number]) {
  if (section === 'Content') {
    return 'Container title'
  }

  return section === 'Appearance' ? 'Component options' : section
}
</script>

<template>
  <component
    :is="section === 'Content' && node.type !== 'container' ? 'section' : 'details'"
    v-for="{ section, fields } in fieldGroups"
    :key="section"
    class="style-section"
    :aria-label="section === 'Content' && node.type !== 'container' ? 'Content fields' : undefined"
  >
    <summary v-if="section !== 'Content' || node.type === 'container'">
      {{ sectionTitle(section) }}
      <WorkspaceIcon name="chevron" />
    </summary>
    <div class="style-section-content">
      <template v-for="field in fields" :key="field.key">
        <CodeWorkspaceFilesEditor
          v-if="node.type === 'code/workspace' && field.key === 'text'"
          :source="node.props.text"
          :initial-path="
            typeof node.props.initialPath === 'string' ? node.props.initialPath : undefined
          "
          @save="emit('updateFields', $event)"
        />
        <template v-else-if="recordsField && field.key === recordsField.key">
          <template v-if="linkedDashboard">
            <p class="m-0 text-xs text-muted">
              This {{ recordsField.kind }} uses shared dashboard data. Edits apply to every layer
              linked to this dashboard.
            </p>
            <DashboardDataEditor
              :source="linkedDashboard.props.dashboardRows ?? ''"
              @save="emit('updateDashboardData', linkedDashboard.id, $event)"
            />
          </template>
          <DashboardDataEditor
            v-else-if="recordsField.kind === 'dashboard'"
            :source="String(node.props[field.key] ?? field.defaultValue)"
            @save="commitField(field.key, $event)"
          />
          <TableDataEditor
            v-else
            :kind="recordsField.kind"
            :source="String(node.props[field.key] ?? field.defaultValue)"
            @save="commitField(field.key, $event)"
          />
        </template>
        <SectionTargetField
          v-else-if="field.key === 'sectionTarget'"
          :nodes="nodes"
          :value="node.props.sectionTarget"
          @change="commitField('sectionTarget', $event)"
        />
        <BuilderBlockField
          v-else
          :field="field"
          :value="editableValue(node.props[field.key])"
          @change="emit('updateField', field.key, $event)"
          @blur="emit('endTextEdit')"
        />
      </template>
      <button
        v-if="section === 'Content' && node.type === 'button'"
        type="button"
        class="toolbar-button flex min-w-0 items-center justify-between gap-2 text-left"
        @click="emit('showActions')"
      >
        <span class="min-w-0 wrap-anywhere">On press · {{ pressActionLabel }}</span>
        <WorkspaceIcon name="chevron" />
      </button>
    </div>
  </component>
</template>
