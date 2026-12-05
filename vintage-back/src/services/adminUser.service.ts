import { Types } from 'mongoose'
import { Order, Product, User } from '@root/models'

/** Цуцлагдсанаас бусад нь борлуулалт, худалдан авалтад тооцогдоно */
const COUNTED = ['pending', 'paid', 'shipped', 'delivered', 'completed']
const LIMIT = 200

/** Админд: нэг хэрэглэгчийн профайл, бараа, борлуулалт (зарагчаар), худалдан авалт (худалдан авагчаар) */
async function getUserDetail(id: Types.ObjectId) {
    const user = await User.findById(id).lean()
    if (!user) return null
    const [products, salesOrders, purchases] = await Promise.all([
        Product.find({ seller_id: id })
            .sort({ createdAt: -1 })
            .limit(LIMIT)
            .select('number name slug price status published images createdAt')
            .lean(),
        Order.find({ 'sellers.seller_id': id }).sort({ createdAt: -1 }).limit(LIMIT).lean(),
        Order.find({ user_id: id }).sort({ createdAt: -1 }).limit(LIMIT).select('code createdAt status total sellers.seller_name items.name').lean()
    ])
    // Захиалгаас зөвхөн энэ зарагчийн хэсэг, бараанууд
    const sales = salesOrders.map((o) => {
        const part = o.sellers.find((s) => String(s.seller_id) === String(id))
        return {
            _id: o._id,
            code: o.code,
            createdAt: o.createdAt,
            buyer: { name: o.customer.name, phone: o.customer.phone },
            items: o.items.filter((i) => String(i.seller_id) === String(id)).map((i) => i.name),
            status: part?.status,
            subtotal: part?.subtotal ?? 0,
            commission: part?.commission ?? 0,
            payout: part?.payout ?? 0
        }
    })
    const counted = sales.filter((s) => COUNTED.includes(String(s.status)))
    const bought = purchases.filter((o) => COUNTED.includes(o.status))
    // pass_hash нь select: false тул энд ирэхгүй
    return {
        user,
        products,
        sales,
        purchases: purchases.map((o) => ({
            _id: o._id,
            code: o.code,
            createdAt: o.createdAt,
            status: o.status,
            total: o.total,
            sellers: o.sellers.map((s) => s.seller_name),
            items: o.items.map((i) => i.name)
        })),
        totals: {
            listings: products.filter((p) => p.published === 1 && p.status !== 'sold').length,
            sold: products.filter((p) => p.status === 'sold').length,
            sales_count: counted.length,
            sales_amount: counted.reduce((a, s) => a + s.subtotal, 0),
            commission: counted.reduce((a, s) => a + s.commission, 0),
            payout: counted.reduce((a, s) => a + s.payout, 0),
            purchases_count: bought.length,
            purchases_amount: bought.reduce((a, o) => a + o.total, 0)
        }
    }
}

const AdminUserService = { getUserDetail }

export default AdminUserService
