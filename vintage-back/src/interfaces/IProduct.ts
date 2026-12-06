import { Document, Types } from 'mongoose'

/** Нөхцлийн зэрэглэл: A шинэ, B эдэлгээ байхгүй, C эдэлгээтэй, D эдэлгээ ихтэй */
export const PRODUCT_GRADES = ['A', 'B', 'C', 'D'] as const
export type ProductGrade = (typeof PRODUCT_GRADES)[number]

/** Он үеийн шүүлтүүр: old = 1960-аас өмнө */
export const PRODUCT_DECADES = ['old', '60', '70', '80', '90', '00'] as const
export type ProductDecade = (typeof PRODUCT_DECADES)[number]

/**
 * Барааны төрөл: vintage = хуучин (хэрэглэсэн) бараа, local = дотоодын дотоодын үйлдвэрлэл (үргэлж шинэ).
 * Төрлийг ангиллаас авна. Дотоодын үйлдвэрлэл хуучин бараатай хайлт, жагсаалтад холилдохгүй
 */
export const PRODUCT_KINDS = ['vintage', 'local'] as const
export type ProductKind = (typeof PRODUCT_KINDS)[number]

/** Захиалгаар хийх хугацааны дээд хэмжээ (хоног). 0 = бэлэн байгаа */
export const MAX_LEAD_DAYS = 120

/** available: зарагдаж байгаа, reserved: захиалгад орсон, sold: зарагдсан */
export const PRODUCT_STATUSES = ['available', 'reserved', 'sold'] as const
export type ProductStatus = (typeof PRODUCT_STATUSES)[number]

export interface IMeasurement {
    label: string
    cm: number
}

export interface IProduct extends Document {
    /** Зарагч (бүртгэлтэй хэрэглэгч). Хувь хүн өөрийн нэрээр шууд зарна */
    seller_id: Types.ObjectId
    /** Давтагдахгүй дараалсан дугаар (B-000045 гэж харуулна) */
    number?: number
    /** Зарагчийн харагдах нэр (бараа нэмэх үеийн овог нэр) */
    seller_name: string
    /** Барааны байршил: хот/аймаг, дүүрэг/сум */
    city?: string
    district?: string
    name: string
    slug: string
    description?: string
    category_id: Types.ObjectId
    /** Ангиллын төрлөөс автоматаар (хуучин талбаргүй бичлэг = vintage) */
    kind?: ProductKind
    /** Дотоодын үйлдвэрлэл: захиалгаар хийх хугацаа (хоног), 0 эсвэл хоосон = бэлэн байгаа */
    lead_days?: number
    price: number
    size?: string
    brand?: string
    material?: string
    color?: string
    era?: string
    decade?: ProductDecade
    /** Зөвхөн хуучин бараанд. Дотоодын үйлдвэрлэл шинэ тул элэгдлийн зэрэглэлгүй */
    grade?: ProductGrade
    grade_note?: string
    measurements: IMeasurement[]
    images: string[]
    quantity: number
    status: ProductStatus
    published: number
    createdAt?: Date
    updatedAt?: Date
}
