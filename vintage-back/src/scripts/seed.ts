/**
 * Анхны өгөгдөл: админ, 8 ангилал, жишээ 4 зарагч (энгийн хэрэглэгч), 13 бараа.
 * npm run seed (.env-ийн ADMIN_PHONE, ADMIN_PASSWORD, SEED_SELLER_PASSWORD ашиглана)
 * Дахин ажиллуулахад байгаа өгөгдлийг давхардуулахгүй. Дэлгүүр үүсгэхгүй.
 */
import '../alias'
import '@root/loaders/env'
import mongoose from 'mongoose'
import config from '@root/config'
import logger from '@root/loaders/logger'
import '@root/loaders/db'
import { Category, Product, User } from '@root/models'
import { IUser } from '@root/interfaces'
import { CategoryService } from '@root/services'
import { PHOTO_SLUGS, SEED_PRODUCTS, SEED_SELLERS } from './seedData'

async function seedAdmin(): Promise<void> {
    const { phone, email, password } = config.admin
    if (!phone || !password) {
        logger.info('ADMIN_PHONE, ADMIN_PASSWORD тохируулаагүй тул админ үүсгэсэнгүй')
        return
    }
    if (await User.exists({ phone })) return
    await User.create({ phone, email: email || undefined, pass_hash: password, full_name: 'Админ', role: 'admin' })
    logger.info(`Админ үүслээ: ${phone}`)
}

/** Жишээ зарагчдыг энгийн хэрэглэгчээр үүсгэнэ (байгаа бол хэвээр). key -> хэрэглэгч */
async function seedSellers(): Promise<Map<string, IUser>> {
    const sellers = new Map<string, IUser>()
    for (const s of SEED_SELLERS) {
        let user = await User.findOne({ phone: s.phone })
        if (!user) {
            if (!config.seedSellerPassword) continue
            user = await User.create({
                phone: s.phone,
                pass_hash: config.seedSellerPassword,
                full_name: s.full_name,
                city: s.city,
                district: s.district,
                role: 'seller'
            })
            logger.info(`Зарагч үүслээ: ${s.full_name} (${s.phone})`)
        }
        sellers.set(s.key, user)
    }
    if (!sellers.size) logger.info('SEED_SELLER_PASSWORD тохируулаагүй тул жишээ зарагч үүсгэсэнгүй')
    return sellers
}

async function seedProducts(sellers: Map<string, IUser>): Promise<void> {
    const now = Date.now()
    let created = 0
    for (const [i, p] of SEED_PRODUCTS.entries()) {
        if (await Product.exists({ slug: p.slug })) continue
        const category = await Category.findOne({ slug: p.category }).select('_id').lean()
        const seller = sellers.get(p.seller)
        if (!category || !seller) continue
        const { category: _c, seller: _s, ...data } = p // eslint-disable-line @typescript-eslint/no-unused-vars
        await Product.create({
            ...data,
            category_id: category._id,
            seller_id: seller._id,
            seller_name: seller.full_name,
            city: seller.city,
            district: seller.district,
            images: [PHOTO_SLUGS.includes(p.slug) ? `/photos/${p.slug}.jpg` : `/items/${p.slug}.svg`],
            quantity: 1,
            published: 1,
            status: 'available',
            // шинэ нь эхэндээ
            createdAt: new Date(now - i * 24 * 60 * 60 * 1000)
        })
        created++
    }
    if (created) logger.info(`Жишээ бараа үүслээ: ${created}`)
}

async function run(): Promise<void> {
    await mongoose.primary.asPromise()
    await seedAdmin()
    await CategoryService.ensureDefaults()
    await CategoryService.ensureLocalDefaults()
    await seedProducts(await seedSellers())
    await mongoose.primary.close()
}

run().catch((error) => {
    logger.error(error)
    process.exit(1)
})
