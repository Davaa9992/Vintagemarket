import { Request, Response } from 'express'
import { Types } from 'mongoose'
import logger from '@root/loaders/logger'
import { PRODUCT_KINDS, ProductKind } from '@root/interfaces'
import { CategoryService } from '@root/services'
import { CategoryInput } from '@root/services/category.service'
import { FormatHelpers } from '@root/utils'

const cleanName = (v: unknown): string => String(v ?? '').trim().replace(/\s+/g, ' ')

/** ?kind=vintage|local|all. Анхдагч нь хуучин бараа (дотоодын үйлдвэрлэлтай холихгүй) */
const queryKind = (v: unknown): ProductKind | undefined =>
    v === 'all' ? undefined : PRODUCT_KINDS.includes(v as ProductKind) ? (v as ProductKind) : 'vintage'

/** Нийтэд: зөвхөн харагдах ангиллууд. ?kind=local дотоодын үйлдвэрлэл, ?kind=all бүгд */
export const getCategories = async (req: Request, res: Response): Promise<void> => {
    try {
        res.respondWithData(await CategoryService.getCategories(false, queryKind(req.query.kind)))
    } catch (error) {
        logger.error(error)
        res.internalError(error as Error)
    }
}

/** Админд: нуусан ангилал болон бүх барааны тоо. ?kind=vintage|local (хоосон бол бүгд) */
export const getAllCategories = async (req: Request, res: Response): Promise<void> => {
    try {
        const kind = PRODUCT_KINDS.includes(req.query.kind as ProductKind) ? (req.query.kind as ProductKind) : undefined
        res.respondWithData(await CategoryService.getCategories(true, kind))
    } catch (error) {
        logger.error(error)
        res.internalError(error as Error)
    }
}

/** Биеэс зөвхөн өгсөн талбарууд (categoryMiddleware шалгасан) */
const readInput = (body: Record<string, unknown>): CategoryInput => {
    const data: CategoryInput = {}
    if (body.name !== undefined) data.name = cleanName(body.name)
    if (body.name_en !== undefined) data.name_en = cleanName(body.name_en)
    if (body.image !== undefined) data.image = String(body.image ?? '').trim()
    if (body.position !== undefined) data.position = Number(body.position)
    if (body.visible !== undefined) data.visible = body.visible === true
    return data
}

/** { name, name_en?, slug?, image?, position?, visible?, kind? }. Төрлийг зөвхөн үүсгэхэд сонгоно */
export const createCategory = async (req: Request, res: Response): Promise<void> => {
    try {
        const data = readInput(req.body)
        data.kind = req.body.kind === 'local' ? 'local' : 'vintage'
        const slug = FormatHelpers.slugify(String(req.body.slug || req.body.name_en || data.name))
        if (!slug) {
            res.badRequest(new Error('Хаяг (slug) буруу байна'))
            return
        }
        if (await CategoryService.findBySlug(slug)) {
            res.badRequest(new Error(`"${slug}" хаягтай ангилал аль хэдийн байна`))
            return
        }
        res.respondWithData(await CategoryService.createCategory({ ...data, name: data.name, slug }))
    } catch (error) {
        logger.error(error)
        res.internalError(error as Error)
    }
}

/** { name?, name_en?, slug?, image?, position?, visible? } */
export const updateCategory = async (req: Request, res: Response): Promise<void> => {
    try {
        const id = new Types.ObjectId(req.params.id)
        const update = readInput(req.body)
        if (req.body.slug !== undefined) {
            update.slug = FormatHelpers.slugify(String(req.body.slug))
            if (!update.slug || (await CategoryService.findBySlug(update.slug, id))) {
                res.badRequest(new Error('Хаяг (slug) буруу эсвэл давхцаж байна'))
                return
            }
        }
        const category = await CategoryService.updateCategory(id, update)
        if (!category) {
            res.documentNotFound(new Error('Ангилал олдсонгүй'))
            return
        }
        res.respondWithData(category)
    } catch (error) {
        logger.error(error)
        res.internalError(error as Error)
    }
}

export const deleteCategory = async (req: Request, res: Response): Promise<void> => {
    try {
        const result = await CategoryService.deleteCategory(new Types.ObjectId(req.params.id))
        if (!result.deleted) {
            res.badRequest(new Error(result.reason))
            return
        }
        res.respondWithData({ status: 'success' })
    } catch (error) {
        logger.error(error)
        res.internalError(error as Error)
    }
}
