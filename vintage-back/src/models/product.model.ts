import mongoose, { Schema } from 'mongoose'
import { nextNumber } from './counter.model'
import { IProduct, PRODUCT_DECADES, PRODUCT_GRADES, PRODUCT_KINDS, PRODUCT_STATUSES, MAX_LEAD_DAYS } from '@root/interfaces'

const measurementSchema = new Schema(
    {
        label: { type: String, required: true, trim: true },
        cm: { type: Number, required: true, min: 0 }
    },
    { _id: false }
)

const schema = new Schema<IProduct>(
    {
        seller_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        number: { type: Number },
        seller_name: { type: String, required: true, trim: true },
        city: { type: String, trim: true },
        district: { type: String, trim: true },
        name: { type: String, required: true, trim: true },
        slug: { type: String, required: true, trim: true },
        description: { type: String, trim: true },
        category_id: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
        kind: { type: String, enum: PRODUCT_KINDS, default: 'vintage' },
        lead_days: { type: Number, min: 0, max: MAX_LEAD_DAYS },
        price: { type: Number, required: true, min: 0 },
        size: { type: String, trim: true },
        brand: { type: String, trim: true },
        material: { type: String, trim: true },
        color: { type: String, trim: true },
        era: { type: String, trim: true },
        decade: { type: String, enum: PRODUCT_DECADES },
        // Дотоодын бараанд зэрэглэл байхгүй. Хуучин бараанд анхдагч B-г ProductService онооно
        grade: { type: String, enum: PRODUCT_GRADES },
        grade_note: { type: String, trim: true },
        measurements: { type: [measurementSchema], default: [] },
        images: { type: [String], default: [] },
        quantity: { type: Number, default: 1, min: 0 },
        status: { type: String, enum: PRODUCT_STATUSES, default: 'available' },
        published: { type: Number, enum: [0, 1], default: 1 }
    },
    { timestamps: true }
)

schema.index({ slug: 1 }, { unique: true })
schema.index({ category_id: 1, published: 1, createdAt: -1 })
schema.index({ seller_id: 1, createdAt: -1 })
schema.index({ status: 1 })
schema.index({ kind: 1, published: 1, createdAt: -1 })
schema.index({ grade: 1, decade: 1 })
schema.index({ number: 1 }, { unique: true, partialFilterExpression: { number: { $type: 'number' } } })

schema.pre('save', async function () {
    if (this.isNew && !this.number) this.number = await nextNumber('product')
})

export default mongoose.primary.model<IProduct>('Product', schema, 'products')
