import assert from 'node:assert/strict'
import { test } from 'node:test'
import { deliveryLocationLabel, readDeliveryLocation } from '@ui-builder/commerce/deliveryFields'

test('delivery location accepts a city or postcode and drops unrelated details', () => {
  assert.deepEqual(readDeliveryLocation({ city: ' Petaling Jaya ', name: 'Sample name' }), {
    city: 'Petaling Jaya',
    postalCode: '',
  })
  assert.deepEqual(readDeliveryLocation({ postalCode: ' 46000 ' }), {
    city: '',
    postalCode: '46000',
  })
  assert.equal(
    deliveryLocationLabel({ city: 'Petaling Jaya', postalCode: '46000' }),
    'Petaling Jaya, 46000',
  )
  assert.equal(readDeliveryLocation({ postalCode: 46000 }), undefined)
  assert.equal(readDeliveryLocation({ postalCode: '1'.repeat(26) }), undefined)
  assert.equal(readDeliveryLocation({ city: 'x'.repeat(101) }), undefined)
})
