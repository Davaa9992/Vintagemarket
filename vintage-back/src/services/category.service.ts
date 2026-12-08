import { Types } from 'mongoose'
import { Category, Product } from '@root/models'
import { DEFAULT_CATEGORIES, LOCAL_CATEGORIES, ProductKind, VISIBLE_BY_DEFAULT } from '@root/interfaces'

/** visible талбаргүй хуучин бичлэг харагдана гэж үзнэ */
export const VISIBLE = { visible: { $ne: false } }

/**
 * Төрлөөр шүүх нөхцөл. kind талбаргүй хуучин бичлэг (ангилал, бараа) хуучин бараа гэж тооцогдоно
 */
export const kindFilter = (kind: ProductKind) => (kind === 'local' ? { kind: 'local' } : { kind: { $ne: 'local' } })

export interface CategoryInput {
    name?: string
    name_en?: string
    slug?: string
    image?: string
    position?: number
    visible?: boolean
    kind?: ProductKind
}

/**
 * Ангиллууд дарааллаар. Нийтэд зөвхөн харагдах, нийтлэгдсэн барааны тоотой.
 * Админд бүгд, мөн бүх барааны тоо (ноорог, зарагдсан орно)
 */
const getCategories = async (admin = false, kind?: ProductKind) => {
    const filter = { ...(admin ? {} : VISIBLE), ...(kind ? kindFilter(kind) : {}) }
    const [categories, counts, totals] = await Promise.all([
        Category.find(filter)
            .sort({ position: 1, name: 1 })
            .lean(),
        Product.aggregate<{ _id: Types.ObjectId; total: number }>([
            { $match: { published: 1, status: { $ne: 'sold' } } },
            { $group: { _id: '$category_id', total: { $sum: 1 } } }
        ]),
        admin ? Product.aggregate<{ _id: Types.ObjectId; total: number }>([{ $group: { _id: '$category_id', total: { $sum: 1 } } }]) : []
    ])
    const byId = new Map(counts.map((c) => [String(c._id), c.total]))
    const allById = new Map(totals.map((c) => [String(c._id), c.total]))
    return categories.map((c) => ({
        ...c,
        visible: c.visible !== false,
        kind: c.kind === 'local' ? 'local' : 'vintage',
        product_count: byId.get(String(c._id)) ?? 0,
        ...(admin ? { total_count: allById.get(String(c._id)) ?? 0 } : {})
    }))
}

/** Нуусан ангиллуудын id (нийтийн хайлтаас хасна) */
const hiddenIds = async (): Promise<Types.ObjectId[]> =>
    (await Category.find({ visible: false }).select('_id').lean()).map((c) => c._id as Types.ObjectId)

const findBySlug = async (slug: string, exceptId?: Types.ObjectId) =>
    Category.findOne({ slug, ...(exceptId ? { _id: { $ne: exceptId } } : {}) }).lean()

const exists = async (id: Types.ObjectId): Promise<boolean> => !!(await Category.exists({ _id: id }))

/** Ангиллын төрөл (олдохгүй бол undefined) */
const kindOf = async (id: Types.ObjectId): Promise<ProductKind | undefined> => {
    const c = await Category.findById(id).select('kind').lean()
    if (!c) return undefined
    return c.kind === 'local' ? 'local' : 'vintage'
}

/** Зарагч зөвхөн харагдах ангилалд бараа нэмнэ */
const isVisible = async (id: Types.ObjectId): Promise<boolean> => !!(await Category.exists({ _id: id, ...VISIBLE }))

const createCategory = async (data: CategoryInput & { name: string; slug: string }) => {
    const last = await Category.findOne().sort({ position: -1 }).select('position').lean()
    return (await Category.create({ ...data, position: data.position ?? (last?.position ?? 0) + 1 })).toObject()
}

const updateCategory = async (id: Types.ObjectId, data: CategoryInput) =>
    Category.findByIdAndUpdate(id, data, { new: true, runValidators: true }).lean()

/** Бараатай ангиллыг устгахгүй (нуух боломжтой) */
const deleteCategory = async (id: Types.ObjectId): Promise<{ deleted: boolean; reason?: string }> => {
    const category = await Category.findById(id).lean()
    if (!category) return { deleted: false, reason: 'Ангилал олдсонгүй' }
    const products = await Product.countDocuments({ category_id: id })
    if (products) return { deleted: false, reason: `"${category.name}" ангилалд ${products} бараа байна. Устгах боломжгүй, харин нууж болно.` }
    await Category.deleteOne({ _id: id })
    return { deleted: true }
}

/** Хоосон бол анхны ангиллуудыг үүсгэнэ */
const ensureDefaults = async (): Promise<number> => {
    if (await Category.estimatedDocumentCount()) return 0
    await Category.insertMany(DEFAULT_CATEGORIES.map((c, i) => ({ ...c, position: i + 1, visible: VISIBLE_BY_DEFAULT.includes(c.slug) })))
    return DEFAULT_CATEGORIES.length
}

/**
 * Дотоодын үйлдвэрлэлийн ангилал нэг ч байхгүй бол анхны 5 ангиллыг үүсгэнэ (хуучин өгөгдлийн санд ч).
 * Давхцах slug-тайг алгасна
 */
const ensureLocalDefaults = async (): Promise<number> => {
    if (await Category.exists({ kind: 'local' })) return 0
    const taken = new Set((await Category.find({ slug: { $in: LOCAL_CATEGORIES.map((c) => c.slug) } }).select('slug').lean()).map((c) => c.slug))
    const last = await Category.findOne().sort({ position: -1 }).select('position').lean()
    const start = (last?.position ?? 0) + 1
    const rows = LOCAL_CATEGORIES.filter((c) => !taken.has(c.slug)).map((c, i) => ({ ...c, kind: 'local', position: start + i, visible: true }))
    if (rows.length) await Category.insertMany(rows)
    return rows.length
}

const CategoryService = {
    getCategories,
    hiddenIds,
    findBySlug,
    exists,
    kindOf,
    isVisible,
    createCategory,
    updateCategory,
    deleteCategory,
    ensureDefaults,
    ensureLocalDefaults
}

export default CategoryService
