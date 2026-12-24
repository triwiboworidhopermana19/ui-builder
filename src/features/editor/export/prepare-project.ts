import type { ExportOptions } from '@ui-builder/codegen'
import { prepareStorefrontPages } from '@ui-builder/export-web-shared/storefront'
import {
  diagnoseProjectNavigation,
  parseProjectJson,
  serializeProject,
} from '@ui-builder/project-preset'
import {
  componentDefinitions,
  isComponentKey,
} from '@ui-builder/project-preset/componentDefinitions'

export const prepareEditorProject: NonNullable<ExportOptions['prepareProject']> = (
  project,
  extensions,
) => {
  const snapshot = parseProjectJson(serializeProject(project), extensions)

  if (!snapshot) {
    return
  }

  return {
    project: snapshot,
    notices: diagnoseProjectNavigation(snapshot).map(({ pageName, layerName, message }) => ({
      page: pageName,
      layer: layerName,
      message,
    })),
    componentLabel: (type) => (isComponentKey(type) ? componentDefinitions[type].label : undefined),
    ...prepareStorefrontPages(snapshot.products),
  }
}
