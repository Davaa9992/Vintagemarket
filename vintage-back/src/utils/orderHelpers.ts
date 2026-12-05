import { Types } from 'mongoose'
import {
    COMMISSION_RATE,
    DELIVERY_FEE,
    DeliveryMethod,
    IOrderItem,
    ISellerOrder,
    OrderStatus,
    SellerOrderStatus
} from '@root/interfaces'

export interface OrderTotals {
    sellers: ISellerOrder[]
    subtotal: number
    delivery_fee: number
    total: number
}

/**
 * Захиалгын барааг зарагчаар нь бүлэглэж, зарагч бүрийн дүн, хүргэлт,
 * 10% шимтгэл, зарагчид олгох дүнг тооцно. Хүргэлтийн төлбөр зарагчид бүтнээрээ очно
 */
function splitBySeller(
    items: Pick<IOrderItem, 'seller_id' | 'price' | 'quantity'>[],
    delivery: DeliveryMethod,
    sellerNames: Map<string, string>
): OrderTotals {
    const bySeller = new Map<string, number>()
    for (const item of items) {
        const key = String(item.seller_id)
        bySeller.set(key, (bySeller.get(key) ?? 0) + item.price * item.quantity)
    }
    const sellers: ISellerOrder[] = [...bySeller.entries()].map(([id, subtotal]) => {
        const commission = Math.round(subtotal * COMMISSION_RATE)
        const delivery_fee = delivery === 'ship' ? DELIVERY_FEE : 0
        return {
            seller_id: new Types.ObjectId(id),
            seller_name: sellerNames.get(id) ?? '',
            status: 'pending',
            subtotal,
            delivery_fee,
            commission,
            payout: subtotal - commission + delivery_fee
        }
    })
    const subtotal = sellers.reduce((s, x) => s + x.subtotal, 0)
    const delivery_fee = sellers.reduce((s, x) => s + x.delivery_fee, 0)
    return { sellers, subtotal, delivery_fee, total: subtotal + delivery_fee }
}

/** Зарагч өөрийн хэсгийн төлөвийг ингэж л ахиулна */
const SELLER_TRANSITIONS: Record<SellerOrderStatus, SellerOrderStatus[]> = {
    pending: ['shipped', 'cancelled'],
    paid: ['shipped'],
    shipped: ['delivered'],
    delivered: [],
    cancelled: []
}

function canSellerMove(from: SellerOrderStatus, to: SellerOrderStatus): boolean {
    return SELLER_TRANSITIONS[from].includes(to)
}

/** Зарагчдын хэсгийн төлөвөөс нийт захиалгын төлөвийг гаргана */
function overallStatus(current: OrderStatus, parts: SellerOrderStatus[]): OrderStatus {
    const live = parts.filter((s) => s !== 'cancelled')
    if (!live.length) return 'cancelled'
    if (live.every((s) => s === 'delivered')) return 'completed'
    if (live.every((s) => s === 'shipped' || s === 'delivered')) return 'shipped'
    return current === 'shipped' || current === 'completed' ? 'paid' : current
}

export default { splitBySeller, canSellerMove, overallStatus }
