import 'server-only'
import nodemailer from 'nodemailer'

export async function sendVerificationCode(email: string, username: string, code: string): Promise<'sent' | 'development'> {
  const user = process.env.GMAIL_USER
  const password = process.env.GMAIL_APP_PASSWORD
  if (!user || !password) {
    if (process.env.NODE_ENV !== 'production') {
      console.info(`\n[where is my staff?] ЛОКАЛЬНЫЙ ТЕСТОВЫЙ РЕЖИМ: код для ${email}: ${code}\n`)
      return 'development'
    }
    throw new Error('Gmail SMTP не настроен. Укажите GMAIL_USER и GMAIL_APP_PASSWORD.')
  }
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user, pass: password.replace(/\s+/g, '') },
  })
  await transporter.sendMail({
    from: `where is my staff? <${user}>`,
    to: email,
    subject: 'Код подтверждения where is my staff?',
    text: `Здравствуйте, ${username}!\n\nВаш код подтверждения: ${code}\nКод действует 10 минут. Если вы не регистрировались на where is my staff?, проигнорируйте это письмо.`,
    html: `<div style="font-family:Arial,sans-serif;line-height:1.6"><h2>Подтверждение email</h2><p>Здравствуйте, ${escapeHtml(username)}!</p><p>Введите этот код на сайте where is my staff?:</p><p style="font-size:28px;font-weight:bold;letter-spacing:8px">${code}</p><p>Код действует 10 минут.</p></div>`,
  })
  return 'sent'
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
}
