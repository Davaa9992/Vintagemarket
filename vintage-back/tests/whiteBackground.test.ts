import assert from 'assert'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs'
import os from 'os'
import path from 'path'
import { whiteVersion } from '../src/services/whiteBackground.service'
import { itemBox, onWhiteSquare, squareFor, toMask } from '../src/utils/whiteLayout'

describe('whiteVersion', () => {
    let dir: string
    let file: string
    beforeEach(() => {
        dir = mkdtempSync(path.join(os.tmpdir(), 'vm-white-'))
        file = path.join(dir, 'abc-radio.png')
        writeFileSync(file, 'original')
    })
    afterEach(() => rmSync(dir, { recursive: true, force: true }))

    it('saves a separate white JPG and keeps the original', async () => {
        const name = await whiteVersion(file, async () => Buffer.from('white'))
        assert.strictEqual(name, 'abc-radio-white.jpg')
        assert.strictEqual(readFileSync(path.join(dir, name), 'utf8'), 'white')
        assert.strictEqual(readFileSync(file, 'utf8'), 'original')
    })

    it('falls back to the original when the remover fails or finds nothing', async () => {
        assert.strictEqual(await whiteVersion(file, () => Promise.reject(new Error('boom'))), null)
        assert.strictEqual(await whiteVersion(file, async () => null), null)
        assert.ok(!existsSync(path.join(dir, 'abc-radio-white.jpg')))
    })

    it('falls back when it takes too long and writes nothing late', async () => {
        const slow = (): Promise<Buffer> => new Promise((r) => setTimeout(() => r(Buffer.from('late')), 60))
        assert.strictEqual(await whiteVersion(file, slow, 10), null)
        await new Promise((r) => setTimeout(r, 90))
        assert.ok(!existsSync(path.join(dir, 'abc-radio-white.jpg')))
    })

    it('processes one photo at a time', async () => {
        let running = 0
        let most = 0
        const work = async (): Promise<Buffer> => {
            most = Math.max(most, ++running)
            await new Promise((r) => setTimeout(r, 10))
            running--
            return Buffer.from('x')
        }
        await Promise.all([whiteVersion(file, work), whiteVersion(file, work), whiteVersion(file, work)])
        assert.strictEqual(most, 1)
    })

    it('skips animated formats', async () => {
        assert.strictEqual(await whiteVersion(path.join(dir, 'a.gif'), async () => Buffer.from('x')), null)
    })
})

describe('white square layout', () => {
    it('scales the mask and survives a flat one', () => {
        assert.deepStrictEqual([...toMask([0, 0.5, 1])], [0, 128, 255])
        assert.deepStrictEqual([...toMask([0.3, 0.3])], [0, 0])
    })

    it('finds the item and rejects empty or full masks', () => {
        const mask = new Uint8Array(100)
        for (const i of [33, 34, 43, 44, 53, 54]) mask[i] = 255
        assert.deepStrictEqual(itemBox(mask, 10, 10), { left: 3, top: 3, width: 2, height: 3 })
        assert.strictEqual(itemBox(new Uint8Array(100), 10, 10), null)
        assert.strictEqual(itemBox(new Uint8Array(100).fill(255), 10, 10), null)
    })

    it('centers the item on pure white', () => {
        assert.deepStrictEqual(squareFor({ left: 0, top: 0, width: 100, height: 50 }, 0.1), { side: 120, left: 10, top: 35 })
        const mask = new Uint8Array(16)
        mask[5] = 255
        const { data, side } = onWhiteSquare(new Uint8Array(48), mask, 4, { left: 1, top: 1, width: 1, height: 1 })
        assert.strictEqual(side, 1)
        assert.deepStrictEqual([...data], [0, 0, 0])
        const faded = onWhiteSquare(new Uint8Array(48), new Uint8Array(16), 4, { left: 0, top: 0, width: 2, height: 2 })
        assert.ok([...faded.data].every((v) => v === 255))
    })
})
