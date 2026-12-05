import { existsSync } from 'fs'
import { writeFile } from 'fs/promises'
import path from 'path'
import config from '@root/config'
import logger from '@root/loaders/logger'
import { itemBox, onWhiteSquare, toMask } from '../utils/whiteLayout'

/**
 * Барааны зургийн дэвсгэрийг энэ компьютер дээр (гадны API-гүй) арилгаж цагаан квадрат JPG болгоно.
 * Сан: onnxruntime-node (MIT), sharp (Apache-2.0). Загвар: U²-Net (Apache-2.0), models/u2net.onnx.
 * Сан эсвэл загвар суугаагүй бол алгасаж эх зургийг үлдээнэ.
 */

/** Файлын замаас бэлэн JPG. Бараа ялгаж чадаагүй бол null */
export type Whitener = (filePath: string) => Promise<Buffer | null>

const SIZE = 320
const MAX_SIDE = 1600
const MEAN = [0.485, 0.456, 0.406]
const STD = [0.229, 0.224, 0.225]

// Сан суугаагүй үед ч build хийгдэхээр нэрийг хувьсагчаар өгнө
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const load = async (name: string): Promise<any> => {
    const mod = await import(name)
    return mod.default ?? mod
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let session: Promise<any> | undefined

const localWhitener: Whitener = async (filePath) => {
    const sharp = await load('sharp')
    const ort = await load('onnxruntime-node')
    if (!session) {
        session = ort.InferenceSession.create(config.whiteBackground.model)
        // Ачаалж чадаагүй бол дараагийн удаа дахин оролдоно
        session.catch((): void => {
            session = undefined
        })
    }
    const net = await session

    const { data: rgb, info } = await sharp(filePath)
        .rotate() // утасны зургийн чиглэл (EXIF)
        .flatten({ background: '#ffffff' })
        .resize(MAX_SIDE, MAX_SIDE, { fit: 'inside', withoutEnlargement: true })
        .toColourspace('srgb')
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true })
    const { width, height } = info

    const small: Buffer = await sharp(rgb, { raw: { width, height, channels: 3 } })
        .resize(SIZE, SIZE, { fit: 'fill' })
        .raw()
        .toBuffer()
    let peak = 1
    for (const v of small) if (v > peak) peak = v
    const input = new Float32Array(3 * SIZE * SIZE)
    for (let i = 0; i < SIZE * SIZE; i++) {
        for (let c = 0; c < 3; c++) input[c * SIZE * SIZE + i] = (small[i * 3 + c] / peak - MEAN[c]) / STD[c]
    }
    const out = await net.run({ [net.inputNames[0]]: new ort.Tensor('float32', input, [1, 3, SIZE, SIZE]) })
    const raw = toMask(out[net.outputNames[0]].data)
    const mask: Buffer = await sharp(Buffer.from(raw), { raw: { width: SIZE, height: SIZE, channels: 1 } })
        .resize(width, height, { fit: 'fill', kernel: 'cubic' })
        .toColourspace('b-w')
        .raw()
        .toBuffer()

    const box = itemBox(mask, width, height)
    if (!box) return null
    const { data, side } = onWhiteSquare(rgb, mask, width, box)
    return sharp(data, { raw: { width: side, height: side, channels: 3 } })
        .jpeg({ quality: 88 })
        .toBuffer()
}

/** Нэг удаад нэг зураг (санах ой хэмнэнэ) */
let queue: Promise<unknown> = Promise.resolve()

const withTimeout = <T>(work: Promise<T>, ms: number): Promise<T> => {
    let timer: NodeJS.Timeout
    const limit = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${ms}мс-д амжсангүй`)), ms)
    })
    return Promise.race([work, limit]).finally(() => clearTimeout(timer))
}

/** Загвар суусан эсэх */
export const isReady = (): boolean => existsSync(config.whiteBackground.model)

/**
 * Цагаан дэвсгэртэй хувилбарыг эх файлын хажууд үүсгэж, нэрийг буцаана.
 * Алдаа гарсан, удсан, бараа ялгаж чадаагүй бол null: эх зургийг ашиглана. Эх файлыг хэзээ ч өөрчлөхгүй.
 */
export async function whiteVersion(filePath: string, whiten?: Whitener, timeoutMs = config.whiteBackground.timeoutMS): Promise<string | null> {
    if (!whiten && !isReady()) return null
    if (path.extname(filePath).toLowerCase() === '.gif') return null
    try {
        const run = queue.then(() => (whiten ?? localWhitener)(filePath))
        queue = run.catch((): void => undefined)
        const jpg = await withTimeout(run, timeoutMs)
        if (!jpg?.length) return null
        const name = `${path.parse(filePath).name}-white.jpg`
        await writeFile(path.join(path.dirname(filePath), name), jpg)
        return name
    } catch (error) {
        logger.info(`Цагаан дэвсгэр амжилтгүй, эх зургийг үлдээв: ${(error as Error).message}`)
        return null
    }
}
