/**
 * Ангилалд visible талбар олгоно (дахин ажиллуулахад аюулгүй, юу ч устгахгүй).
 * Талбаргүй ангиллуудад л: clothing, home, electronics харагдана, бусад нь нуугдана. Сайт өмнөхтэйгөө адил харагдана.
 * npm run migrate:categories
 */
import '../alias'
import '@root/loaders/env'
import mongoose from 'mongoose'
import logger from '@root/loaders/logger'
import '@root/loaders/db'
import { VISIBLE_BY_DEFAULT } from '@root/interfaces'

async function run(): Promise<void> {
    const col = (await mongoose.primary.asPromise()).db.collection('categories')
    const missing = { visible: { $exists: false } }
    const shown = await col.updateMany({ ...missing, slug: { $in: VISIBLE_BY_DEFAULT } }, { $set: { visible: true } })
    const hidden = await col.updateMany(missing, { $set: { visible: false } })
    const [total, visible] = await Promise.all([col.countDocuments({}), col.countDocuments({ visible: true })])
    logger.info(
        `Ангилал: ${shown.modifiedCount} харагдах, ${hidden.modifiedCount} нуусан болгосон. Нийт ${total}, харагдах ${visible}`
    )
    await mongoose.primary.close()
}

run().catch((error) => {
    logger.error(error)
    process.exit(1)
})
