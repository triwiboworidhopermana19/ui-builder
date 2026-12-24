import CodePanel from './CodePanel.vue'
import CodeWorkspace from './CodeWorkspace.vue'
import FileTree from './FileTree.vue'
import { codeDefinition, codeWebRenderers } from './definition.ts'

export const codeUiExtension = {
  ...codeDefinition,
  components: {
    panel: {
      ...codeDefinition.components.panel,
      component: CodePanel,
      web: codeWebRenderers['code/panel'],
    },
    'file-tree': {
      ...codeDefinition.components['file-tree'],
      component: FileTree,
      web: codeWebRenderers['code/file-tree'],
    },
    workspace: {
      ...codeDefinition.components.workspace,
      component: CodeWorkspace,
      web: codeWebRenderers['code/workspace'],
    },
  },
}
