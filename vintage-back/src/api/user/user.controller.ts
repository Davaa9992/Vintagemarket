import { Request, Response, CookieOptions } from 'express'
import config from '@root/config'
import logger from '@root/loaders/logger'
import { OtpError, OtpService, UserService } from '@root/services'

const cookieOptions = (): CookieOptions => ({
    httpOnly: true,
    secure: config.cookie.secure,
    sameSite: config.cookie.secure ? 'none' : 'lax',
    maxAge: config.cookie.maxAgeMS
})

/** Утас, и-мэйл бүртгэлгүй эсэх. Бүртгэлтэй бол алдааны мессеж */
const takenError = async (phone: string, email: string): Promise<string | null> => {
    if (await UserService.existsByPhone(phone)) return 'Энэ утасны дугаар бүртгэлтэй байна'
    if (await UserService.existsByEmail(email)) return 'Энэ и-мэйл хаяг бүртгэлтэй байна'
    return null
}

/** OtpError-ийг хэрэглэгчид, бусдыг 500 болгоно */
const otpFailed = (res: Response, error: unknown): void => {
    if (error instanceof OtpError) {
        res.respondWithError(error, error.statusCode)
        return
    }
    logger.error(error)
    res.respondWithError(new Error('SMS илгээж чадсангүй. Түр хүлээгээд дахин оролдоно уу'), 502)
}

/** Бүртгүүлэх өмнө утсанд код илгээнэ */
export const signUpCode = async (req: Request, res: Response): Promise<void> => {
    const { email, phone } = req.body
    const taken = await takenError(phone, email)
    if (taken) {
        res.badRequest(new Error(taken))
        return
    }
    try {
        await OtpService.send(phone, 'signup')
        res.respondWithData({ status: 'success' })
    } catch (error) {
        otpFailed(res, error)
    }
}

export const signUp = async (req: Request, res: Response): Promise<void> => {
    try {
        const { email, password, full_name, phone, code } = req.body
        const taken = await takenError(phone, email)
        if (taken) {
            res.badRequest(new Error(taken))
            return
        }
        try {
            await OtpService.verify(phone, 'signup', code)
        } catch (error) {
            otpFailed(res, error)
            return
        }
        const user = await UserService.createUser({
            phone,
            email,
            pass_hash: String(password),
            full_name: String(full_name).trim()
        })
        const token = user.generateAuthToken()
        res.cookie('token', token, cookieOptions())
        res.respondWithData({ status: 'success', token, user: await UserService.getMe(user._id) })
    } catch (error) {
        if ((error as { code?: number }).code === 11000) {
            res.badRequest(new Error('Энэ утас эсвэл и-мэйл хаяг бүртгэлтэй байна'))
            return
        }
        logger.error(error)
        res.internalError(error as Error)
    }
}

export const login = async (req: Request, res: Response): Promise<void> => {
    try {
        // login: утас эсвэл имэйл (хуучин клиентэд phone/email талбар ч болно)
        const { login: id, phone, email, password } = req.body as Record<string, string | undefined>
        const loginId = id || phone || email
        if (!loginId || !password) {
            res.badRequest(new Error('Утас, нууц үгээ оруулна уу'))
            return
        }
        const user = await UserService.findForLogin(String(loginId))
        if (!user || !user.active) {
            res.badRequest(new Error('Утас эсвэл нууц үг буруу байна.'))
            return
        }
        if (user.blocked) {
            res.badRequest(new Error('Таны бүртгэл түр хаагдсан байна. Бидэнтэй холбогдоно уу.'))
            return
        }
        if (!(await user.checkPassword(String(password)))) {
            await UserService.registerFailedLogin(user._id)
            res.badRequest(new Error('Утас эсвэл нууц үг буруу байна.'))
            return
        }
        await UserService.registerSuccessfulLogin(user._id)
        const token = user.generateAuthToken()
        res.cookie('token', token, cookieOptions())
        res.respondWithData({ status: 'success', token, user: await UserService.getMe(user._id) })
    } catch (error) {
        logger.error(error)
        res.internalError(error as Error)
    }
}

export const logout = async (_req: Request, res: Response): Promise<void> => {
    res.clearCookie('token', { ...cookieOptions(), maxAge: undefined })
    res.respondWithData({ status: 'success' })
}

export const info = async (req: Request, res: Response): Promise<void> => {
    try {
        const me = await UserService.getMe(req.user._id)
        if (!me) {
            res.documentNotFound()
            return
        }
        res.respondWithData(me)
    } catch (error) {
        logger.error(error)
        res.internalError(error as Error)
    }
}

export const updateProfile = async (req: Request, res: Response): Promise<void> => {
    try {
        const { full_name, phone, city, district } = req.body || {}
        if (full_name !== undefined && !String(full_name).trim()) {
            res.badRequest(new Error('Овог нэрээ оруулна уу!'))
            return
        }
        await UserService.updateProfile(req.user._id, {
            full_name: full_name !== undefined ? String(full_name).trim() : undefined,
            phone: phone !== undefined ? String(phone).trim() : undefined,
            city: city !== undefined ? String(city).trim().slice(0, 60) : undefined,
            district: district !== undefined ? String(district).trim().slice(0, 60) : undefined
        })
        res.respondWithData(await UserService.getMe(req.user._id))
    } catch (error) {
        logger.error(error)
        res.internalError(error as Error)
    }
}

/** Нууц үг сэргээх код. Бүртгэлгүй дугаарт илгээхгүй */
export const resetCode = async (req: Request, res: Response): Promise<void> => {
    const { phone } = req.body
    if (!(await UserService.existsByPhone(phone))) {
        res.badRequest(new Error('Энэ дугаараар бүртгэл олдсонгүй'))
        return
    }
    try {
        await OtpService.send(phone, 'reset')
        res.respondWithData({ status: 'success' })
    } catch (error) {
        otpFailed(res, error)
    }
}

/** Код зөв бол шинэ нууц үг тавьж нэвтрүүлнэ */
export const resetPassword = async (req: Request, res: Response): Promise<void> => {
    const { phone, code, newPassword } = req.body
    const user = await UserService.findForLogin(phone)
    if (!user) {
        res.badRequest(new Error('Энэ дугаараар бүртгэл олдсонгүй'))
        return
    }
    try {
        await OtpService.verify(phone, 'reset', code)
    } catch (error) {
        otpFailed(res, error)
        return
    }
    try {
        await UserService.changePassword(user._id, String(newPassword))
        if (user.blocked || !user.active) {
            res.respondWithData({ status: 'success' })
            return
        }
        await UserService.registerSuccessfulLogin(user._id)
        const token = user.generateAuthToken()
        res.cookie('token', token, cookieOptions())
        res.respondWithData({ status: 'success', token })
    } catch (error) {
        logger.error(error)
        res.internalError(error as Error)
    }
}

export const changePassword = async (req: Request, res: Response): Promise<void> => {
    try {
        const { oldPassword, newPassword } = req.body
        const user = await UserService.findForLogin(req.user.phone)
        if (!(await user.checkPassword(String(oldPassword || '')))) {
            res.badRequest(new Error('Хуучин нууц үг буруу байна'))
            return
        }
        await UserService.changePassword(req.user._id, String(newPassword))
        res.respondWithData({ status: 'success' })
    } catch (error) {
        logger.error(error)
        res.internalError(error as Error)
    }
}
