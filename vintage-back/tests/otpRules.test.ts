import assert from 'assert'
import { afterSend, checkCode, hashCode, MAX_ATTEMPTS, MAX_SENDS_PER_HOUR, newCode, waitBeforeSend } from '../src/utils/otpRules'

const t0 = new Date('2026-12-05T00:00:00Z')
const at = (ms: number): Date => new Date(t0.getTime() + ms)
const hash = (code: string): string => hashCode('secret', 'signup', '99112233', code)

describe('SMS code rules', () => {
    it('makes 6-digit codes and hashes them per purpose and phone', () => {
        for (let i = 0; i < 50; i++) assert.match(newCode(), /^\d{6}$/)
        assert.notStrictEqual(hash('123456'), hashCode('secret', 'reset', '99112233', '123456'))
        assert.notStrictEqual(hash('123456'), hashCode('secret', 'signup', '99112234', '123456'))
        assert.ok(!hash('123456').includes('123456'))
    })

    it('accepts the right code within 5 minutes only', () => {
        const s = afterSend(null, hash('123456'), t0)
        assert.strictEqual(checkCode(s, hash('123456'), at(4 * 60 * 1000)), 'ok')
        assert.strictEqual(checkCode(s, hash('654321'), at(1000)), 'wrong')
        assert.strictEqual(checkCode(s, hash('123456'), at(5 * 60 * 1000)), 'expired')
        assert.strictEqual(checkCode(null, hash('123456'), t0), 'expired')
    })

    it('locks after 5 attempts', () => {
        const s = { ...afterSend(null, hash('123456'), t0), attempts: MAX_ATTEMPTS }
        assert.strictEqual(checkCode(s, hash('123456'), at(1000)), 'locked')
    })

    it('waits 60 seconds between codes and allows 5 per hour', () => {
        let s = afterSend(null, hash('1'), t0)
        assert.strictEqual(waitBeforeSend(null, t0), 0)
        assert.strictEqual(waitBeforeSend(s, at(20 * 1000)), 40)
        assert.strictEqual(waitBeforeSend(s, at(60 * 1000)), 0)
        for (let i = 1; i < MAX_SENDS_PER_HOUR; i++) s = afterSend(s, hash('1'), at(i * 61 * 1000))
        assert.strictEqual(s.sends, MAX_SENDS_PER_HOUR)
        assert.ok(waitBeforeSend(s, at(10 * 60 * 1000)) > 0)
        assert.strictEqual(waitBeforeSend(s, at(60 * 60 * 1000)), 0)
        // Шинэ цагт тоолуур дахин эхэлнэ, шинэ код оролдлогыг тэглэнэ
        const next = afterSend({ ...s, attempts: 3 }, hash('2'), at(61 * 60 * 1000))
        assert.strictEqual(next.sends, 1)
        assert.strictEqual(next.attempts, 0)
    })
})
