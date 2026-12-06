import { Document } from 'mongoose'
import { ProductKind } from './IProduct'

/** Барааны ангилал. Админ нэмж, засаж, устгана */
export interface ICategory extends Document {
    name: string
    name_en?: string
    slug: string
    /** Зураг (нүүр хуудасны ангиллын хэсэг). Хоосон бол сайт өөрийн зургийг ашиглана */
    image?: string
    position: number
    /** vintage (хуучин бараа) эсвэл local (дотоодын үйлдвэрлэл). Хуучин талбаргүй бичлэг = vintage */
    kind?: ProductKind
    /** false бол сайтад харагдахгүй (цэс, шүүлтүүр, бараа нэмэх, бараанууд нь ч) */
    visible: boolean
    createdAt?: Date
    updatedAt?: Date
}

/** Анх өгөгдлийн сан хоосон үед үүсэх 8 ангилал. Сайтад эхлээд эдгээр гурав л харагдана */
export const VISIBLE_BY_DEFAULT = ['clothing', 'home', 'electronics']

export const DEFAULT_CATEGORIES: { name: string; name_en: string; slug: string }[] = [
    { name: 'Хувцас, загвар', name_en: 'Clothing & Fashion', slug: 'clothing' },
    { name: 'Дагалдах хэрэгсэл', name_en: 'Accessories', slug: 'accessories' },
    { name: 'Тавилга, гэр ахуй', name_en: 'Furniture & Home', slug: 'home' },
    { name: 'Цуглуулга', name_en: 'Collectibles', slug: 'collectibles' },
    { name: 'Эртний эдлэл', name_en: 'Antiques', slug: 'antiques' },
    { name: 'Цахилгаан бараа', name_en: 'Electronics', slug: 'electronics' },
    { name: 'Ном, медиа', name_en: 'Books & Media', slug: 'media' },
    { name: 'Тоглоом, дурсгал', name_en: 'Toys & Memorabilia', slug: 'toys' }
]

/** Дотоодын үйлдвэрлэлийн анхны ангиллууд (дотоодын үйлдвэрлэлийн ангилал нэг ч байхгүй үед үүснэ) */
export const LOCAL_CATEGORIES: { name: string; name_en: string; slug: string }[] = [
    { name: 'Гар урлал', name_en: 'Handicrafts', slug: 'mn-craft' },
    { name: 'Ноолуур, ноосон эдлэл', name_en: 'Cashmere & Wool', slug: 'mn-wool' },
    { name: 'Арьсан эдлэл', name_en: 'Leather Goods', slug: 'mn-leather' },
    { name: 'Хувцас, загвар', name_en: 'Clothing & Fashion', slug: 'mn-fashion' },
    { name: 'Гоо сайхан', name_en: 'Beauty & Care', slug: 'mn-beauty' },
    { name: 'Хүнс, амттан', name_en: 'Food & Treats', slug: 'mn-food' },
    { name: 'Гэр ахуй', name_en: 'Home & Living', slug: 'mn-home' }
]
