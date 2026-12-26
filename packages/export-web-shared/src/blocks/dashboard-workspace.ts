import { formatDashboardTarget, getDashboardReport } from '@ui-builder/dashboard/dashboardData'
import { dashboardViews, type DashboardView } from '@ui-builder/dashboard/dashboardOptions'
import type { LayoutNode } from '@ui-builder/core/layout'
import { element as el, type ElementNode } from '../markup.ts'
import type { ExportRenderer, RenderContext } from '../render.ts'

export function renderTargetProgress({ props }: LayoutNode, context: RenderContext) {
  const title = props.text || 'Target progress'
  const metric = props.dashboardMetric ?? 'manual'
  const target = props.targetValue ?? '500'
  const actual = props.targetActual ?? '325'
  const totals = context.dashboardRows
    ? getDashboardReport(context.dashboardRows, context.dashboardInitialPeriod ?? 'all', 'Overview')
        .totals
    : undefined
  const progress = formatDashboardTarget(target, actual, metric, totals)

  return el(
    'section',
    {
      class: 'dashboard-target',
      'data-dashboard-target': metric === 'manual' ? undefined : metric,
      'data-target-value': target,
      'data-target-actual': actual,
    },
    el('h3', {}, title),
    props.description ? el('p', {}, props.description) : undefined,
    progress ? renderTargetValues(title, progress) : undefined,
    progress
      ? undefined
      : el('p', { class: 'dashboard-target-empty' }, 'Enter a target greater than zero.'),
  )
}

function renderTargetValues(
  title: string,
  progress: NonNullable<ReturnType<typeof formatDashboardTarget>>,
) {
  return el(
    'div',
    { class: 'dashboard-target-reading' },
    el(
      'div',
      { class: 'dashboard-target-value' },
      el('strong', { 'data-target-percentage': '' }, progress.percentage),
      el('span', {}, 'of target'),
    ),
    el('meter', { min: 0, max: 1, value: progress.value, 'aria-label': title }),
    el(
      'dl',
      {},
      ...(['actual', 'target', 'remaining'] as const).map((key) =>
        el('div', {}, el('dt', {}, key), el('dd', { 'data-target-amount': key }, progress[key])),
      ),
    ),
  )
}

function popup(id: string, label: string, ...content: ElementNode[]) {
  return el(
    'div',
    {
      id,
      class: 'dashboard-workspace-popup',
      role: 'dialog',
      'aria-label': label,
      popover: 'auto',
    },
    ...content,
  )
}

function workspaceAction(view: DashboardView, label: string) {
  return el('button', { type: 'button', 'data-dashboard-view': view }, label)
}

export function renderWorkspaceBar(
  renderer: ExportRenderer,
  { id, props }: LayoutNode,
  context: RenderContext,
) {
  const workspace = props.text || 'Workspace'
  const account = props.description || 'Store team'
  const prefix = 'dashboard-workspace-' + id
  const control = (panel: string, label: string, icon: 'search' | 'bell' | 'user', text?: string) =>
    el(
      'button',
      { type: 'button', popovertarget: prefix + panel, 'aria-label': label },
      renderer.navigationIcon(icon),
      text ? el('span', { class: 'dashboard-workspace-action-label' }, text) : undefined,
    )

  return el(
    'header',
    { class: 'dashboard-workspace-bar' },
    el(
      'div',
      { class: 'dashboard-workspace-identity' },
      el('span', { class: 'dashboard-workspace-mark' }, renderer.navigationIcon('dashboard')),
      el('strong', {}, workspace),
    ),
    context.dashboardRows
      ? el(
          'div',
          { class: 'dashboard-workspace-actions' },
          control('-search', 'Search reports', 'search', 'Search reports'),
          control('-activity', 'Workspace activity', 'bell'),
          control('-account', 'Workspace account', 'user', account),
        )
      : undefined,
    popup(
      prefix + '-search',
      'Search reports',
      el('h3', {}, 'Search reports'),
      el('input', {
        type: 'search',
        'aria-label': 'Filter reports',
        placeholder: 'Filter by report name',
        'data-workspace-search': '',
        autofocus: true,
      }),
      el(
        'p',
        { 'data-workspace-no-results': '', role: 'status', hidden: true },
        'No matching reports.',
      ),
      ...dashboardViews.map((view) => workspaceAction(view, view)),
    ),
    popup(
      prefix + '-activity',
      'Workspace activity',
      el('h3', {}, 'Workspace activity'),
      el('p', {}, props.workspaceNotice),
      workspaceAction('Orders', 'Review orders and inventory'),
    ),
    popup(
      prefix + '-account',
      'Workspace account',
      el('h3', {}, account),
      el('p', {}, workspace),
      workspaceAction('Overview', 'Back to overview'),
    ),
  )
}
