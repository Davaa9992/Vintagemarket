import assert from 'assert'
import type { Request, Response, NextFunction } from 'express'
// res.badRequest гэх мэт Express өргөтгөлийн төрлийг ачаална
import '../src/utils/responseHelpers'
import { signupMiddleware } from '../src/middlewares/validate.middleware'

/** signupMiddleware-г ажиллуулж, алдааны мессеж эсвэл next() дуудагдсан эсэхийг буцаана */
function run(body: Record<string, unknown>): { error?: string; passed: boolean; body: Record<string, unknown> } {
    let error: string | undefined
    let passed = false
    const req = { body } as unknown as Request
    const res = {
        badRequest: (e: Error) => {
            error = e.message
        }
    } as unknown as Response
    const next: NextFunction = () => {
        passed = true
    }
    signupMiddleware(req, res, next)
    return { error, passed, body }
}

const valid = { phone: '9911 0000', full_name: 'Туршилт', password: 'abc12345', email: ' Test@Example.MN ' }

describe('signupMiddleware email', () => {
    it('accepts a valid email and normalises it', () => {
        const r = run({ ...valid })
        assert.ok(r.passed)
        assert.strictEqual(r.body.email, 'test@example.mn')
        assert.strictEqual(r.body.phone, '99110000')
    })

    it('requires an email for new sign-ups', () => {
        const r = run({ ...valid, email: '' })
        assert.ok(!r.passed)
        assert.strictEqual(r.error, 'И-мэйл хаягаа оруулна уу')
        assert.ok(!run({ ...valid, email: undefined }).passed)
    })

    it('rejects a malformed email', () => {
        const r = run({ ...valid, email: 'not-an-email' })
        assert.ok(!r.passed)
        assert.strictEqual(r.error, 'И-мэйл хаяг буруу байна')
    })
})
