/**
 * Одоо байгаа хэрэглэгч, бараанд дугаар олгоно (дахин ажиллуулахад аюулгүй, юу ч устгахгүй).
 * Дугааргүй бичлэгт л үүссэн дарааллаар нь (createdAt, _id) дараагийн дугаарыг өгнө, өөр талбарт хүрэхгүй.
 * Тоолуурыг одоо байгаа хамгийн том дугаараас доош бууруулахгүй.
 * npm run migrate:numbers
 */
import '../alias'
import '@root/loaders/env'
import mongoose from 'mongoose'
import logger from '@root/loaders/logger'
import '@root/loaders/db'

async function assign(name: 'user' | 'product', collection: string): Promise<{ assigned: number; total: number }> {
    const db = (await mongoose.primary.asPromise()).db
    const col = db.collection(collection)
    const counters = db.collection<{ _id: string; seq: number }>('counters')
    const top = await col.find({ number: { $type: 'number' } }).sort({ number: -1 }).limit(1).next()
    await counters.updateOne({ _id: name }, { $max: { seq: Number(top?.number ?? 0) } }, { upsert: true })
    let assigned = 0
    for await (const doc of col.find({ number: { $not: { $type: 'number' } } }).sort({ createdAt: 1, _id: 1 })) {
        const c = await counters.findOneAndUpdate({ _id: name }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: 'after' })
        const res = await col.updateOne({ _id: doc._id, number: { $not: { $type: 'number' } } }, { $set: { number: c.seq } })
        assigned += res.modifiedCount
    }
    return { assigned, total: await col.countDocuments({}) }
}

async function run(): Promise<void> {
    const users = await assign('user', 'users')
    const products = await assign('product', 'products')
    // Давхцахгүй байх индексийг одоо үүсгэнэ (сервер асахад ч үүснэ)
    const db = mongoose.primary.db
    for (const c of ['users', 'products']) {
        await db.collection(c).createIndex({ number: 1 }, { unique: true, partialFilterExpression: { number: { $type: 'number' } } })
    }
    logger.info(
        `Дугаар: хэрэглэгч ${users.assigned} шинээр олгосон (нийт ${users.total}), бараа ${products.assigned} шинээр олгосон (нийт ${products.total})`
    )
    await mongoose.primary.close()
}

run().catch((error) => {
    logger.error(error)
    process.exit(1)
})
