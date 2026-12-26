import { computed, ref } from 'vue'
import type { EditorField } from './builder-extensions'
import { copyNode, findLayoutNode, type LayoutNode } from '@ui-builder/core/layout'
import {
  createProject,
  sharedSectionFor,
  snapshotProject,
  type BuilderPage,
  type BuilderProject,
} from '@ui-builder/project-preset'

type EditorSnapshot = { selectedId?: string } & (
  | { scope: 'project'; project: BuilderProject; pageId: string }
  | { scope: 'component'; root: LayoutNode }
)

type EditorHistory = Record<'undo' | 'redo', EditorSnapshot[]>

type MainComponentEdit = {
  componentId: string
  previousSelection?: string
  instanceId?: string
  page: BuilderPage
  history: EditorHistory
}

export function useEditorSession(initialProject = createProject(), initialPageId?: string) {
  const project = ref(initialProject)
  const pageId = ref(
    initialProject.pages.find(({ id }) => id === initialPageId)?.id ?? project.value.homePageId,
  )
  const mainEdit = ref<MainComponentEdit>()

  const layout = computed(
    () =>
      mainEdit.value?.page ??
      project.value.pages.find((page) => page.id === pageId.value) ??
      project.value.pages.find((page) => page.id === project.value.homePageId)!,
  )

  const selectedId = ref<string>()

  const selectedNode = computed(() =>
    selectedId.value === undefined
      ? undefined
      : findLayoutNode(layout.value.nodes, selectedId.value)?.node,
  )

  const selectedSharedSection = computed(() =>
    sharedSectionFor(project.value, layout.value, selectedId.value),
  )

  const canvasMessage = ref('')
  const projectHistory = ref<EditorHistory>({ undo: [], redo: [] })
  const history = computed(() => mainEdit.value?.history ?? projectHistory.value)
  let textEdit: { id: string; key: EditorField['key'] } | undefined

  function snapshot(): EditorSnapshot {
    if (mainEdit.value) {
      return {
        scope: 'component',
        root: copyNode(layout.value.nodes[0], (id) => id),
        selectedId: selectedId.value,
      }
    }

    return {
      scope: 'project',
      project: snapshotProject(project.value),
      pageId: layout.value.id,
      selectedId: selectedId.value,
    }
  }

  function recordChange(before = snapshot()) {
    history.value.undo.push(before)
    history.value.redo = []
    endTextEdit()
  }

  function applyHistory(direction: 'undo' | 'redo') {
    const saved = history.value[direction].pop()

    if (!saved) {
      return
    }

    history.value[direction === 'undo' ? 'redo' : 'undo'].push(snapshot())

    if (saved.scope === 'component' && mainEdit.value) {
      mainEdit.value.page.nodes = [saved.root]
    }
    if (saved.scope === 'project') {
      project.value = saved.project
      pageId.value = saved.pageId
    }

    selectedId.value = saved.selectedId
    endTextEdit()
    canvasMessage.value = direction === 'undo' ? 'Change undone.' : 'Change redone.'
  }

  function recordFieldChange(id: string, key: EditorField['key'], editsText: boolean) {
    if (editsText && textEdit?.id === id && textEdit.key === key) {
      return
    }

    recordChange()

    if (editsText) {
      textEdit = { id, key }
    }
  }

  function endTextEdit() {
    textEdit = undefined
  }

  function selectPage(id: string) {
    if (mainEdit.value) {
      return
    }
    if (layout.value.id === id || !project.value.pages.some((page) => page.id === id)) {
      return
    }

    endTextEdit()
    pageId.value = id
    selectedId.value = undefined
    canvasMessage.value = ''
  }

  function replaceLayout(document: BuilderProject) {
    if (mainEdit.value) {
      return
    }

    recordChange()
    project.value = document
    pageId.value = document.homePageId
    selectedId.value = undefined
    canvasMessage.value = 'Canvas imported.'
  }

  return {
    project,
    layout,
    mainEdit,
    selectedId,
    selectedNode,
    selectedSharedSection,
    canvasMessage,
    selectPage,
    replaceLayout,
    snapshot,
    recordChange,
    recordFieldChange,
    endTextEdit,
    applyHistory,
    canUndo: computed(() => history.value.undo.length > 0),
    canRedo: computed(() => history.value.redo.length > 0),
  }
}

export type EditorSession = ReturnType<typeof useEditorSession>
