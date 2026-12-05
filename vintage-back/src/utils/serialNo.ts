/** Хэрэглэгч, барааны давтагдахгүй дугаар: хэрэглэгч U-000123, бараа B-000045 */
export const SERIAL_PREFIX = { user: 'U', product: 'B' } as const

export const formatSerial = (prefix: string, n: number): string => `${prefix}-${String(n).padStart(6, '0')}`

/**
 * Хайлтын үгээс дугаар таних: "U-000123", "u123", "123" → 123 (өөр угтвартай бол null).
 * Цэвэр тоо 8 оронтой бол утасны дугаар гэж үзэж дугаар биш гэнэ.
 */
export function parseSerial(text: string, prefix: string): number | null {
    const m = /^([a-zа-я])?-?0*(\d{1,7})$/i.exec(String(text || '').trim())
    if (!m) return null
    if (m[1] && m[1].toUpperCase() !== prefix && !(prefix === 'B' && m[1].toUpperCase() === 'Б')) return null
    const n = parseInt(m[2], 10)
    return n > 0 ? n : null
}
