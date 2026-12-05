import assert from 'assert'
import { Types } from 'mongoose'
import OrderHelpers from '../src/utils/orderHelpers'

const a = new Types.ObjectId()
const b = new Types.ObjectId()
const names = new Map([
    [String(a), 'Д. Ганболд'],
    [String(b), 'Т. Мөнх']
])

describe('OrderHelpers.splitBySeller', () => {
    it('groups items per seller with 10% commission and delivery per seller', () => {
        const r = OrderHelpers.splitBySeller(
            [
                { seller_id: a, price: 280000, quantity: 1 },
                { seller_id: a, price: 260000, quantity: 1 },
                { seller_id: b, price: 185000, quantity: 1 }
            ],
            'ship',
            names
        )
        assert.strictEqual(r.sellers.length, 2)
        const first = r.sellers.find((s) => String(s.seller_id) === String(a))
        assert.strictEqual(first.seller_name, 'Д. Ганболд')
        assert.strictEqual(first.subtotal, 540000)
        assert.strictEqual(first.commission, 54000)
        assert.strictEqual(first.delivery_fee, 6000)
        assert.strictEqual(first.payout, 540000 - 54000 + 6000)
        assert.strictEqual(r.subtotal, 725000)
        assert.strictEqual(r.delivery_fee, 12000)
        assert.strictEqual(r.total, 737000)
    })

    it('keeps one part per individual seller even with many items', () => {
        const r = OrderHelpers.splitBySeller(
            [
                { seller_id: b, price: 10000, quantity: 1 },
                { seller_id: b, price: 20000, quantity: 2 }
            ],
            'ship',
            names
        )
        assert.strictEqual(r.sellers.length, 1)
        assert.strictEqual(r.sellers[0].seller_name, 'Т. Мөнх')
        assert.strictEqual(r.sellers[0].subtotal, 50000)
        assert.strictEqual(r.delivery_fee, 6000)
    })

    it('charges no delivery for pickup', () => {
        const r = OrderHelpers.splitBySeller([{ seller_id: a, price: 35000, quantity: 2 }], 'pickup', names)
        assert.strictEqual(r.delivery_fee, 0)
        assert.strictEqual(r.total, 70000)
        assert.strictEqual(r.sellers[0].payout, 63000)
    })
})

describe('OrderHelpers.overallStatus', () => {
    it('derives the parent status from seller parts', () => {
        assert.strictEqual(OrderHelpers.overallStatus('paid', ['shipped', 'paid']), 'paid')
        assert.strictEqual(OrderHelpers.overallStatus('paid', ['shipped', 'delivered']), 'shipped')
        assert.strictEqual(OrderHelpers.overallStatus('shipped', ['delivered', 'delivered']), 'completed')
        assert.strictEqual(OrderHelpers.overallStatus('pending', ['delivered', 'cancelled']), 'completed')
        assert.strictEqual(OrderHelpers.overallStatus('pending', ['cancelled']), 'cancelled')
    })

    it('limits what a seller can change', () => {
        assert.ok(OrderHelpers.canSellerMove('paid', 'shipped'))
        assert.ok(!OrderHelpers.canSellerMove('delivered', 'shipped'))
        assert.ok(!OrderHelpers.canSellerMove('paid', 'cancelled'))
    })
})
