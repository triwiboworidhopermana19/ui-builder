import { releaseTour, rise, studioProcess } from './marketing-sections'
import {
  block,
  frame,
  group,
  heading,
  page,
  paragraph,
  picture,
  sectionLink,
  styleBlock,
} from './starter-layout'

const ink = '#10232d'
const darkTeal = '#133742'
const lime = '#e5ff75'
const cloud = '#eaf4f1'
const plum = '#362134'
const cream = '#f9f0e5'
const brick = '#973c34'
const serif =
  'font-family: Georgia, serif; font-weight: 400; letter-spacing: -0.045em; line-height: 1.04'

type NavLink = { title: string; anchor: string }

function nav(brand: string, color: string, links: readonly NavLink[]) {
  return group(
    'Site navigation',
    [
      paragraph(brand, {
        base: {
          fontWeight: 800,
          fontSize: 23,
          textColor: color,
          customCss: 'margin-inline-end: auto; letter-spacing: -0.04em',
        },
      }),
      group(
        'Navigation links',
        links.map(({ title, anchor }) =>
          sectionLink(title, anchor, { base: { textColor: color, fontSize: 13 } }, 'text'),
        ),
        { layout: 'inline', gap: 5 },
      ),
    ],
    { landmark: 'nav', layout: 'inline', padding: 16, gap: 8 },
    frame('border-bottom: 1px solid #dfddda', 'padding-inline: 0'),
  )
}

function action(text: string, target: string) {
  return sectionLink(text, target, {
    base: { fill: lime, textColor: ink, customCss: 'border-radius: 99px; font-weight: 750' },
  })
}

function currentBoard() {
  const tasks = [
    { owner: 'NL', task: 'Approve launch copy', state: 'Done', color: '#dbefdd' },
    { owner: 'SA', task: 'Check mobile signup', state: 'In review', color: '#f7ead4' },
    { owner: 'RK', task: 'Publish release notes', state: 'Queued', color: '#e7e9fa' },
  ]
  return group(
    'Current product preview',
    [
      group(
        'Board header',
        [
          paragraph('Current / Launch plan', {
            base: {
              fontWeight: 700,
              fontSize: 14,
              textColor: ink,
              customCss: 'margin-inline-end: auto',
            },
          }),
          paragraph('June release', { base: { textColor: '#415b64', fontSize: 12 } }),
        ],
        { layout: 'inline', gap: 8, background: '#dcece7' },
        { base: { customCss: 'padding: 16px' }, mobile: { customCss: 'padding: 12px' } },
      ),
      group(
        'Launch milestone',
        [
          paragraph('NEXT MILESTONE', {
            base: {
              textColor: '#4c655f',
              fontSize: 11,
              fontWeight: 700,
              customCss: 'letter-spacing: 0.12em',
            },
          }),
          heading('Release readiness', 'h2', {
            base: { textColor: ink, fontSize: 26, customCss: 'letter-spacing: -0.035em' },
          }),
          paragraph('Three handoffs · One shared plan', {
            base: { textColor: '#4c655f', fontSize: 13 },
          }),
        ],
        { gap: 5 },
        { base: { customCss: 'padding: 16px' }, mobile: { customCss: 'padding: 12px' } },
      ),
      ...tasks.map(({ owner, task, state, color }) =>
        group(
          task,
          [
            paragraph(owner, {
              base: {
                textColor: ink,
                fontSize: 11,
                fontWeight: 700,
                customCss: 'background: #e4eeeb; border-radius: 99px; padding: 5px 7px',
              },
            }),
            paragraph(task, {
              base: {
                textColor: ink,
                fontSize: 13,
                fontWeight: 600,
                customCss: 'margin-inline-end: auto',
              },
            }),
            paragraph(state, {
              base: {
                textColor: ink,
                fontSize: 11,
                fontWeight: 600,
                customCss: `background: ${color}; padding: 4px 9px; border-radius: 99px`,
              },
            }),
          ],
          { layout: 'inline', padding: 10, gap: 8 },
          { base: { customCss: 'border-top: 1px solid #dce8e3' } },
        ),
      ),
    ],
    { background: '#fbfdfb', gap: 0 },
    {
      base: {
        ...rise(140),
        customCss:
          'border-radius: 16px; border: 1px solid #8bb4ab; overflow: hidden; box-shadow: 0 28px 70px #06182088; align-self: center',
      },
    },
  )
}

function workflow() {
  const steps = [
    {
      number: '01',
      title: 'Map the handoffs',
      copy: 'Add every task that needs to happen before launch. Give each one an owner and a date.',
    },
    {
      number: '02',
      title: 'Review in the open',
      copy: 'Move tasks into review and make the next decision visible to the whole team.',
    },
    {
      number: '03',
      title: 'Ship with context',
      copy: 'Close the plan with a record of what shipped and what should carry into the next cycle.',
    },
  ]
  return group(
    'Launch playbook',
    [
      group(
        'Playbook introduction',
        [
          paragraph('THE WORKFLOW', {
            base: {
              fontSize: 12,
              fontWeight: 700,
              textColor: '#386c60',
              customCss: 'letter-spacing: 0.13em',
            },
          }),
          heading('Run the launch in one place.', 'h2', {
            base: {
              textColor: ink,
              fontSize: 48,
              customCss: 'line-height: 1.03; letter-spacing: -0.052em; text-wrap: balance',
            },
            mobile: { fontSize: 35 },
          }),
          paragraph('Keep decisions and owners where the next person can find them.', {
            base: { textColor: '#4a655f', fontSize: 17, customCss: 'max-width: 32ch' },
          }),
        ],
        { gap: 15 },
      ),
      group(
        'Playbook steps',
        steps.map(({ number, title, copy }) =>
          group(
            title,
            [
              paragraph(number, { base: { fontWeight: 800, fontSize: 18, textColor: '#387368' } }),
              heading(title, 'h3', { base: { fontSize: 22, textColor: ink } }),
              paragraph(copy, {
                base: { fontSize: 15, textColor: '#48615e', customCss: 'line-height: 1.6' },
              }),
            ],
            { gap: 7 },
            { base: { customCss: 'border-top: 1px solid #abd0c5; padding-block: 14px' } },
          ),
        ),
        { gap: 0 },
      ),
    ],
    {
      layout: 'row',
      stackOnMobile: true,
      landmark: 'section',
      sectionAnchor: 'workflow',
      gap: 32,
      background: cloud,
    },
    frame(
      'border-radius: 4px; margin-block: 16px; padding: 32px',
      'padding: 12px; margin-block: 8px',
    ),
  )
}

function currentFAQ() {
  const answers = block('faq', {
    'Getting started': {
      text: 'Who is Current for?',
      description:
        'Small product, marketing, and operations teams who coordinate recurring releases.',
    },
    Availability: {
      text: 'Can I reuse a launch plan?',
      description:
        'Yes. Duplicate the plan at the start of the next release and update dates before inviting the team.',
    },
    Support: {
      text: 'Can our team start with one project?',
      description: 'Yes. Start with a single launch before adding the rest of your workflow.',
    },
  })
  return styleBlock(
    answers,
    { padding: 0, gap: 12 },
    {
      base: { customCss: 'border: 1px solid #d6e5dd; border-radius: 12px; padding: 18px' },
      mobile: { customCss: 'padding: 10px' },
    },
  )
}

export function landingPage() {
  return page('home', 'Home', [
    nav('Current.', darkTeal, [
      { title: 'Product tour', anchor: 'current-product-tour' },
      { title: 'Workflow', anchor: 'workflow' },
      { title: 'FAQ', anchor: 'questions' },
    ]),
    group(
      'Current product introduction',
      [
        group(
          'Intro copy',
          [
            paragraph('RELEASE PLANNING', {
              base: {
                fontSize: 12,
                fontWeight: 700,
                textColor: lime,
                customCss: 'letter-spacing: 0.16em',
              },
            }),
            heading('Plan the work. See it through.', 'h1', {
              base: {
                ...rise(),
                fontSize: 66,
                textColor: '#fbfff4',
                customCss: 'line-height: 0.98; letter-spacing: -0.065em; max-width: 14ch',
              },
              mobile: {
                fontSize: 45,
                customCss: 'line-height: 1.02; letter-spacing: -0.06em; max-width: 14ch',
              },
            }),
            paragraph(
              'Current gives launch teams one place to track handoffs, unblock review, and know what’s ready to ship.',
              {
                base: {
                  fontSize: 18,
                  textColor: '#d7eee7',
                  customCss: 'max-width: 40ch; line-height: 1.52',
                },
                mobile: { fontSize: 16 },
              },
            ),
            group(
              'Product actions',
              [
                action('Request a walkthrough', 'demo'),
                sectionLink(
                  'See the workflow',
                  'workflow',
                  { base: { textColor: '#d7eee7' } },
                  'text',
                ),
              ],
              { layout: 'inline', gap: 9 },
            ),
          ],
          { gap: 20 },
          { base: { customCss: 'align-self: center' } },
        ),
        currentBoard(),
      ],
      {
        sectionAnchor: 'product',
        landmark: 'section',
        layout: 'row',
        stackOnMobile: true,
        matchRowHeights: true,
        gap: 36,
        background: ink,
      },
      frame(
        'padding: 42px; border-radius: 16px; background-image: radial-gradient(ellipse at 84% 5%, #316659, #132d36 43%, #111e2a 100%)',
        'padding: 16px 12px; border-radius: 12px',
      ),
    ),
    releaseTour(),
    workflow(),
    group(
      'Questions about Current',
      [
        group(
          'FAQ introduction',
          [
            heading('Before you start', 'h2', {
              base: { fontSize: 40, textColor: ink, customCss: 'letter-spacing: -0.048em' },
              mobile: { fontSize: 32 },
            }),
            paragraph('How Current fits a team’s existing release process.', {
              base: { fontSize: 16, textColor: '#48615e', customCss: 'max-width: 30ch' },
            }),
          ],
          { gap: 10 },
        ),
        currentFAQ(),
      ],
      {
        sectionAnchor: 'questions',
        landmark: 'section',
        layout: 'row',
        stackOnMobile: true,
        gap: 24,
      },
      frame('padding: 28px', 'padding: 10px 12px'),
    ),
    group(
      'Start a launch plan',
      [
        group(
          'Final action copy',
          [
            heading('Start with one release.', 'h2', {
              base: {
                fontSize: 42,
                textColor: '#f7fff4',
                customCss: 'letter-spacing: -0.05em; line-height: 1.06',
              },
              mobile: { fontSize: 34 },
            }),
            paragraph(
              'Bring a launch your team is already planning. Use the walkthrough to map its handoffs and agree on the next milestone.',
              { base: { textColor: '#d7eee7', fontSize: 16 } },
            ),
          ],
          { gap: 9 },
        ),
        group(
          'Walkthrough request',
          [
            {
              type: 'contactForm',
              name: 'Walkthrough form',
              props: {
                text: 'Request a walkthrough',
                description: 'Tell us how your team plans releases.',
              },
              style: { mobile: { customCss: 'padding: 10px' } },
            },
          ],
          { background: '#fbfdf9' },
          {
            base: { customCss: 'border-radius: 10px; padding: 14px' },
            mobile: { customCss: 'padding: 0; background: transparent' },
          },
        ),
      ],
      {
        landmark: 'section',
        sectionAnchor: 'demo',
        layout: 'row',
        stackOnMobile: true,
        background: darkTeal,
        gap: 22,
      },
      frame(
        'border-radius: 12px; margin-block: 12px; padding: 26px',
        'padding: 12px; margin-block: 8px',
      ),
    ),
    group(
      'Current footer',
      [
        paragraph('Current.', {
          base: { fontWeight: 800, textColor: darkTeal, customCss: 'margin-inline-end: auto' },
        }),
        sectionLink('Product', 'product', { base: { textColor: darkTeal } }, 'text'),
        sectionLink('Workflow', 'workflow', { base: { textColor: darkTeal } }, 'text'),
      ],
      { landmark: 'footer', layout: 'inline', gap: 8 },
      frame('border-top: 1px solid #d8e7e0; padding: 14px', 'padding: 10px 12px'),
    ),
  ])
}

function studioProject(
  title: string,
  role: string,
  description: string,
  caseStudy: readonly [string, string],
  source: string,
  alt: string,
  accent: string,
) {
  return group(
    title,
    [
      picture(`${title} project image`, source, alt, 'wide', {
        base: { customCss: 'overflow: hidden; border-radius: 5px' },
      }),
      paragraph(role, {
        base: {
          textColor: accent,
          fontSize: 11,
          fontWeight: 700,
          customCss: 'letter-spacing: 0.12em',
        },
      }),
      heading(title, 'h3', {
        base: { textColor: plum, fontSize: 35, customCss: serif },
        mobile: { fontSize: 29 },
      }),
      paragraph(description, {
        base: {
          fontSize: 15,
          textColor: '#594758',
          customCss: 'max-width: 42ch; line-height: 1.55',
        },
      }),
      ...caseStudy.map((detail, index) => {
        const label = index === 0 ? 'The brief' : 'The design response'
        return {
          name: label,
          type: 'accordion' as const,
          props: { text: label, description: detail },
        }
      }),
    ],
    { gap: 10 },
    { base: { customCss: 'border-top: 1px solid #cdbfb7; padding-block: 12px' } },
  )
}

export function companyPage() {
  return page('home', 'Home', [
    nav('Sagara', brick, [
      { title: 'Work', anchor: 'sagara-selected-work' },
      { title: 'Studio', anchor: 'about' },
      { title: 'Contact', anchor: 'contact' },
    ]),
    group(
      'Sagara studio hero',
      [
        group(
          'Studio introduction',
          [
            paragraph('INDEPENDENT DESIGN STUDIO · BANDUNG', {
              base: {
                textColor: brick,
                fontWeight: 700,
                fontSize: 12,
                customCss: 'letter-spacing: 0.14em',
              },
            }),
            heading('Sagara Studio', 'h1', {
              base: { ...rise(), fontSize: 83, textColor: plum, customCss: serif },
              mobile: { fontSize: 55 },
            }),
            paragraph(
              'Brand identities, publications, and websites rooted in the places and people they serve.',
              {
                base: {
                  fontSize: 19,
                  textColor: '#664f5b',
                  customCss: 'max-width: 31ch; line-height: 1.55',
                },
              },
            ),
            sectionLink('View selected work', 'sagara-selected-work', {
              base: { fill: brick, textColor: '#fff8f0' },
              mobile: { customCss: 'inline-size: 100%; justify-content: flex-start' },
            }),
          ],
          { gap: 19 },
          { base: { customCss: 'align-self: center' } },
        ),
        picture(
          'Inside the studio',
          '/library/starter/studio.webp',
          'A designer at a worktable with color proofs in the Sagara studio',
          'landscape',
          { base: { ...rise(150), customCss: 'overflow: hidden; border-radius: 4px' } },
        ),
      ],
      {
        landmark: 'section',
        layout: 'row',
        stackOnMobile: true,
        background: cream,
        gap: 36,
      },
      frame('border-top: 3px solid #973c34; border-radius: 5px; padding: 32px', 'padding: 12px'),
    ),
    group(
      'Selected work',
      [
        group(
          'Portfolio introduction',
          [
            heading('Selected work', 'h2', {
              base: { fontSize: 50, textColor: plum, customCss: serif },
              mobile: { fontSize: 38 },
            }),
            paragraph('Two projects that show how research becomes a visual system.', {
              base: { textColor: '#624f60', fontSize: 16 },
            }),
          ],
          { gap: 10 },
        ),
        group(
          'Project gallery',
          [
            studioProject(
              'Kopi Rona',
              'IDENTITY & PACKAGING',
              'A packaging system that brings the warmth of a neighborhood coffee shop to a retail shelf.',
              [
                'The roaster wanted customers to recognize a house blend across three packaging sizes while making tasting notes easy to compare.',
                'We paired a fixed label grid with colors for origins and roasts. The same layout works on coffee bags, menu cards, and shipping boxes.',
              ],
              '/library/starter/kinfolk.webp',
              'Plum and hibiscus coffee packages on sculptural plinths',
              brick,
            ),
            studioProject(
              'Ruang Atlas',
              'EDITORIAL DESIGN',
              'A field guide to everyday architecture, designed to move between photography, maps, and short essays.',
              [
                'The authors needed a guide small enough to carry and clear enough to read outdoors, with room for photography and walking directions.',
                'We gave each walk an opening map and a page-edge color key. Captions and field notes follow the same columns in print and on the project site.',
              ],
              '/library/starter/atlas.webp',
              'Ultramarine architecture guide and an open printed spread',
              '#3852a6',
            ),
          ],
          { layout: 'row', stackOnMobile: true, gap: 24 },
        ),
      ],
      { landmark: 'section', sectionAnchor: 'sagara-selected-work', gap: 22 },
      frame('margin-block: 17px; padding: 24px', 'padding: 10px; margin-block: 8px'),
    ),
    group(
      'Studio methods',
      [
        group(
          'Studio introduction',
          [
            paragraph('THE PRACTICE', {
              base: {
                textColor: '#efad97',
                fontSize: 12,
                fontWeight: 700,
                customCss: 'letter-spacing: 0.14em',
              },
            }),
            heading('A small studio with a hands-on process.', 'h2', {
              base: { fontSize: 47, textColor: '#fff2e6', customCss: serif },
              mobile: { fontSize: 35 },
            }),
            paragraph(
              'We start with interviews and research, test ideas in print and on screen, then hand over a system your team can use.',
              {
                base: {
                  textColor: '#f0cdc2',
                  fontSize: 17,
                  customCss: 'max-width: 39ch; line-height: 1.6',
                },
              },
            ),
          ],
          { gap: 13 },
        ),
        group(
          'Services',
          [
            group(
              'Strategy and identity',
              [
                heading('Strategy & identity', 'h3', {
                  base: { textColor: '#fff2e6', fontSize: 25, customCss: serif },
                }),
                paragraph(
                  'Positioning, art direction, identity systems, and practical guidelines.',
                  { base: { textColor: '#efd7cf' } },
                ),
              ],
              { gap: 7 },
              { base: { customCss: 'border-top: 1px solid #765665; padding-block: 13px' } },
            ),
            group(
              'Publishing and digital',
              [
                heading('Publishing & digital', 'h3', {
                  base: { textColor: '#fff2e6', fontSize: 25, customCss: serif },
                }),
                paragraph(
                  'Editorial design and websites built around clear structure and thoughtful typography.',
                  { base: { textColor: '#efd7cf' } },
                ),
              ],
              { gap: 7 },
              { base: { customCss: 'border-top: 1px solid #765665; padding-block: 13px' } },
            ),
          ],
          { gap: 10 },
        ),
      ],
      {
        landmark: 'section',
        sectionAnchor: 'about',
        layout: 'row',
        stackOnMobile: true,
        background: plum,
        gap: 24,
      },
      frame('border-radius: 6px; padding: 29px', 'padding: 12px'),
    ),
    studioProcess(),
    group(
      'Contact the studio',
      [
        group(
          'Contact introduction',
          [
            heading('Let’s talk about your project.', 'h2', {
              base: { fontSize: 45, textColor: plum, customCss: serif },
              mobile: { fontSize: 36 },
            }),
            paragraph('Share who it’s for, what you want to make, and when you hope to launch.', {
              base: { textColor: '#664f5b', fontSize: 17, customCss: 'max-width: 35ch' },
            }),
          ],
          { gap: 12 },
        ),
        group(
          'Project inquiry form',
          [
            {
              name: 'Contact',
              type: 'contactForm',
              props: { text: 'Project inquiry' },
              style: { mobile: { customCss: 'padding: 10px' } },
            },
          ],
          { background: '#fffaf5' },
          {
            base: { customCss: 'border: 1px solid #e7d5cc; border-radius: 6px; padding: 16px' },
            mobile: { customCss: 'border: 0; padding: 0; background: transparent' },
          },
        ),
      ],
      {
        landmark: 'section',
        sectionAnchor: 'contact',
        layout: 'row',
        stackOnMobile: true,
        background: '#f6e5d9',
        gap: 24,
      },
      frame(
        'border-radius: 6px; margin-block: 18px; padding: 26px',
        'padding: 12px; margin-block: 8px',
      ),
    ),
    group(
      'Sagara footer',
      [
        paragraph('Sagara Studio', {
          base: { fontWeight: 800, textColor: plum, customCss: 'margin-inline-end: auto' },
        }),
        paragraph('Bandung, Indonesia', { base: { textColor: '#604c60' } }),
      ],
      { landmark: 'footer', layout: 'inline', padding: 15, gap: 12 },
      frame('border-top: 1px solid #ddcfc7', 'padding-inline: 0'),
    ),
  ])
}
