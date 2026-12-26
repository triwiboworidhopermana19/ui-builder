import CodePanel from './CodePanel.vue'
import CodeWorkspace from './CodeWorkspace.vue'
import FileTree from './FileTree.vue'
import { codeDefinition, codeWebRenderers } from './definition.ts'

export { codeLanguages } from './code-syntax.ts'
export { normalizeFilePath } from './file-tree.ts'
export {
  maxWorkspaceFiles,
  readWorkspaceFiles,
  validateWorkspaceFiles,
  type WorkspaceFile,
} from './workspace-files.ts'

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
