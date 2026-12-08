import { Request, Response } from 'express'
import { Types } from 'mongoose'
import logger from '@root/loaders/logger'
import { User } from '@root/models'
import { IProduct, SellerOrderStatus } from '@root/interfaces'
import { CategoryService, OrderService, ProductService } from '@root/services'
import { readBody } from '../product/product.controller'

const fail = (res: Response, error: unknown): void => {
    logger.error(error)
    res.internalError(error as Error)
}

/**
 * Зарагчийн нэр, байршлыг бараанд онооно. Байршил ирээгүй бол профайлаас авна;
 * профайлд байршил байхгүй бол анх оруулсныг профайлд хадгална (дараагийн бараанд урьдчилан бөглөнө)
 */
const withSeller = async (req: Request, data: Partial<IProduct>): Promise<Partial<IProduct>> => {
    const user = req.user
    const city = String(data.city ?? '').trim() || user.city
    const district = String(data.district ?? '').trim() || user.district
    if ((!user.city && city) || (!user.district && district)) {
        await User.updateOne({ _id: user._id }, { $set: { ...(user.city ? {} : { city }), ...(user.district ? {} : { district }) } })
    }
    // Хэрэглэгч анх бараа нэмэхэд "seller" эрхтэй болно (админ хэвээр)
    if (user.role === 'customer') await User.updateOne({ _id: user._id }, { role: 'seller' })
    return { ...data, seller_id: user._id, seller_name: user.full_name, city, district }
}

/** Өөрийн бараа (нийтлэгдээгүй, зарагдсан ч орно). ?status=available|sold */
export const getMyProducts = async (req: Request, res: Response): Promise<void> => {
    try {
        const q = req.query as Record<string, string>
        const { items, pagination } = await ProductService.getProducts(req.pagination, {
            seller_id: req.user._id,
            status: q.status,
            search: q.search?.trim(),
            sort: q.sort as 'newest'
        })
        res.respondWithData(items, pagination)
    } catch (error) {
        fail(res, error)
    }
}

export const getMyProduct = async (req: Request, res: Response): Promise<void> => {
    try {
        const product = await ProductService.findOwned(new Types.ObjectId(req.params.id), req.user._id)
        if (!product) {
            res.documentNotFound(new Error('Бараа олдсонгүй'))
            return
        }
        res.respondWithData(product)
    } catch (error) {
        fail(res, error)
    }
}

export const createMyProduct = async (req: Request, res: Response): Promise<void> => {
    try {
        const data = readBody(req.body)
        if (!(await CategoryService.isVisible(data.category_id))) {
            res.badRequest(new Error('Ангилал олдсонгүй'))
            return
        }
        // Дэлгүүр байхгүй: Монгол бүтээгдэхүүн брэндээр ангилагдана
        if ((await CategoryService.kindOf(data.category_id)) === 'local' && !String(data.brand ?? '').trim()) {
            res.badRequest(new Error('Монгол бүтээгдэхүүнд брэндийн нэр оруулна уу'))
            return
        }
        res.respondWithData(await ProductService.createProduct(await withSeller(req, data)))
    } catch (error) {
        fail(res, error)
    }
}

export const updateMyProduct = async (req: Request, res: Response): Promise<void> => {
    try {
        const id = new Types.ObjectId(req.params.id)
        if (!(await ProductService.findOwned(id, req.user._id))) {
            res.documentNotFound(new Error('Бараа олдсонгүй'))
            return
        }
        const data = readBody(req.body)
        // Нуусан ангилал руу шилжүүлэхгүй (одоогийн ангилал нь нуугдсан бол category_id илгээхгүй)
        if (data.category_id && !(await CategoryService.isVisible(data.category_id))) {
            res.badRequest(new Error('Ангилал олдсонгүй'))
            return
        }
        res.respondWithData(await ProductService.updateProduct(id, data))
    } catch (error) {
        fail(res, error)
    }
}

export const deleteMyProduct = async (req: Request, res: Response): Promise<void> => {
    try {
        const id = new Types.ObjectId(req.params.id)
        if (!(await ProductService.findOwned(id, req.user._id))) {
            res.documentNotFound(new Error('Бараа олдсонгүй'))
            return
        }
        if (!(await ProductService.deleteProduct(id))) {
            res.badRequest(new Error('Зарагдсан барааг устгах боломжгүй'))
            return
        }
        res.respondWithData({ status: 'success' })
    } catch (error) {
        fail(res, error)
    }
}

/** Өөрийн борлуулалт. ?status=pending|paid|shipped|delivered|cancelled */
export const getMyOrders = async (req: Request, res: Response): Promise<void> => {
    try {
        const status = typeof req.query.status === 'string' ? req.query.status : undefined
        const { items, pagination } = await OrderService.getSellerOrders(req.user._id, req.pagination, status)
        res.respondWithData(items, pagination)
    } catch (error) {
        fail(res, error)
    }
}

export const updateMyOrderStatus = async (req: Request, res: Response): Promise<void> => {
    try {
        const { order, error } = await OrderService.updateSellerStatus(
            new Types.ObjectId(req.params.id),
            req.user._id,
            req.body.status as SellerOrderStatus
        )
        if (error) {
            res.badRequest(new Error(error))
            return
        }
        res.respondWithData(order)
    } catch (error) {
        fail(res, error)
    }
}

export const getMySummary = async (req: Request, res: Response): Promise<void> => {
    try {
        res.respondWithData(await OrderService.getSellerSummary(req.user._id))
    } catch (error) {
        fail(res, error)
    }
}
