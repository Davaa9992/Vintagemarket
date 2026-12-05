/** Жишээ зарагчид (хувь хүмүүс), бараа. Front-end-ийн mock-data-тай ижил (зураг нь front-end-ийн /items/*.svg эсвэл /photos/*.jpg) */
import { IMeasurement, ProductDecade, ProductGrade } from '@root/interfaces'

/** Жишээ зарагч: энгийн бүртгэлтэй хэрэглэгч, байршилтай */
export interface SeedSeller {
    key: string
    full_name: string
    phone: string
    city: string
    district?: string
}

export const SEED_SELLERS: SeedSeller[] = [
    { key: 'ganbold', full_name: 'Д. Ганболд', phone: '99110001', city: 'Улаанбаатар', district: 'Сүхбаатар дүүрэг' },
    { key: 'oyun', full_name: 'Б. Оюун', phone: '99110002', city: 'Даланзадгад' },
    { key: 'munkh', full_name: 'Т. Мөнх', phone: '99110003', city: 'Улаанбаатар', district: 'Баянзүрх дүүрэг' },
    { key: 'saran', full_name: 'Э. Саран', phone: '99110004', city: 'Хархорин' }
]

export interface SeedProduct {
    slug: string
    name: string
    category: string
    era: string
    decade: ProductDecade
    price: number
    grade: ProductGrade
    /** SEED_SELLERS-ийн key */
    seller: string
    description?: string
    grade_note?: string
    size?: string
    material?: string
    color?: string
    measurements?: IMeasurement[]
}

const DEFAULT_DESC = 'Зарагч нөхцөл, хэмжээг шалгаж бичсэн. Нэмэлт зураг хэрэгтэй бол зарагчаас асуугаарай.'

const ROWS: [string, string, string, string, ProductDecade, number, ProductGrade, string][] = [
    ['deel', 'Ноосон дээл, торгон бүстэй', 'clothing', '1970-аад он', '70', 280000, 'A', 'ganbold'],
    ['chest', 'Будгаар чимсэн модон авдар', 'home', '1950-аад он', 'old', 1200000, 'B', 'oyun'],
    ['camera', 'Хуучин хальсан аппарат', 'electronics', '1970-аад он', '70', 185000, 'A', 'munkh'],
    ['bracelet', 'Мөнгөн бугуйвч, оюу шүрэнтэй', 'accessories', '1960-аад он', '60', 260000, 'A', 'ganbold'],
    ['snuff', 'Хаш хөөрөг, шүрэн таглаатай', 'antiques', 'XIX зууны сүүл', 'old', 650000, 'B', 'oyun'],
    ['record', 'Ардын дууны пянз', 'media', '1960-аад он', '60', 35000, 'C', 'munkh'],
    ['denim', 'Жинсэн хүрэм', 'clothing', '1990-ээд он', '90', 120000, 'A', 'ganbold'],
    ['chair', 'Хилэн түшлэгтэй сандал', 'home', '1970-аад он', '70', 380000, 'B', 'ganbold'],
    ['jug', 'Зэс домбо, гуулин бүстэй', 'antiques', 'XX зууны эх', 'old', 420000, 'B', 'oyun'],
    ['radio', 'Модон хайрцагтай радио', 'electronics', '1960-аад он', '60', 160000, 'C', 'munkh'],
    ['bag', 'Арьсан гар цүнх', 'accessories', '1980-аад он', '80', 145000, 'B', 'ganbold'],
    ['car', 'Тугалган тоглоом машин', 'toys', '1970-аад он', '70', 48000, 'C', 'saran'],
    ['stamps', 'Шуудангийн маркийн цомог', 'collectibles', '1960–80-аад он', '60', 95000, 'B', 'saran']
]

const DETAILS: Record<string, Partial<SeedProduct>> = {
    deel: {
        description:
            'Хар ногоон торгон бүстэй, тоосгон улаан ноосон дээл. Энгэр нь алтан шаргал утсаар хөвөөлсөн, гар оёдолтой. Дотор талдаа хөвөн доторлогоотой, намар болон хаврын улиралд өмсөхөд тохиромжтой.',
        grade_note: 'Урагдал, толбо, хорхойн идэлт байхгүй. Бүсний үзүүрт өнгө бага зэрэг гандсан. Худалдагч хими цэвэрлэгээнд оруулсан.',
        size: 'M · 48',
        material: 'Ноос, торго',
        color: 'Тоосгон улаан',
        measurements: [
            { label: 'Нийт урт', cm: 128 },
            { label: 'Мөрний өргөн', cm: 46 },
            { label: 'Цээж (хавтгайгаар)', cm: 54 },
            { label: 'Ханцуйн урт', cm: 62 }
        ]
    },
    chest: {
        description: 'Улаан суурьтай, алтан хээгээр будаж чимсэн модон авдар. Түгжээ нь бүтэн, дотор тал цэвэр.',
        material: 'Нарс мод, будаг',
        measurements: [
            { label: 'Өргөн', cm: 92 },
            { label: 'Гүн', cm: 48 },
            { label: 'Өндөр', cm: 56 }
        ]
    },
    camera: {
        description: 'Хальсан толин аппарат, Helios-44 линзтэй. Хөшиг, гэрэл хэмжигч ажиллаж байгаа.',
        material: 'Метал',
        measurements: [
            { label: 'Өргөн', cm: 15 },
            { label: 'Өндөр', cm: 10 }
        ]
    }
}

export const SEED_PRODUCTS: SeedProduct[] = ROWS.map(([slug, name, category, era, decade, price, grade, seller]) => ({
    slug,
    name,
    category,
    era,
    decade,
    price,
    grade,
    seller,
    description: DEFAULT_DESC,
    ...DETAILS[slug]
}))

/** Бодит зурагтай бараа (front-end-ийн public/photos/<slug>.jpg) */
export const PHOTO_SLUGS = ['chest', 'camera', 'denim', 'chair', 'radio']
