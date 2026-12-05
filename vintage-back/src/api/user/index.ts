import { Router } from 'express'
import AsyncHandler from 'express-async-handler'
import { signUp, signUpCode, login, logout, info, updateProfile, changePassword, resetCode, resetPassword } from './user.controller'
import { authLimiter, passwordMiddleware, phoneMiddleware, signupMiddleware, userAuth } from '@root/middlewares'

const router = Router()

// Бүртгэл: эхлээд код авна (бүх талбарыг шалгана), дараа нь кодтой нь бүртгүүлнэ
router.post('/sign_up/code', authLimiter, signupMiddleware, AsyncHandler(signUpCode))
router.post('/sign_up', authLimiter, signupMiddleware, AsyncHandler(signUp))
// Нууц үг сэргээх: утсанд код → код + шинэ нууц үг
router.post('/password/code', authLimiter, phoneMiddleware, AsyncHandler(resetCode))
router.post('/password/reset', authLimiter, phoneMiddleware, passwordMiddleware, AsyncHandler(resetPassword))
router.post('/login', authLimiter, AsyncHandler(login))
router.post('/logout', AsyncHandler(logout))
router.get('/info', userAuth, AsyncHandler(info))
router.patch('/profile', userAuth, AsyncHandler(updateProfile))
router.patch('/password', userAuth, passwordMiddleware, AsyncHandler(changePassword))

export default router
