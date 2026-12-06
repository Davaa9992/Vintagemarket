import { FilterQuery, Types, UpdateQuery } from 'mongoose'
import { Category, Product, User } from '@root/models'
import CategoryService, { kindFilter, VISIBLE } from './category.service'
import { IPagination, IProduct, ProductKind } from '@root/interfaces'
import { FormatHelpers } from '@root/utils'
import { parseSerial } from '@root/utils/serialNo'
import { splitByKind } from '@root/utils/productKind'

export interface ProductFilter {
    /** ангиллын slug, таслалаар олныг: "home,electronics" */
    category?: string[]
    grade?: string[]
    decade?: string[]
    /** нийтэд: тухайн зарагчийн бараа (seller_id) */
    seller?: Types.ObjectId
    /** зарагчийн өөрийн бараа (нийтлэгдээгүйг ч оруулна) */
    seller_id?: Types.ObjectId
    search?: string
    /** Брэнд (том жижиг үсэг ялгахгүй, яг тэнцүү) */
    brand?: string
    size?: string
    min_price?: number
    max_price?: number
    sort?: 'newest' | 'price_asc' | 'price_desc'
    /** Админ бол нийтлэгдээгүй, зарагдсан барааг ч харна */
    admin?: boolean
    status?: string
    /**
     * vintage | local. Нийтэд хоосон бол vintage: дотоодын үйлдвэрлэл хуучин бараатай холилдохгүй.
     * Зарагч, админд хоосон бол бүгд
     */
    kind?: ProductKind
}


const SORTS: Record<string, Record<string, 1 | -1>> = {
    newest: { createdAt: -1 },
    price_asc: { price: 1, createdAt: -1 },
    price_desc: { price: -1, createdAt: -1 }
}

const CATEGORY_FIELDS = 'name name_en slug visible'

/** Админ хаасан зарагчдын бараа нийтэд харагдахгүй */
const blockedSellerIds = async (): Promise<Types.ObjectId[]> =>
    (await User.find({ blocked: 1 }).select('_id').lean()).map((u) => u._id)

const getProducts = async (pagination: IPagination, f: ProductFilter) => {
    const filter: FilterQuery<IProduct> = {}
    const kind: ProductKind | undefined = f.kind ?? (f.seller_id || f.admin ? undefined : 'vintage')
    if (kind) Object.assign(filter, kindFilter(kind))
    if (f.seller_id) {
        filter.seller_id = f.seller_id
        if (f.status) filter.status = f.status
    } else if (!f.admin) {
        filter.published = 1
        filter.status = { $ne: 'sold' }
        filter.seller_id = { $nin: await blockedSellerIds() }
        // Нуусан ангиллын бараа нийтэд харагдахгүй
        filter.category_id = { $nin: await CategoryService.hiddenIds() }
    } else if (f.status) filter.status = f.status
    if (f.category?.length) {
        const visibleOnly = !f.admin && !f.seller_id ? VISIBLE : {}
        const categories = await Category.find({ slug: { $in: f.category }, ...visibleOnly, ...(kind ? kindFilter(kind) : {}) })
            .select('_id')
            .lean()
        if (!categories.length) return { items: [] as IProduct[], pagination: { ...pagination, total: 0, total_page: 0 } }
        filter.category_id = { $in: categories.map((c) => c._id) }
    }
    if (f.seller && !f.seller_id) filter.seller_id = f.admin ? f.seller : { $eq: f.seller, $nin: await blockedSellerIds() }
    if (f.grade?.length) filter.grade = { $in: f.grade }
    if (f.decade?.length) filter.decade = { $in: f.decade }
    if (f.search) {
        const re = new RegExp(FormatHelpers.escapeRegex(f.search), 'i')
        const no = parseSerial(f.search, 'B')
        filter.$or = [{ name: re }, { brand: re }, { era: re }, { description: re }, ...(no ? [{ number: no }] : [])]
    }
    if (f.brand) filter.brand = new RegExp(`^${FormatHelpers.escapeRegex(f.brand)}$`, 'i')
    if (f.size) filter.size = new RegExp(`^${FormatHelpers.escapeRegex(f.size)}$`, 'i')
    if (f.min_price !== undefined || f.max_price !== undefined) {
        filter.price = {}
        if (f.min_price !== undefined) filter.price.$gte = f.min_price
        if (f.max_price !== undefined) filter.price.$lte = f.max_price
    }
    const [items, total] = await Promise.all([
        Product.find(filter)
            .sort(SORTS[f.sort] || SORTS.newest)
            .skip(pagination.offset)
            .limit(pagination.limit)
            .populate('category_id', CATEGORY_FIELDS)
            .lean(),
        Product.countDocuments(filter)
    ])
    return { items, pagination: { ...pagination, total, total_page: Math.ceil(total / pagination.limit) } }
}

/**
 * Нийтэд харагдах брэндүүд, барааны тоотой (дэлгүүр байхгүй: үйлдвэрлэгчийн бараа брэндээр ангилагдана).
 * Том жижиг үсгийн ялгааг нэгтгэнэ
 */
const getBrands = async (kind: ProductKind = 'local') => {
    const rows = await Product.aggregate<{ _id: string; brand: string; count: number }>([
        {
            $match: {
                ...kindFilter(kind),
                published: 1,
                status: { $ne: 'sold' },
                brand: { $type: 'string', $ne: '' },
                seller_id: { $nin: await blockedSellerIds() },
                category_id: { $nin: await CategoryService.hiddenIds() }
            }
        },
        { $group: { _id: { $toLower: '$brand' }, brand: { $first: '$brand' }, count: { $sum: 1 } } },
        { $sort: { count: -1, brand: 1 } },
        { $limit: 200 }
    ])
    return rows.map((r) => ({ brand: r.brand, count: r.count }))
}

/** id эсвэл slug-аар. Нийтэд зөвхөн нийтлэгдсэн, хаагдаагүй зарагчийн бараа */
const getProduct = async (idOrSlug: string, admin = false) => {
    const filter: FilterQuery<IProduct> = FormatHelpers.isObjectId(idOrSlug) ? { _id: idOrSlug } : { slug: idOrSlug }
    if (!admin) {
        filter.published = 1
        filter.seller_id = { $nin: await blockedSellerIds() }
        filter.category_id = { $nin: await CategoryService.hiddenIds() }
    }
    return Product.findOne(filter).populate('category_id', CATEGORY_FIELDS).lean()
}

/** Зарагчийн өөрийн бараа мөн эсэх */
const findOwned = async (id: Types.ObjectId, sellerId: Types.ObjectId) =>
    Product.findOne({ _id: id, seller_id: sellerId }).populate('category_id', CATEGORY_FIELDS).lean()

/** Давхцахгүй slug үүсгэнэ: "suede-jacket", "suede-jacket-2" ... */
const uniqueSlug = async (name: string, exceptId?: Types.ObjectId): Promise<string> => {
    const base = FormatHelpers.slugify(name) || 'item'
    let slug = base
    for (let i = 2; await Product.exists({ slug, ...(exceptId ? { _id: { $ne: exceptId } } : {}) }); i++) slug = `${base}-${i}`
    return slug
}

const createProduct = async (data: Partial<IProduct>) => {
    const kind = (await CategoryService.kindOf(data.category_id)) ?? 'vintage'
    const { set } = splitByKind(data, kind)
    if (kind === 'vintage' && !set.grade) set.grade = 'B'
    return (await Product.create({ ...set, slug: await uniqueSlug(data.name) })).toObject()
}

const updateProduct = async (id: Types.ObjectId, data: Partial<IProduct>) => {
    // Ангилал солигдвол шинэ ангиллын төрлөөр, үгүй бол одоогийн төрлөөр
    const kind =
        (data.category_id && (await CategoryService.kindOf(data.category_id))) ||
        ((await Product.findById(id).select('kind').lean())?.kind === 'local' ? 'local' : 'vintage')
    const { set, unset } = splitByKind(data, kind)
    if (data.name) set.slug = await uniqueSlug(data.name, id)
    // Дотоодын бараанаас хуучин бараа руу шилжвэл зэрэглэлгүй үлдэхгүй
    if (kind === 'vintage' && data.category_id && !set.grade) {
        const current = await Product.findById(id).select('grade').lean()
        if (!current?.grade) set.grade = 'B'
    }
    const update: UpdateQuery<IProduct> = { $set: set, $unset: Object.fromEntries(unset.map((k) => [k, 1])) }
    return Product.findByIdAndUpdate(id, update, { new: true, runValidators: true }).lean()
}

/** Захиалгад орсон, зарагдсан барааг устгахгүй (захиалгын түүх эвдэрнэ) */
const deleteProduct = async (id: Types.ObjectId): Promise<boolean> =>
    (await Product.deleteOne({ _id: id, status: 'available' })).deletedCount > 0

const ProductService = { getProducts, getBrands, getProduct, findOwned, createProduct, updateProduct, deleteProduct }

export default ProductService
