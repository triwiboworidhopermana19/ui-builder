import createRuntime from './core.ts'
{{imports}}

const mount = createRuntime()
{{registrations}}

export const mountInteractions = mount
