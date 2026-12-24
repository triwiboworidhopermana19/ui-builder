import type { LayoutDocument } from '../layout/layout-types.ts'
import type { ReusableComponent } from '../library/reusable-components.ts'
import type { SharedSection } from './project-schema.ts'

export type { SharedSection } from './project-schema.ts'

export interface BuilderPage extends LayoutDocument {
  id: string
  name: string
  slug: string
}

export interface BuilderProject {
  version: 2
  homePageId: string
  pages: BuilderPage[]
  sharedSections: SharedSection[]
  reusableComponents: ReusableComponent[]
}
