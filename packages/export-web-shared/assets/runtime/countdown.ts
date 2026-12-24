import type { RuntimeContext } from './types.ts'

/* Countdowns with fixed deadlines or daily UTC schedules. */
export default function mountCountdown({ root, list, repeat, inputs }: RuntimeContext) {
  const clocks = list(root, '[data-countdown]').flatMap((clock) => {
    const digits = clock.querySelector('[role=timer]')

    if (!digits) {
      return []
    }

    const end = clock.dataset.countdown
    const daily = inputs.dailyTime(end)
    const deadline = inputs.date(end)

    if (daily === undefined && deadline === undefined) {
      return []
    }

    return [{ digits, expired: digits.textContent, daily, deadline }]
  })

  if (!clocks.length) {
    return
  }

  function tick() {
    const now = Date.now()
    const day = new Date(now).toISOString().slice(0, 10)

    for (const { digits, expired, daily, deadline } of clocks) {
      let end = daily ? Date.parse(`${day}T${daily}`) : deadline

      if (end === undefined) {
        continue
      }
      if (daily && end <= now) {
        end += 86_400_000
      }

      const remaining = Math.ceil((end - now) / 1000)
      digits.textContent =
        remaining > 0
          ? [Math.floor(remaining / 3600), Math.floor((remaining % 3600) / 60), remaining % 60]
              .map((part) => String(part).padStart(2, '0'))
              .join(':')
          : expired
    }
  }

  tick()
  repeat(tick, 1000)
}
