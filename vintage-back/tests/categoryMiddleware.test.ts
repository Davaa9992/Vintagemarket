import assert from 'assert'
import type { Request, Response, NextFunction } from 'express'
import '../src/utils/responseHelpers'
import { categoryMiddleware } from '../src/middlewares/validate.middleware'

function run(method: string, body: Record<string, unknown>): string | true {
    let error: string | undefined
    let passed = false
    const req = { method, body } as unknown as Request
    const res = { badRequest: (e: Error) => (error = e.message) } as unknown as Response
    const next: NextFunction = () => {
        passed = true
    }
    categoryMiddleware(req, res, next)
    return passed ? true : error
}

describe('categoryMiddleware', () => {
    it('accepts a full new category', () => {
        assert.strictEqual(run('POST', { name: 'Ном', name_en: 'Books', position: 3, visible: false, image: '/uploads/images/a.jpg' }), true)
    })

    it('requires a name for a new category but not for an update', () => {
        assert.match(String(run('POST', { name_en: 'Books' })), /нэр/)
        assert.strictEqual(run('PATCH', { visible: true }), true)
    })

    it('rejects bad visibility, order, image and long names', () => {
        assert.match(String(run('PATCH', { visible: 'yes' })), /visible/)
        assert.match(String(run('PATCH', { position: -1 })), /Дараалал/)
        assert.match(String(run('PATCH', { position: 1.5 })), /Дараалал/)
        assert.match(String(run('PATCH', { image: 'javascript:alert(1)' })), /Зург/)
        assert.match(String(run('PATCH', { name_en: 'x'.repeat(61) })), /Англи/)
        assert.strictEqual(run('PATCH', { image: '' }), true)
    })
})

describe('categoryMiddleware kind', () => {
    it('lets a new category be local or vintage', () => {
        assert.strictEqual(run('POST', { name: 'Эсгий', kind: 'local' }), true)
        assert.strictEqual(run('POST', { name: 'Хувцас', kind: 'vintage' }), true)
        assert.match(String(run('POST', { name: 'X', kind: 'new' })), /төрөл/)
    })
    it('does not let kind change after creation', () => {
        assert.match(String(run('PATCH', { kind: 'local' })), /солих боломжгүй/)
    })
})
