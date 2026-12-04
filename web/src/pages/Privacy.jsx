import { Card } from '../components/ui'
import { useT } from '../lang'

// Коротко и честно: что храним, зачем и как удалить. Меняешь, что хранится в базе, — обнови и этот текст.
const T = {
  ru: {
    title: 'Конфиденциальность',
    intro: 'CS2 Form — неофициальный сайт, не связан с FACEIT. Здесь коротко о том, какие данные мы храним.',
    sections: [
      {
        title: 'Что мы храним',
        items: [
          'Почту и пароль — только если ты зарегистрировался. Пароль хранится в виде хеша bcrypt: даже мы не видим сам пароль.',
          'Ник на FACEIT, который ты указал, и список твоих друзей.',
          'Историю ELO игроков, чьи профили открывали или за которыми следят. Это публичные данные FACEIT.',
          'Коды из писем (подтверждение почты, сброс пароля) — в виде хеша, они действуют от 1 до 24 часов.',
        ],
      },
      {
        title: 'Что мы не делаем',
        items: [
          'Не продаём и не передаём данные никому.',
          'Не ставим рекламных трекеров и сторонней аналитики.',
          'Не пишем писем, кроме нужных для аккаунта: подтверждение почты, сброс и смена пароля.',
        ],
      },
      {
        title: 'Кто ещё участвует',
        items: [
          'Статистика игроков — из официального FACEIT Data API.',
          'Письма отправляет сервис Brevo: он получает только адрес и текст письма.',
          'Сервер находится в Hetzner (Финляндия, ЕС). Шрифты загружаются с Google Fonts.',
          'Токен входа хранится в твоём браузере (localStorage), cookie для слежки мы не используем.',
        ],
      },
      {
        title: 'Как удалить данные',
        items: [
          'Настройки → «Удалить аккаунт». Почта, пароль и список друзей удаляются сразу; из ночных резервных копий — в течение 14 дней.',
        ],
      },
    ],
  },
  en: {
    title: 'Privacy',
    intro: 'CS2 Form is an unofficial site, not affiliated with FACEIT. Here\'s a short summary of what data we store.',
    sections: [
      {
        title: 'What we store',
        items: [
          'Your email and password — only if you signed up. The password is stored as a bcrypt hash: even we can\'t see the password itself.',
          'The FACEIT nickname you entered and your friends list.',
          'ELO history of players whose profiles were opened or who are being tracked. This is public FACEIT data.',
          'Codes from emails (email verification, password reset) — stored as a hash, valid for 1 to 24 hours.',
        ],
      },
      {
        title: 'What we don\'t do',
        items: [
          'We don\'t sell or share data with anyone.',
          'We don\'t use ad trackers or third-party analytics.',
          'We don\'t send emails other than those needed for your account: email verification, password reset and password change.',
        ],
      },
      {
        title: 'Who else is involved',
        items: [
          'Player stats come from the official FACEIT Data API.',
          'Emails are sent by Brevo: it only receives the address and the email text.',
          'The server is hosted by Hetzner (Finland, EU). Fonts are loaded from Google Fonts.',
          'Your login token is stored in your browser (localStorage); we don\'t use tracking cookies.',
        ],
      },
      {
        title: 'How to delete your data',
        items: [
          'Settings → "Delete account". Your email, password and friends list are deleted immediately; from nightly backups — within 14 days.',
        ],
      },
    ],
  },
}

export default function Privacy() {
  const t = useT(T)
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl font-extrabold tracking-tight">{t.title}</h1>
        <p className="text-muted">
          {t.intro}
        </p>
      </div>
      {t.sections.map(s => (
        <Card key={s.title} className="flex flex-col gap-3 p-7">
          <h2 className="font-display text-xl font-bold">{s.title}</h2>
          <ul className="flex list-disc flex-col gap-2 pl-5 text-soft">
            {s.items.map(i => <li key={i}>{i}</li>)}
          </ul>
        </Card>
      ))}
    </div>
  )
}
