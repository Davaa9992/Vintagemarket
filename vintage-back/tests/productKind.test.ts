import assert from 'assert'
import { splitByKind } from '../src/utils/productKind'

describe('splitByKind', () => {
    const data = { name: 'Эсгий гутал', price: 85000, grade: 'A' as const, grade_note: 'шинэ', decade: '70' as const, era: '1970', lead_days: 7 }

    it('drops wear grade and era fields from local items (always new)', () => {
        const { set, unset } = splitByKind(data, 'local')
        assert.strictEqual(set.kind, 'local')
        assert.strictEqual(set.lead_days, 7)
        for (const k of ['grade', 'grade_note', 'decade', 'era'] as const) assert.ok(!(k in set), k)
        assert.deepStrictEqual(unset, ['grade', 'grade_note', 'decade', 'era'])
    })

    it('drops made-to-order lead time from vintage items', () => {
        const { set, unset } = splitByKind(data, 'vintage')
        assert.strictEqual(set.kind, 'vintage')
        assert.strictEqual(set.grade, 'A')
        assert.ok(!('lead_days' in set))
        assert.deepStrictEqual(unset, ['lead_days'])
    })
})
