import type { LayerStyle } from '@ui-builder/core/layerStyle'
import { frame, group, heading, paragraph } from './starter-layout'

const launchInk = '#142e35'
const studioInk = '#492b42'

export function rise(delay = 0): NonNullable<LayerStyle['base']> {
  return { motion: { preset: 'rise', duration: 620, delay } }
}

const releaseStages = [
  {
    name: 'Plan the release',
    label: 'SCOPE · TUESDAY',
    body: 'Give each deliverable an owner and a deadline. Link work that needs to happen first.',
    tasks: [
      'Brand · Confirm the release name',
      'Engineering · Freeze the feature list',
      'Support · Draft the response guide',
    ],
    note: 'The handoff is ready when every task has an owner.',
    surface: '#e8f3ed',
  },
  {
    name: 'Review the handoff',
    label: 'APPROVAL · THURSDAY',
    body: 'Give reviewers the full context in one place. A pending approval stays visible on the release plan.',
    tasks: [
      'Product · Approve signup flow',
      'Content · Review onboarding copy',
      'QA · Check mobile and accessibility',
    ],
    note: 'Waiting on QA · Keep the publish task queued.',
    surface: '#eeedfa',
  },
  {
    name: 'Ship with the team',
    label: 'PUBLISH · MONDAY',
    body: 'Confirm the launch checklist and leave a record of what shipped for the people on support.',
    tasks: [
      'Engineering · Deploy the release',
      'Content · Publish release notes',
      'Support · Check first-day questions',
    ],
    note: 'Launch complete · Schedule the follow-up review.',
    surface: '#fbf0db',
  },
]

export function releaseTour() {
  return group(
    'Interactive product tour',
    [
      heading('Walk through a release', 'h2', {
        base: { fontSize: 43, textColor: launchInk, customCss: 'letter-spacing: -0.045em' },
        mobile: { fontSize: 34 },
      }),
      paragraph(
        'Browse three views from the same example launch, from assigning work to publishing the release.',
      ),
      group(
        'Release stages',
        releaseStages.map(({ name, label, body, tasks, note, surface }) =>
          group(
            name,
            [
              paragraph(label, { base: { fontSize: 12, fontWeight: 800, textColor: '#405669' } }),
              heading(name, 'h3', { base: { fontSize: 30, textColor: launchInk } }),
              paragraph(body, { base: { textColor: '#29434c', customCss: 'max-width: 58ch' } }),
              ...tasks.map((task) =>
                paragraph(task, {
                  base: {
                    fontSize: 15,
                    textColor: launchInk,
                    customCss: 'border-top: 1px solid #142e3524; padding-block-start: 8px',
                  },
                }),
              ),
              paragraph(note, { base: { fontSize: 14, fontWeight: 700, textColor: launchInk } }),
            ],
            { background: surface, gap: 11 },
            {
              base: { customCss: 'border-radius: 12px; padding: 20px' },
              mobile: { customCss: 'padding: 12px' },
            },
          ),
        ),
        { text: 'Release walkthrough', layout: 'carousel', carouselColumns: 1, gap: 12 },
      ),
    ],
    { landmark: 'section', sectionAnchor: 'current-product-tour', gap: 14 },
    frame(
      'margin-block: 12px; border: 1px solid #cbdbd2; border-radius: 12px; padding: 25px',
      'padding: 12px; margin-block: 8px',
    ),
  )
}

export function studioProcess() {
  const stages = [
    [
      'Listen and frame',
      'Interview the people who will actually use the work. Turn what we hear into a brief with a clear audience, scope, and decision process.',
    ],
    [
      'Make and test',
      'Build several directions, test them on the shelf or in the browser, and show what changes from one round to the next.',
    ],
    [
      'Hand over the system',
      'Deliver the source files with examples and a short working session, so the team can make its next piece without starting over.',
    ],
  ]

  return group(
    'Studio process',
    [
      heading('How we work together', 'h2', {
        base: {
          fontSize: 46,
          textColor: studioInk,
          customCss: 'font-family: Georgia, serif; font-weight: 400',
        },
        mobile: { fontSize: 35 },
      }),
      paragraph(
        'Every project moves through three phases. Open a phase to see what happens in it.',
      ),
      ...stages.map(([name, description]) => ({
        type: 'accordion' as const,
        name,
        props: { text: name, description },
      })),
    ],
    {
      landmark: 'section',
      sectionAnchor: 'studio-process',
      background: '#f9f0e5',
      gap: 12,
    },
    frame(
      'margin-block: 18px; border-radius: 8px; padding: 26px',
      'padding: 12px; margin-block: 8px',
    ),
  )
}
