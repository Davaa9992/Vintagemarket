import config from '@root/config'
import logger from '@root/loaders/logger'

/**
 * SMS илгээгч. SMS_PROVIDER:
 * - console (анхдагч): SMS илгээхгүй, backend-ийн лог дээр бичнэ (хөгжүүлэлт, туршилт)
 * - http: SMS_API_URL руу { to, from, text } JSON-ийг "Authorization: Bearer SMS_API_KEY"-тэй POST хийнэ.
 *   Нийлүүлэгчийн API өөр хэлбэртэй бол зөвхөн энэ функцийг тааруулна.
 */
export type SmsSender = (to: string, text: string) => Promise<void>

const consoleSender: SmsSender = async (to, text) => {
    logger.info(`[SMS → ${to}] ${text}`)
}

const httpSender: SmsSender = async (to, text) => {
    const { url, key, sender } = config.sms
    if (!url) throw new Error('SMS_API_URL тохируулаагүй')
    const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(key ? { Authorization: `Bearer ${key}` } : {}) },
        body: JSON.stringify({ to, from: sender, text }),
        signal: AbortSignal.timeout(10000)
    })
    if (!res.ok) throw new Error(`SMS илгээгч ${res.status} хариу өгөв`)
}

export const isRealSms = (): boolean => config.sms.provider === 'http'

export const sendSms: SmsSender = (to, text) => (isRealSms() ? httpSender : consoleSender)(to, text)
