import assert from 'assert'
import type { Request, Response, NextFunction } from 'express'
import { Types } from 'mongoose'
// res.badRequest гэх мэт Express өргөтгөлийн төрлийг ачаална
import '../src/utils/responseHelpers'
import { productMiddleware } from '../src/middlewares/validate.middleware'

function run(method: string, body: Record<string, unknown>): { error?: string; passed: boolean } {
    let error: string | undefined
    let passed = false
    const req = { method, body } as unknown as Request
    const res = {
        badRequest: (e: Error) => {
            error = e.message
        }
    } as unknown as Response
    const next: NextFunction = () => {
        passed = true
    }
    productMiddleware(req, res, next)
    return { error, passed }
}

const base = { name: 'Модон радио', category_id: String(new Types.ObjectId()), price: 160000 }
const photo = 'http://localhost:5000/uploads/images/abc123-radio.jpg'
const NEED_PHOTO = 'Нийтлэхийн тулд дор хаяж нэг бодит зураг оруулна уу'

describe('productMiddleware real photos', () => {
    it('requires at least one photo to publish a new listing', () => {
        const r = run('POST', { ...base, images: [] })
        assert.ok(!r.passed)
        assert.strictEqual(r.error, NEED_PHOTO)
        assert.strictEqual(run('POST', { ...base }).error, NEED_PHOTO)
    })

    it('publishes with an uploaded photo', () => {
        assert.ok(run('POST', { ...base, images: [photo] }).passed)
    })

    it('lets a draft be saved without photos', () => {
        assert.ok(run('POST', { ...base, images: [], published: 0 }).passed)
    })

    it('blocks publishing an update that removes every photo, but allows other updates', () => {
        assert.strictEqual(run('PATCH', { published: 1, images: [] }).error, NEED_PHOTO)
        assert.ok(run('PATCH', { price: 150000 }).passed)
        assert.ok(run('PATCH', { published: 1, images: [photo] }).passed)
    })
})

describe('productMiddleware listing as an individual (no shop)', () => {
    it('accepts a listing with just the item, photos and an optional location', () => {
        assert.ok(run('POST', { ...base, images: [photo], city: 'Улаанбаатар', district: 'Баянзүрх' }).passed)
        assert.ok(run('POST', { ...base, images: [photo] }).passed)
    })

    it('rejects an over-long location', () => {
        assert.ok(!run('POST', { ...base, images: [photo], city: 'x'.repeat(61) }).passed)
    })
})

describe('productMiddleware local lead time', () => {
    const photo2 = 'http://localhost:5000/uploads/images/felt.jpg'
    it('accepts 0-120 whole days', () => {
        assert.ok(run('POST', { ...base, images: [photo2], lead_days: 0 }).passed)
        assert.ok(run('POST', { ...base, images: [photo2], lead_days: 14 }).passed)
    })
    it('rejects negative, fractional or too long lead time', () => {
        for (const v of [-1, 2.5, 121, '7']) assert.ok(!run('POST', { ...base, images: [photo2], lead_days: v }).passed, String(v))
    })
})
