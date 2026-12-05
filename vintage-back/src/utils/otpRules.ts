import { createHmac, randomInt, timingSafeEqual } from 'crypto'

/** SMS кодын дүрэм (өгөгдлийн сангүй тул тестлэхэд хялбар). Хадгалахдаа зөвхөн hash-ийг нь хадгална */

export const OTP_PURPOSES = ['signup', 'reset'] as const
export type OtpPurpose = (typeof OTP_PURPOSES)[number]

export const CODE_TTL_MS = 5 * 60 * 1000
export const RESEND_AFTER_MS = 60 * 1000
export const MAX_ATTEMPTS = 5
/** Нэг дугаарт цагт илгээх дээд тоо */
export const MAX_SENDS_PER_HOUR = 5
const HOUR = 60 * 60 * 1000

export interface OtpState {
    code_hash: string
    expires_at: Date
    attempts: number
    sent_at: Date
    sends: number
    window_start: Date
}

export const newCode = (): string => String(randomInt(0, 1000000)).padStart(6, '0')

export const hashCode = (secret: string, purpose: OtpPurpose, phone: string, code: string): string =>
    createHmac('sha256', secret).update(`otp:${purpose}:${phone}:${code}`).digest('hex')

/** Илгээж болох эсэх. Болохгүй бол хэдэн секунд хүлээхийг буцаана */
export function waitBeforeSend(state: OtpState | null, now: Date): number {
    if (!state) return 0
    const sinceLast = now.getTime() - state.sent_at.getTime()
    if (sinceLast < RESEND_AFTER_MS) return Math.ceil((RESEND_AFTER_MS - sinceLast) / 1000)
    const windowEnd = state.window_start.getTime() + HOUR
    if (now.getTime() < windowEnd && state.sends >= MAX_SENDS_PER_HOUR) return Math.ceil((windowEnd - now.getTime()) / 1000)
    return 0
}

/** Шинэ код илгээсний дараах төлөв */
export function afterSend(state: OtpState | null, codeHash: string, now: Date): OtpState {
    const sameWindow = state && now.getTime() < state.window_start.getTime() + HOUR
    return {
        code_hash: codeHash,
        expires_at: new Date(now.getTime() + CODE_TTL_MS),
        attempts: 0,
        sent_at: now,
        sends: sameWindow ? state.sends + 1 : 1,
        window_start: sameWindow ? state.window_start : now
    }
}

export type VerifyResult = 'ok' | 'wrong' | 'expired' | 'locked'

/** Кодыг шалгана. wrong үед attempts-ийг нэмэх нь дуудагчийн үүрэг */
export function checkCode(state: OtpState | null, codeHash: string, now: Date): VerifyResult {
    if (!state || now >= state.expires_at) return 'expired'
    if (state.attempts >= MAX_ATTEMPTS) return 'locked'
    const a = Buffer.from(state.code_hash, 'hex')
    const b = Buffer.from(codeHash, 'hex')
    return a.length === b.length && timingSafeEqual(a, b) ? 'ok' : 'wrong'
}

export const VERIFY_ERRORS: Record<Exclude<VerifyResult, 'ok'>, string> = {
    wrong: 'Код буруу байна',
    expired: 'Кодын хугацаа дууссан. Шинэ код авна уу',
    locked: 'Хэт олон буруу оролдлого. Шинэ код авна уу'
}
