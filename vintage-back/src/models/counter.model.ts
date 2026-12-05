import mongoose, { Schema } from 'mongoose'

/** Дараалсан дугаарын тоолуур: _id = "user" | "product", seq = сүүлд олгосон дугаар */
export interface ICounter {
    _id: string
    seq: number
}

const schema = new Schema<ICounter>({ _id: { type: String, required: true }, seq: { type: Number, default: 0 } }, { versionKey: false })

const Counter = mongoose.primary.model<ICounter>('Counter', schema, 'counters')

/** Дараагийн дугаарыг атомаар авна (зэрэг бүртгэлд ч давхцахгүй) */
export async function nextNumber(name: 'user' | 'product'): Promise<number> {
    const c = await Counter.findOneAndUpdate({ _id: name }, { $inc: { seq: 1 } }, { upsert: true, new: true }).lean()
    return c.seq
}

export default Counter
