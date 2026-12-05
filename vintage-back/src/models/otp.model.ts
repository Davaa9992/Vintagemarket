import mongoose, { Schema } from 'mongoose'
import { OTP_PURPOSES, OtpPurpose, OtpState } from '@root/utils/otpRules'

export interface IOtp extends OtpState {
    phone: string
    purpose: OtpPurpose
}

/** Утсанд илгээсэн SMS код (hash). Дугаар, зорилго бүрт нэг бичлэг */
const schema = new Schema<IOtp>({
    phone: { type: String, required: true },
    purpose: { type: String, enum: OTP_PURPOSES, required: true },
    code_hash: { type: String, required: true },
    expires_at: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
    sent_at: { type: Date, required: true },
    sends: { type: Number, default: 1 },
    window_start: { type: Date, required: true }
})

schema.index({ phone: 1, purpose: 1 }, { unique: true })
// Хугацаа дууссанаас хойш 1 цагийн дараа MongoDB өөрөө устгана (илгээх хязгаарыг тоолоход хэрэгтэй)
schema.index({ expires_at: 1 }, { expireAfterSeconds: 60 * 60 })

export default mongoose.primary.model<IOtp>('Otp', schema, 'otp_codes')
