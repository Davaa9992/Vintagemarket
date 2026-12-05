/** Цагаан дэвсгэрийн цэвэр тооцоо (сангаас хамаарахгүй) */

export interface Box {
    left: number
    top: number
    width: number
    height: number
}

/** Загварын гаралтыг 0-255 маск болгоно (min-max) */
export function toMask(values: ArrayLike<number>): Uint8Array {
    let min = Infinity
    let max = -Infinity
    for (let i = 0; i < values.length; i++) {
        if (values[i] < min) min = values[i]
        if (values[i] > max) max = values[i]
    }
    const range = max - min
    const out = new Uint8Array(values.length)
    if (!(range > 0)) return out
    for (let i = 0; i < values.length; i++) out[i] = Math.round(((values[i] - min) / range) * 255)
    return out
}

/** Барааны хүрээ. Бараа олдоогүй (<1%) эсвэл бүх зургийг эзэлсэн (>98%) бол null: найдваргүй */
export function itemBox(mask: Uint8Array, width: number, height: number, threshold = 60): Box | null {
    let left = width
    let top = height
    let right = -1
    let bottom = -1
    let count = 0
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            if (mask[y * width + x] < threshold) continue
            count++
            if (x < left) left = x
            if (x > right) right = x
            if (y < top) top = y
            if (y > bottom) bottom = y
        }
    }
    const share = count / (width * height)
    if (share < 0.01 || share > 0.98) return null
    return { left, top, width: right - left + 1, height: bottom - top + 1 }
}

/** Барааг тойруулсан зайтай квадратын тал, дотор нь голлуулах байрлал */
export function squareFor(box: Box, padding = 0.08): { side: number; left: number; top: number } {
    const side = Math.round(Math.max(box.width, box.height) * (1 + padding * 2))
    return { side, left: Math.floor((side - box.width) / 2), top: Math.floor((side - box.height) / 2) }
}

/** RGB зургийг маскаар цэвэр цагаан квадрат дээр буулгана */
export function onWhiteSquare(rgb: Uint8Array, mask: Uint8Array, width: number, box: Box): { data: Buffer; side: number } {
    const { side, left, top } = squareFor(box)
    const data = Buffer.alloc(side * side * 3, 255)
    for (let y = 0; y < box.height; y++) {
        for (let x = 0; x < box.width; x++) {
            const src = (box.top + y) * width + box.left + x
            const a = mask[src] / 255
            const dst = ((top + y) * side + left + x) * 3
            for (let c = 0; c < 3; c++) data[dst + c] = Math.round(rgb[src * 3 + c] * a + 255 * (1 - a))
        }
    }
    return { data, side }
}
