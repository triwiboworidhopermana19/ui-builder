import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'

async function loadFactory(name, globals = {}) {
  const url = import.meta.resolve(`@ui-builder/export-web-shared/assets/runtime/${name}.js`)
  const source = await readFile(new URL(url), 'utf8')

  return runInNewContext(`(${source.trim()})`, globals)
}

async function createHarness({ elements = {}, document = {} } = {}) {
  const delays = []
  const intervals = []
  const listeners = new Map()

  const root = {
    addEventListener: (name, listener) => listeners.set(name, listener),
    querySelectorAll: (selector) => elements[selector] ?? [],
  }

  const globals = {
    AbortController,
    URLSearchParams,
    location: { hash: '', search: '' },
    document,
    matchMedia: () => ({ matches: false }),
    clearTimeout() {},
    clearInterval() {},
    setTimeout: (_, delay) => delays.push(delay),
    setInterval: (_, delay) => intervals.push(delay),
  }

  const runtime = (await loadFactory('core', globals))()

  return { runtime, globals, root, listeners, delays, intervals }
}

test('exported search uses the editor debounce bounds and ignores non-input events', async () => {
  const { runtime, root, listeners, delays } = await createHarness()

  runtime.register('search', ({ onSearch }) => onSearch('catalog', () => {}))

  const dispose = runtime(root)
  const input = listeners.get('input')

  for (const delay of ['0', '700', '2000', '-1', '1e2', '2001', '']) {
    input({ target: { value: 'mug', dataset: { search: 'catalog', delay } } })
  }

  input({ target: { dataset: { search: 'catalog', delay: '500' } } })
  input({ target: {} })

  assert.deepEqual(delays, [0, 700, 2000, 250, 250, 250, 250])

  dispose()
})

test('disposing an exported page cancels pending search and removes delegated listeners', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })

  const createRuntime = await loadFactory('core', {
    AbortController,
    URLSearchParams,
    location: { hash: '', search: '' },
    matchMedia: () => ({ matches: false }),
    setTimeout,
    clearTimeout,
  })

  const runtime = createRuntime()
  const root = new EventTarget()
  const query = { value: '', dataset: { search: 'catalog', delay: '250' } }
  const button = { matches: () => true }

  const clicks = []
  const searches = []

  runtime.register('controls', ({ onClick, onSearch }) => {
    onClick('[data-action]', () => clicks.push('action'))
    onClick('[data-secondary-action]', () => clicks.push('secondary action'))
    onSearch('catalog', (input) => searches.push(input.value))
  })

  function dispatch(type, target) {
    const event = new Event(type)
    Object.defineProperty(event, 'target', { value: target })
    root.dispatchEvent(event)
  }

  function search(value) {
    query.value = value
    dispatch('input', query)
  }

  const click = () => dispatch('click', { closest: () => button })

  const dispose = runtime(root)

  search('first query')
  search('latest query')
  t.mock.timers.tick(250)
  click()

  assert.deepEqual(searches, ['latest query'])
  assert.deepEqual(clicks, ['action'])

  search('leaving page')
  dispose()
  click()
  search('after leaving')
  t.mock.timers.tick(250)

  assert.deepEqual(searches, ['latest query'])
  assert.deepEqual(clicks, ['action'])

  const disposeNewPage = runtime(root)

  search('new page')
  click()
  t.mock.timers.tick(250)

  assert.deepEqual(searches, ['latest query', 'new page'])
  assert.deepEqual(clicks, ['action', 'action'])

  disposeNewPage()
})

test('an incomplete countdown, carousel, or reviews block leaves later widgets active', async () => {
  const expired = { textContent: 'Ended' }
  const running = { textContent: 'Ends soon' }

  const clock = (deadline, digits) => ({
    dataset: { countdown: deadline },
    querySelector: () => digits,
  })

  const malformed = { querySelector: () => null }

  const { runtime, root, globals, intervals } = await createHarness({
    elements: {
      '[data-countdown]': [malformed, clock('25:10Z', expired), clock('23:59Z', running)],
      '[data-carousel]': [malformed],
      '[data-product-reviews]': [malformed],
    },
  })

  for (const name of ['carousel', 'reviews', 'countdown']) {
    runtime.register(name, await loadFactory(name, globals))
  }

  runtime(root)()

  assert.equal(expired.textContent, 'Ended')
  assert.match(running.textContent, /^\d{2}:\d{2}:\d{2}$/)
  assert.deepEqual(intervals, [1000])
})

test('exported dashboard conversion includes real zero rates and omits days without sessions', async () => {
  const rendered = []
  const details = { replaceChildren: (...children) => rendered.push(...children) }

  const period = { value: '7' }
  const metric = { dataset: { metric: 'sessions' } }

  const chart = {
    dataset: { chartSource: 'conversion' },
    parentElement: {
      querySelector: (selector) => (selector === '[data-chart-data]' ? details : null),
    },
    closest: () => dashboard,
  }

  const dashboard = {
    dataset: {
      dashboard: JSON.stringify([
        { date: '2026-04-01', channel: 'Direct', sessions: 100, orders: 10 },
        { date: '2026-04-02', channel: 'Direct', sessions: 5, orders: 0 },
        { date: '2026-04-05', channel: 'Direct', sessions: 0, orders: 0 },
        { date: '2026-04-08', channel: 'Email', sessions: 8, orders: 2 },
        { date: '2026-04-31', channel: 'Email', sessions: 100, orders: 40 },
      ]),
    },
    querySelector: (selector) => (selector === '[data-dashboard-period]' ? period : null),
    querySelectorAll: (selector) =>
      ({ '[data-chart]': [chart], '[data-metric]': [metric] })[selector] ?? [],
  }

  const { runtime, root, globals } = await createHarness({
    document: { createElement: (tag) => ({ tag }) },
    elements: { '[data-dashboard]': [dashboard], '[data-chart]': [chart] },
  })

  const window = { addEventListener() {} }
  runtime.register('reporting', await loadFactory('reporting', { ...globals, window }))

  runtime(root)()

  assert.equal(metric.textContent, '13')

  const format = new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
  const percent = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 2 })

  assert.deepEqual(
    rendered.map(({ textContent }) => textContent),
    [
      format.format(Date.parse('2026-04-02')),
      percent.format(0),
      format.format(Date.parse('2026-04-08')),
      percent.format(0.25),
    ],
  )
})
