import { Request, Response } from 'express'
import { Types } from 'mongoose'
import logger from '@root/loaders/logger'
import { IProduct, PRODUCT_KINDS, ProductKind } from '@root/interfaces'
import { User } from '@root/models'
import { CategoryService, ProductService } from '@root/services'
import { FormatHelpers } from '@root/utils'

const num = (v: unknown): number | undefined => {
    const n = parseFloat(String(v ?? ''))
    return Number.isFinite(n) ? n : undefined
}

/** Админ бол (req.user.role === 'admin') бүх барааг харна */
const isAdmin = (req: Request): boolean => req.user?.role === 'admin'

/** "home,antiques" -> ['home', 'antiques'] */
const list = (v: unknown): string[] | undefined => {
    const items = String(v ?? '')
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean)
    return items.length ? items.slice(0, 20) : undefined
}

/**
 * ?category=home,electronics&grade=A,B&seller=<userId>&search=&size=M
 * &min_price=&max_price=&sort=newest|price_asc|price_desc&kind=vintage|local&page=&limit=
 * kind хоосон бол нийтэд зөвхөн хуучин бараа (дотоодын үйлдвэрлэл тусдаа)
 */
export const getProducts = async (req: Request, res: Response): Promise<void> => {
    try {
        const q = req.query as Record<string, string>
        const { items, pagination } = await ProductService.getProducts(req.pagination, {
            category: list(q.category),
            grade: list(q.grade),
            decade: list(q.era ?? q.decade),
            seller: q.seller && FormatHelpers.isObjectId(q.seller) ? new Types.ObjectId(q.seller) : undefined,
            search: q.search?.trim(),
            brand: q.brand?.trim().slice(0, 60) || undefined,
            size: q.size?.trim(),
            min_price: num(q.min_price),
            max_price: num(q.max_price),
            sort: q.sort as 'newest',
            admin: isAdmin(req),
            status: q.status,
            kind: PRODUCT_KINDS.includes(q.kind as ProductKind) ? (q.kind as ProductKind) : undefined
        })
        res.respondWithData(items, pagination)
    } catch (error) {
        logger.error(error)
        res.internalError(error as Error)
    }
}

/** /product/brands?kind=local|vintage — брэнд бүрийн барааны тоо */
export const getBrands = async (req: Request, res: Response): Promise<void> => {
    try {
        res.respondWithData(await ProductService.getBrands(req.query.kind === 'vintage' ? 'vintage' : 'local'))
    } catch (error) {
        logger.error(error)
        res.internalError(error as Error)
    }
}

/** /product/:idOrSlug */
export const getProduct = async (req: Request, res: Response): Promise<void> => {
    try {
        const product = await ProductService.getProduct(req.params.idOrSlug, isAdmin(req))
        if (!product) {
            res.documentNotFound(new Error('Бараа олдсонгүй'))
            return
        }
        res.respondWithData(product)
    } catch (error) {
        logger.error(error)
        res.internalError(error as Error)
    }
}

/** Зарагч оруулж болох талбарууд (seller_id-г биеэс авахгүй) */
const FIELDS: (keyof IProduct)[] = [
    'name', 'description', 'category_id', 'price', 'size', 'brand', 'era', 'decade', 'material', 'color',
    'grade', 'grade_note', 'measurements', 'images', 'quantity', 'status', 'published', 'city', 'district', 'lead_days'
]

export const readBody = (body: Partial<IProduct>): Partial<IProduct> => {
    const data = FormatHelpers.pick(body, FIELDS)
    if (data.category_id) data.category_id = new Types.ObjectId(String(data.category_id))
    // Үлдэгдэл нэмэгдвэл дахин зарагдана
    if (data.quantity > 0 && data.status === undefined) data.status = 'available'
    return data
}

/** Админ: аль хэрэглэгчийн бараа болохыг seller_id-аар заана */
export const createProduct = async (req: Request, res: Response): Promise<void> => {
    try {
        const data = readBody(req.body)
        const seller = FormatHelpers.isObjectId(req.body?.seller_id)
            ? await User.findById(req.body.seller_id).select('full_name city district').lean()
            : null
        if (!seller) {
            res.badRequest(new Error('Зарагч олдсонгүй (seller_id)'))
            return
        }
        data.seller_id = seller._id
        data.seller_name = seller.full_name
        data.city = data.city || seller.city
        data.district = data.district || seller.district
        if (!(await CategoryService.exists(data.category_id))) {
            res.badRequest(new Error('Ангилал олдсонгүй'))
            return
        }
        res.respondWithData(await ProductService.createProduct(data))
    } catch (error) {
        logger.error(error)
        res.internalError(error as Error)
    }
}

export const updateProduct = async (req: Request, res: Response): Promise<void> => {
    try {
        const data = readBody(req.body)
        if (data.category_id && !(await CategoryService.exists(data.category_id))) {
            res.badRequest(new Error('Ангилал олдсонгүй'))
            return
        }
        const product = await ProductService.updateProduct(new Types.ObjectId(req.params.id), data)
        if (!product) {
            res.documentNotFound(new Error('Бараа олдсонгүй'))
            return
        }
        res.respondWithData(product)
    } catch (error) {
        logger.error(error)
        res.internalError(error as Error)
    }
}

export const deleteProduct = async (req: Request, res: Response): Promise<void> => {
    try {
        if (!(await ProductService.deleteProduct(new Types.ObjectId(req.params.id)))) {
            res.documentNotFound(new Error('Бараа олдсонгүй'))
            return
        }
        res.respondWithData({ status: 'success' })
    } catch (error) {
        logger.error(error)
        res.internalError(error as Error)
    }
}
