interface EntranceContext {
  root: HTMLElement
  signal: AbortSignal
}

export function mountWeddingEntrance({ root, signal }: EntranceContext) {
  const link = root.querySelector<HTMLAnchorElement>('.wedding-entrance-link')
  const window = root.ownerDocument.defaultView
  if (!link || !window) {
    return
  }

  const page = root.closest('[data-preview-page], main') ?? root.ownerDocument
  const anchors = Array.from(
    page.querySelectorAll<HTMLElement>('[data-anchor], [data-section-anchor]'),
  )
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

  if (root.dataset.weddingScenes === 'true' && !reducedMotion.matches) {
    const scenes = anchors.filter((section) =>
      [
        'wedding-salam',
        'wedding-acara',
        'wedding-cerita',
        'wedding-galeri',
        'wedding-kehadiran',
      ].includes(section.dataset.anchor ?? section.dataset.sectionAnchor ?? ''),
    )
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (isIntersecting) {
            target.classList.add('wedding-scene-enter')
            observer.unobserve(target)
          }
        }
      },
      { threshold: 0.12 },
    )
    scenes.forEach((scene) => observer.observe(scene))
    signal.addEventListener('abort', () => observer.disconnect(), { once: true })
  }

  function goToInvitation() {
    const targetId = link?.getAttribute('href')?.slice(1)
    const target = anchors.find(
      (section) =>
        targetId &&
        (section.dataset.anchor === targetId || section.dataset.sectionAnchor === targetId),
    )
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth' })
  }

  async function openEntrance(event: MouseEvent) {
    if (
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return
    }

    event.preventDefault()
    if (root.dataset.weddingState === 'opening') {
      return
    }
    if (root.dataset.weddingState === 'open') {
      goToInvitation()
      return
    }

    root.dataset.weddingState = 'opening'
    const leaves = Array.from(root.querySelectorAll('.wedding-door'))
    const transitions = leaves.flatMap((leaf) => leaf.getAnimations())
    await Promise.allSettled(transitions.map((transition) => transition.finished))
    if (!signal.aborted) {
      root.dataset.weddingState = 'open'
      goToInvitation()
    }
  }

  link.addEventListener('click', (event) => void openEntrance(event), { signal })
}
