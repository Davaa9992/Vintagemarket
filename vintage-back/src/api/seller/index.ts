import { Router } from 'express'
import AsyncHandler from 'express-async-handler'
import {
    createMyProduct,
    deleteMyProduct,
    getMyOrders,
    getMyProduct,
    getMyProducts,
    getMySummary,
    updateMyOrderStatus,
    updateMyProduct
} from './seller.controller'
import { uploadFile } from '../admin/upload/upload.controller'
import { paginate, productMiddleware, sellerAuth, sellerOrderStatusMiddleware, validateIds } from '@root/middlewares'

// /seller — хувь хүний зарах хэсэг. Нэвтэрсэн ямар ч хэрэглэгч бараагаа шууд зарна
const router = Router()

router.get('/summary', sellerAuth, AsyncHandler(getMySummary))

router.get('/product', sellerAuth, paginate, AsyncHandler(getMyProducts))
router.get('/product/:id', sellerAuth, validateIds('id'), AsyncHandler(getMyProduct))
router.post('/product', sellerAuth, productMiddleware, AsyncHandler(createMyProduct))
router.patch('/product/:id', sellerAuth, validateIds('id'), productMiddleware, AsyncHandler(updateMyProduct))
router.delete('/product/:id', sellerAuth, validateIds('id'), AsyncHandler(deleteMyProduct))

router.get('/order', sellerAuth, paginate, AsyncHandler(getMyOrders))
router.patch('/order/:id/status', sellerAuth, validateIds('id'), sellerOrderStatusMiddleware, AsyncHandler(updateMyOrderStatus))

// Барааны зураг: POST /seller/upload/image?name=jacket.jpg (body: файлын агуулга)
router.post('/upload/image', sellerAuth, AsyncHandler(uploadFile('images')))

export default router
