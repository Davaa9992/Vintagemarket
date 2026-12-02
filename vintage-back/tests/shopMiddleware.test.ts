import assert from 'assert'
import type { Request, Response, NextFunction } from 'express'
// res.badRequest гэх мэт Express өргөтгөлийн төрлийг ачаална
import '../src/utils/responseHelpers'
import { shopMiddleware } from '../src/middlewares/validate.middleware'
import FormatHelpers from '../src/utils/formatHelpers'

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
    shopMiddleware(req, res, next)
    return { error, passed }
}

describe('shopMiddleware (open a shop)', () => {
    it('lets a shop be opened without a name', () => {
        assert.ok(run('POST', { city: 'Улаанбаатар', focus: 'Хувцас, загвар' }).passed)
        assert.ok(run('POST', { name: '', city: 'Улаанбаатар', focus: 'Хувцас, загвар' }).passed)
    })

    it('still requires a city', () => {
        const r = run('POST', {})
        assert.ok(!r.passed)
        assert.strictEqual(r.error, 'Хот, аймгаа оруулна уу')
    })

    it('rejects names longer than 60 characters', () => {
        assert.ok(!run('POST', { name: 'x'.repeat(61), city: 'Улаанбаатар', focus: 'Хувцас, загвар' }).passed)
    })

    it('does not allow clearing the name on update', () => {
        assert.ok(!run('PATCH', { name: '  ' }).passed)
        assert.ok(run('PATCH', { bio: 'Сайн байна уу' }).passed)
    })
})

describe('shopMiddleware (item types)', () => {
    it('requires an item type when opening a shop', () => {
        const r = run('POST', { city: 'Улаанбаатар', focus: ' ' })
        assert.ok(!r.passed)
        assert.strictEqual(r.error, 'Барааны төрлөө сонгоно уу')
    })

    it('accepts a chosen type and keeps old free-text values valid on update', () => {
        assert.ok(run('POST', { city: 'Улаанбаатар', focus: 'Цахилгаан бараа' }).passed)
        assert.ok(run('PATCH', { focus: 'хувцас, гоёл' }).passed)
        assert.ok(!run('PATCH', { focus: 'x'.repeat(201) }).passed)
    })
})

describe('FormatHelpers.shopNameFromUser', () => {
    it("uses the seller's name, tidied and capped at 60 characters", () => {
        assert.strictEqual(FormatHelpers.shopNameFromUser('  Бат   Дорж '), 'Бат Дорж')
        assert.strictEqual(FormatHelpers.shopNameFromUser('a'.repeat(80)).length, 60)
    })

    it('falls back when the name is empty', () => {
        assert.strictEqual(FormatHelpers.shopNameFromUser(''), 'Миний дэлгүүр')
        assert.strictEqual(FormatHelpers.shopNameFromUser(undefined), 'Миний дэлгүүр')
    })
})
