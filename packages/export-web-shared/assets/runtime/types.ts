export interface CartLine {
  sku: string
  name: string
  price: number
  stock: number
  quantity: number
  thumbnail?: string
}

export interface OrderReceipt {
  id: string
  total: number
}

export type DashboardPeriod = 'all' | '28' | '14' | '7'
export type DashboardView = 'Overview' | 'Traffic' | 'Orders'

export interface DeliveryLocation {
  city: string
  postalCode: string
}

export interface BrowserInputs {
  money(cents: number): string
  cartNumber(value: unknown): number | undefined
  cartLine(value: unknown): CartLine | undefined
  cartShipping(subtotal: number, hasItems: boolean): number
  validateDelivery(
    value: unknown,
  ): { success: true } | { success: false; field: string; message: string }
  placeDemoOrder(rows: CartLine[], key: string): OrderReceipt
  deliveryLocation: {
    createStore(key: string): {
      read(): DeliveryLocation
      write(value: unknown): DeliveryLocation | undefined
    }
    label(value: DeliveryLocation): string
  }
  searchDelay(value: unknown): number
  carouselColumns(value: unknown): number
  catalogLimit(value: unknown): number
  index(value: unknown, size: number): number | undefined
  step(value: unknown): number | undefined
  rating(value: unknown): number | undefined
  reviewSort(value: unknown): 'helpful' | 'newest' | 'highest'
  period(value: unknown): DashboardPeriod | undefined
  view(value: unknown): DashboardView | undefined
  imageSource(value: unknown): string | undefined
  date(value: unknown): number | undefined
  dailyTime(value: unknown): string | undefined
}

export interface ArrivalFilter {
  target: string
  key: string
  value: string
}

export interface CatalogFeature {
  refresh(): void
  selectCategory(target: HTMLElement, category: string): void
}

export type ClickHandler = (control: HTMLElement, event: MouseEvent) => void
export type SearchHandler = (input: HTMLInputElement) => void

export type Listen = <Name extends keyof WindowEventMap>(
  target: EventTarget,
  event: Name,
  callback: (event: WindowEventMap[Name]) => void,
) => void

export interface RuntimeContext {
  root: HTMLElement
  signal: AbortSignal
  listen: Listen
  list<ElementType extends Element = HTMLElement>(
    this: void,
    element: ParentNode,
    query: string,
  ): ElementType[]
  make<Tag extends keyof HTMLElementTagNameMap>(
    this: void,
    tag: Tag,
    text?: string | number | null,
  ): HTMLElementTagNameMap[Tag]
  data<T>(this: void, source: string | undefined | null, fallback: T): T
  reduceMotion: MediaQueryList
  setSkeletonLoading(this: void, container: HTMLElement, loading: boolean): void
  collection: string | undefined
  arrival: ArrivalFilter | undefined
  arrivalFor(this: void, id: string | undefined, key: string): boolean
  inputs: BrowserInputs
  feature(this: void, name: 'catalog'): CatalogFeature | undefined
  onClick(this: void, selector: string, handler: ClickHandler): void
  onSearch(this: void, kind: string, handler: SearchHandler): void
  cancelSearch(this: void, input: HTMLInputElement): void
  closeSidebar(this: void, sidebar: Element | null | undefined): void
  repeat(this: void, callback: () => void, delay: number): void
}

export type RuntimeFeature = (context: RuntimeContext) => CatalogFeature | void
