type TimedRefund = {
  amount: number
  recordedAt: string
  reversedAt?: string
}

export function refundsStayWithinPaidTotal(history: readonly TimedRefund[], paidTotal: number) {
  const events = history.flatMap(({ amount, recordedAt, reversedAt }, index) => {
    const timestamp = Date.parse(recordedAt)
    const refund = { timestamp, position: index * 2, change: amount }

    if (reversedAt === undefined) {
      return [refund]
    }

    const reversalTimestamp = Date.parse(reversedAt)
    // When timestamps tie, free the balance from earlier refunds first.
    // A reversal at the same instant as its own refund follows that refund.
    const position = reversalTimestamp === timestamp ? refund.position + 1 : -1

    return [refund, { timestamp: reversalTimestamp, position, change: -amount }]
  })

  events.sort((a, b) => a.timestamp - b.timestamp || a.position - b.position)

  let refunded = 0
  for (const { change } of events) {
    refunded += change

    if (refunded < 0 || refunded > paidTotal) {
      return false
    }
  }

  return true
}
