import { Types } from 'mongoose'
import { Category, Product } from '@root/models'
import { DEFAULT_CATEGORIES, VISIBLE_BY_DEFAULT } from '@root/interfaces'

/** visible талбаргүй хуучин бичлэг харагдана гэж үзнэ */
export const VISIBLE = { visible: { $ne: false } }

export interface CategoryInput {
    name?: string
    name_en?: string
    slug?: string
    image?: string
    position?: number
    visible?: boolean
}

/**
 * Ангиллууд дарааллаар. Нийтэд зөвхөн харагдах, нийтлэгдсэн барааны тоотой.
 * Админд бүгд, мөн бүх барааны тоо (ноорог, зарагдсан орно)
 */
const getCategories = async (admin = false) => {
    const [categories, counts, totals] = await Promise.all([
        Category.find(admin ? {} : VISIBLE)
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

const CategoryService = { getCategories, hiddenIds, findBySlug, exists, isVisible, createCategory, updateCategory, deleteCategory, ensureDefaults }

export default CategoryService
