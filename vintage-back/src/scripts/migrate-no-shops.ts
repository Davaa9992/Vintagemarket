/**
 * Дэлгүүргүй загвар руу шилжүүлэх миграц (дахин ажиллуулахад аюулгүй, юу ч устгахгүй).
 *  - Бараа: shop_id -> seller_id (дэлгүүрийн эзэн), seller_name (эзний нэр), city, district (дэлгүүрийн байршил)
 *  - Захиалга: items[].shop_id -> items[].seller_id; shops[] -> sellers[] (эзэн, эзний нэр)
 *  - Хэрэглэгч: дэлгүүрийн байршлыг эзний профайлд (хоосон бол)
 * Хуучин shops цуглуулга болон shop_id/shops талбарууд хэвээр үлдэнэ (ашиглагдахгүй).
 * npm run migrate:no-shops
 */
import '../alias'
import '@root/loaders/env'
import mongoose, { Types } from 'mongoose'
import logger from '@root/loaders/logger'
import '@root/loaders/db'

interface ShopDoc {
    _id: Types.ObjectId
    owner_id: Types.ObjectId
    name?: string
    city?: string
    district?: string
}

async function run(): Promise<void> {
    const conn = await mongoose.primary.asPromise()
    const db = conn.db
    const shops = await db.collection<ShopDoc>('shops').find({}).toArray()
    const users = await db
        .collection('users')
        .find({ _id: { $in: shops.map((s) => s.owner_id) } })
        .project({ full_name: 1, city: 1, district: 1 })
        .toArray()
    const userById = new Map(users.map((u) => [String(u._id), u]))
    const shopById = new Map(shops.map((s) => [String(s._id), s]))
    const ownerName = (s: ShopDoc): string => String(userById.get(String(s.owner_id))?.full_name ?? s.name ?? '')

    // 1) Бараа
    let products = 0
    let productsSkipped = 0
    const productCursor = db.collection('products').find({ seller_id: { $exists: false }, shop_id: { $exists: true } })
    for await (const p of productCursor) {
        const shop = shopById.get(String(p.shop_id))
        if (!shop) {
            productsSkipped++
            continue
        }
        await db.collection('products').updateOne(
            { _id: p._id, seller_id: { $exists: false } },
            {
                $set: {
                    seller_id: shop.owner_id,
                    seller_name: ownerName(shop),
                    ...(p.city ? {} : shop.city ? { city: shop.city } : {}),
                    ...(p.district ? {} : shop.district ? { district: shop.district } : {})
                }
            }
        )
        products++
    }

    // 2) Захиалга
    let orders = 0
    let ordersSkipped = 0
    const orderCursor = db.collection('orders').find({ sellers: { $exists: false }, shops: { $exists: true } })
    for await (const o of orderCursor) {
        const parts = (o.shops as { shop_id: Types.ObjectId; shop_name?: string }[]) ?? []
        if (parts.some((s) => !shopById.has(String(s.shop_id)))) {
            ordersSkipped++
            continue
        }
        const items = ((o.items as Record<string, unknown>[]) ?? []).map((i) => ({
            ...i,
            seller_id: i.seller_id ?? shopById.get(String(i.shop_id))?.owner_id
        }))
        const sellers = parts.map(({ shop_id, shop_name, ...rest }) => {
            const shop = shopById.get(String(shop_id))
            return { ...rest, seller_id: shop.owner_id, seller_name: ownerName(shop) || String(shop_name ?? '') }
        })
        await db.collection('orders').updateOne({ _id: o._id, sellers: { $exists: false } }, { $set: { items, sellers } })
        orders++
    }

    // 3) Хэрэглэгчийн байршил (хоосон бол дэлгүүрийнхээр)
    let usersUpdated = 0
    for (const shop of shops) {
        const user = userById.get(String(shop.owner_id))
        if (!user) continue
        const set: Record<string, string> = {}
        if (!user.city && shop.city) set.city = shop.city
        if (!user.district && shop.district) set.district = shop.district
        if (!Object.keys(set).length) continue
        await db.collection('users').updateOne({ _id: user._id }, { $set: set })
        usersUpdated++
    }

    logger.info(
        `Миграц: дэлгүүр ${shops.length} (хөндөөгүй), бараа ${products} шинэчлэгдсэн (${productsSkipped} алгассан), ` +
            `захиалга ${orders} шинэчлэгдсэн (${ordersSkipped} алгассан), хэрэглэгчийн байршил ${usersUpdated}`
    )
    await mongoose.primary.close()
}

run().catch((error) => {
    logger.error(error)
    process.exit(1)
})
