import { IProduct, ProductKind } from '@root/interfaces'

/** Хуучин барааны л талбарууд (дотоодын үйлдвэрлэл шинэ тул элэгдэл, он үегүй) */
export const VINTAGE_ONLY: (keyof IProduct)[] = ['grade', 'grade_note', 'decade', 'era']
/** Дотоодын үйлдвэрлэлийн л талбарууд */
export const LOCAL_ONLY: (keyof IProduct)[] = ['lead_days']

/**
 * Барааны төрлийг (ангиллаас тогтоосон) онооно, тухайн төрөлд хамаагүй талбаруудыг хасна.
 * set: хадгалах талбарууд, unset: өгөгдлийн сангаас устгах талбарууд
 */
export const splitByKind = (data: Partial<IProduct>, kind: ProductKind): { set: Partial<IProduct>; unset: (keyof IProduct)[] } => {
    const drop = kind === 'local' ? VINTAGE_ONLY : LOCAL_ONLY
    const set: Partial<IProduct> = { ...data, kind }
    for (const k of drop) delete set[k]
    return { set, unset: drop }
}
