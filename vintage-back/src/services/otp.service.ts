import config from '@root/config'
import Otp from '@root/models/otp.model'
import { afterSend, checkCode, hashCode, MAX_ATTEMPTS, newCode, OtpPurpose, VERIFY_ERRORS, waitBeforeSend } from '@root/utils/otpRules'
import { sendSms } from './sms.service'

export class OtpError extends Error {
    constructor(message: string, public statusCode = 400) {
        super(message)
    }
}

const TEXT: Record<OtpPurpose, string> = {
    signup: 'Vintage Mongolia бүртгэлийн код',
    reset: 'Vintage Mongolia нууц үг сэргээх код'
}

/** Шинэ код үүсгэж SMS-ээр илгээнэ */
async function send(phone: string, purpose: OtpPurpose): Promise<void> {
    const now = new Date()
    const state = await Otp.findOne({ phone, purpose }).lean()
    const wait = waitBeforeSend(state, now)
    if (wait > 0) throw new OtpError(`Шинэ код авахын тулд ${wait} секунд хүлээнэ үү`, 429)
    const code = newCode()
    await sendSms(phone, `${TEXT[purpose]}: ${code}. 5 минут хүчинтэй. Хэнд ч бүү хэл.`)
    await Otp.updateOne({ phone, purpose }, { $set: afterSend(state, hashCode(config.jwt.secret, purpose, phone, code), now) }, { upsert: true })
}

/** Код зөв бол ашигласанд тооцож устгана. Буруу бол OtpError */
async function verify(phone: string, purpose: OtpPurpose, code: unknown): Promise<void> {
    const value = String(code ?? '').replace(/\D/g, '')
    const now = new Date()
    // Оролдлогыг шалгахаас өмнө атомаар тоолно: зэрэг илгээсэн хүсэлтүүд хязгаарыг давахгүй
    const state =
        (await Otp.findOneAndUpdate(
            { phone, purpose, expires_at: { $gt: now }, attempts: { $lt: MAX_ATTEMPTS } },
            { $inc: { attempts: 1 } }
        ).lean()) ?? (await Otp.findOne({ phone, purpose }).lean())
    const result = checkCode(state, hashCode(config.jwt.secret, purpose, phone, value), now)
    if (result === 'ok') {
        await Otp.deleteOne({ phone, purpose })
        return
    }
    throw new OtpError(VERIFY_ERRORS[result])
}

const OtpService = { send, verify }

export default OtpService
