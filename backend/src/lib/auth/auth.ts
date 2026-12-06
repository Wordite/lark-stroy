import { PrismaPg } from '@prisma/adapter-pg'
import { betterAuth, APIError } from 'better-auth'
import { prismaAdapter } from 'better-auth/adapters/prisma'
import { admin, createAccessControl, twoFactor, customSession } from 'better-auth/plugins'
import { PrismaClient } from '../../../generated/prisma/client'
import { sendVerificationEmail, sendOTPEmail, sendPasswordResetEmail } from '../email'
import {
  PERMISSIONS,
  USER_PERMISSIONS,
  MANAGER_PERMISSIONS,
  ADMIN_PERMISSIONS,
} from '../../app/constants'

const OTP_COOLDOWN_SECONDS = 120

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
})

export { prisma }

const ac = createAccessControl(PERMISSIONS)

const userRole = ac.newRole(USER_PERMISSIONS)
const managerRole = ac.newRole(MANAGER_PERMISSIONS)
const adminRole = ac.newRole(ADMIN_PERMISSIONS)

export type UserRole = 'user' | 'manager' | 'admin'

const database = prismaAdapter(prisma, { provider: 'postgresql' })

const trustedOrigins = [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://localhost:5174',
  process.env.FRONTEND_URL,
  process.env.ADMIN_URL,
].filter(Boolean) as string[]

export const authAdmin = betterAuth({
  url: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  basePath: '/api/auth/admin',
  database,
  advanced: { cookiePrefix: 'lark-stroy-admin' },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    disableSignUp: true,
    sendResetPassword: async ({ user, url }) => {
      void sendPasswordResetEmail(user.email, url)
    },
    resetPasswordTokenExpiresIn: 3600,
  },
  emailVerification: {
    sendVerificationEmail: async ({ user, url }) => {
      const adminUrl = process.env.ADMIN_URL
      if (adminUrl) {
        const urlObj = new URL(url)
        urlObj.searchParams.set('callbackURL', adminUrl + '/')
        url = urlObj.toString()
      }
      void sendVerificationEmail(user.email, url)
    },
    sendOnSignUp: false,
  },
  rateLimit: {
    window: 60,
    max: 100,
    customRules: {
      '/sign-in/email': { window: 60, max: 10 },
      '/request-password-reset': { window: 300, max: 3 },
      '/send-verification-email': { window: 300, max: 3 },
      '/two-factor/send-otp': { window: 120, max: 3 },
    },
  },
  trustedOrigins,
  plugins: [
    twoFactor({
      issuer: 'Lark-Stroy Admin',
      skipVerificationOnEnable: true,
      otpOptions: {
        async sendOTP({ user, otp }) {
          const dbUser = await prisma.user.findUnique({
            where: { id: user.id },
            select: { lastOtpSentAt: true },
          })

          if (dbUser?.lastOtpSentAt) {
            const elapsed = (Date.now() - dbUser.lastOtpSentAt.getTime()) / 1000
            if (elapsed < OTP_COOLDOWN_SECONDS) {
              const remaining = Math.ceil(OTP_COOLDOWN_SECONDS - elapsed)
              throw new APIError('TOO_MANY_REQUESTS', {
                message: `Подождите ${remaining} секунд перед повторной отправкой кода`,
              })
            }
          }

          await prisma.user.update({
            where: { id: user.id },
            data: { lastOtpSentAt: new Date() },
          })

          void sendOTPEmail(user.email, otp)
        },
      },
    }),
    admin({
      ac,
      roles: { user: userRole, manager: managerRole, admin: adminRole },
      defaultRole: 'admin',
    }),
    customSession(async ({ user, session }) => {
      const { token, ipAddress, userAgent, ...safeSession } = session
      return { user, session: safeSession }
    }),
  ],
})

export const auth = authAdmin
