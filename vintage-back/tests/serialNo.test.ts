import assert from 'assert'
import { formatSerial, parseSerial } from '../src/utils/serialNo'

describe('user and product numbers', () => {
    it('formats with a prefix and 6 digits', () => {
        assert.strictEqual(formatSerial('U', 123), 'U-000123')
        assert.strictEqual(formatSerial('B', 1234567), 'B-1234567')
    })

    it('recognises a number typed in search', () => {
        assert.strictEqual(parseSerial('U-000123', 'U'), 123)
        assert.strictEqual(parseSerial('u123', 'U'), 123)
        assert.strictEqual(parseSerial(' 45 ', 'B'), 45)
        assert.strictEqual(parseSerial('Б-000045', 'B'), 45)
    })

    it('ignores other prefixes, phone numbers, zero and words', () => {
        assert.strictEqual(parseSerial('B-000045', 'U'), null)
        assert.strictEqual(parseSerial('99112233', 'U'), null)
        assert.strictEqual(parseSerial('U-000000', 'U'), null)
        assert.strictEqual(parseSerial('радио', 'B'), null)
        assert.strictEqual(parseSerial('', 'B'), null)
    })
})
