import * as nodemailer from 'nodemailer'

let transporter: nodemailer.Transporter | null = null

function getTransporter() {
  if (!transporter) {
    console.log('[Email] Initializing transporter with:', {
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT,
      user: process.env.SMTP_USER,
      passLength: process.env.SMTP_PASSWORD?.length,
      from: process.env.SMTP_FROM,
    })

    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_PORT === '465',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
    })
  }
  return transporter
}

interface SendEmailOptions {
  to: string
  subject: string
  text?: string
  html?: string
}

export async function sendEmail({ to, subject, text, html }: SendEmailOptions) {
  console.log('[Email] Attempting to send email to:', to, 'subject:', subject)
  try {
    const info = await getTransporter().sendMail({
      from: `"${process.env.SMTP_FROM_NAME || 'GMODLA'}" <${process.env.SMTP_FROM}>`,
      to,
      subject,
      text,
      html,
    })
    console.log('[Email] Email sent successfully:', info.messageId)
    return info
  } catch (error: any) {
    console.error('[Email] Error sending email:', error.message)
    console.error('[Email] Full error:', error)
    throw error
  }
}

export function sendVerificationEmail(email: string, url: string) {
  return sendEmail({
    to: email,
    subject: 'Подтвердите ваш email - GMODLA',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0a0a0a; color: #fafafa; margin: 0; padding: 40px 20px; }
            .container { max-width: 500px; margin: 0 auto; background: #171717; border-radius: 12px; padding: 40px; }
            h1 { margin: 0 0 20px; font-size: 24px; }
            p { color: #a1a1aa; line-height: 1.6; margin: 0 0 20px; }
            .button { display: inline-block; background: #fafafa; color: #0a0a0a; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; }
            .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #27272a; color: #71717a; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>Подтверждение email</h1>
            <p>Нажмите на кнопку ниже, чтобы подтвердить ваш email адрес:</p>
            <a href="${url}" class="button">Подтвердить email</a>
            <p class="footer">Если вы не регистрировались на GMODLA, просто проигнорируйте это письмо.</p>
          </div>
        </body>
      </html>
    `,
    text: `Подтвердите ваш email: ${url}`,
  })
}

export function sendOTPEmail(email: string, otp: string) {
  return sendEmail({
    to: email,
    subject: `${otp} - Код подтверждения GMODLA`,
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0a0a0a; color: #fafafa; margin: 0; padding: 40px 20px; }
            .container { max-width: 500px; margin: 0 auto; background: #171717; border-radius: 12px; padding: 40px; }
            h1 { margin: 0 0 20px; font-size: 24px; }
            p { color: #a1a1aa; line-height: 1.6; margin: 0 0 20px; }
            .code { font-size: 36px; font-weight: bold; letter-spacing: 8px; background: #27272a; padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0; }
            .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #27272a; color: #71717a; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>Код подтверждения</h1>
            <p>Используйте этот код для входа в админ-панель GMODLA:</p>
            <div class="code">${otp}</div>
            <p>Код действителен 5 минут.</p>
            <p class="footer">Если вы не запрашивали код, проигнорируйте это письмо или свяжитесь с поддержкой.</p>
          </div>
        </body>
      </html>
    `,
    text: `Ваш код подтверждения GMODLA: ${otp}`,
  })
}

export function sendPasswordResetEmail(email: string, url: string) {
  return sendEmail({
    to: email,
    subject: 'Сброс пароля - GMODLA',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0a0a0a; color: #fafafa; margin: 0; padding: 40px 20px; }
            .container { max-width: 500px; margin: 0 auto; background: #171717; border-radius: 12px; padding: 40px; }
            h1 { margin: 0 0 20px; font-size: 24px; }
            p { color: #a1a1aa; line-height: 1.6; margin: 0 0 20px; }
            .button { display: inline-block; background: #fafafa; color: #0a0a0a; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; }
            .warning { background: #27272a; padding: 16px; border-radius: 8px; border-left: 4px solid #f59e0b; margin: 20px 0; }
            .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #27272a; color: #71717a; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>Сброс пароля</h1>
            <p>Вы запросили сброс пароля для вашего аккаунта в админ-панели GMODLA.</p>
            <a href="${url}" class="button">Сбросить пароль</a>
            <div class="warning">
              <p style="margin: 0; color: #fafafa;">Ссылка действительна 1 час. Если вы не запрашивали сброс пароля, проигнорируйте это письмо.</p>
            </div>
            <p class="footer">По соображениям безопасности эта ссылка может быть использована только один раз.</p>
          </div>
        </body>
      </html>
    `,
    text: `Сбросить пароль GMODLA: ${url}`,
  })
}

