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
          'Если ты включил уведомления — адрес устройства для уведомлений (выдаёт браузер) и что мы уже сообщили, чтобы не повторяться. Выключишь уведомления — адрес удаляется.',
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
          'Уведомления доставляет сервис твоего браузера (Google, Mozilla, Apple или Microsoft). Текст уведомления зашифрован: сервис его не видит.',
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
          'If you turn on notifications: your device\'s notification address (given by the browser) and what we have already told you, so we don\'t repeat ourselves. Turn notifications off and the address is deleted.',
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
          'Notifications are delivered by your browser\'s push service (Google, Mozilla, Apple or Microsoft). The text is encrypted, so the service cannot read it.',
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
  uz: {
    title: 'Maxfiylik',
    intro: "CS2 Form — norasmiy sayt, FACEIT bilan bog'liq emas. Bu yerda qanday ma'lumotlarni saqlashimiz haqida qisqacha.",
    sections: [
      {
        title: 'Nimalarni saqlaymiz',
        items: [
          "Pochta va parol — faqat ro'yxatdan o'tgan bo'lsang. Parol bcrypt xeshi ko'rinishida saqlanadi: hatto biz ham parolning o'zini ko'rmaymiz.",
          "Sen kiritgan FACEIT nik va do'stlaring ro'yxati.",
          "Profillari ochilgan yoki kuzatilayotgan o'yinchilarning ELO tarixi. Bu FACEIT'ning ochiq ma'lumotlari.",
          "Xatlardagi kodlar (pochtani tasdiqlash, parolni tiklash) — xesh ko'rinishida, ular 1 soatdan 24 soatgacha amal qiladi.",
          'Bildirishnomalarni yoqsangiz — qurilmaning bildirishnoma manzili (uni brauzer beradi) va takrorlamaslik uchun nima haqida xabar berganimiz. Bildirishnomalarni o\'chirsangiz, manzil o\'chiriladi.',
        ],
      },
      {
        title: 'Nimalarni qilmaymiz',
        items: [
          "Ma'lumotlarni hech kimga sotmaymiz va bermaymiz.",
          "Reklama trekerlari va uchinchi tomon analitikasini o'rnatmaymiz.",
          "Akkaunt uchun keraklilaridan boshqa xat yozmaymiz: pochtani tasdiqlash, parolni tiklash va o'zgartirish.",
        ],
      },
      {
        title: 'Yana kimlar ishtirok etadi',
        items: [
          "O'yinchilar statistikasi — rasmiy FACEIT Data API'dan.",
          'Xatlarni Brevo servisi yuboradi: u faqat manzil va xat matnini oladi.',
          "Server Hetzner'da joylashgan (Finlyandiya, YeI). Shriftlar Google Fonts'dan yuklanadi.",
          'Kirish tokeni brauzeringda (localStorage) saqlanadi, kuzatish uchun cookie ishlatmaymiz.',
          'Bildirishnomalarni brauzeringiz xizmati (Google, Mozilla, Apple yoki Microsoft) yetkazadi. Matn shifrlangan: xizmat uni ko\'rmaydi.',
        ],
      },
      {
        title: "Ma'lumotlarni qanday o'chirish mumkin",
        items: [
          "Sozlamalar → «Akkauntni o'chirish». Pochta, parol va do'stlar ro'yxati darhol o'chiriladi; tungi zaxira nusxalardan — 14 kun ichida.",
        ],
      },
    ],
  },
  uk: {
    title: 'Конфіденційність',
    intro: 'CS2 Form — неофіційний сайт, не пов’язаний із FACEIT. Тут коротко про те, які дані ми зберігаємо.',
    sections: [
      {
        title: 'Що ми зберігаємо',
        items: [
          'Пошту й пароль — лише якщо ти зареєструвався. Пароль зберігається у вигляді хешу bcrypt: навіть ми не бачимо сам пароль.',
          'Нік на FACEIT, який ти вказав, і список твоїх друзів.',
          'Історію ELO гравців, чиї профілі відкривали або за якими стежать. Це публічні дані FACEIT.',
          'Коди з листів (підтвердження пошти, скидання пароля) — у вигляді хешу, вони діють від 1 до 24 годин.',
          'Якщо ти ввімкнув сповіщення — адресу пристрою для сповіщень (її видає браузер) і що ми вже повідомили, щоб не повторюватися. Вимкнеш сповіщення — адресу буде видалено.',
        ],
      },
      {
        title: 'Чого ми не робимо',
        items: [
          'Не продаємо й нікому не передаємо дані.',
          'Не ставимо рекламних трекерів і сторонньої аналітики.',
          'Не надсилаємо листів, крім потрібних для акаунта: підтвердження пошти, скидання й зміна пароля.',
        ],
      },
      {
        title: 'Хто ще бере участь',
        items: [
          'Статистика гравців — з офіційного FACEIT Data API.',
          'Листи надсилає сервіс Brevo: він отримує лише адресу й текст листа.',
          'Сервер розміщено в Hetzner (Фінляндія, ЄС). Шрифти завантажуються з Google Fonts.',
          'Токен входу зберігається у твоєму браузері (localStorage), cookie для стеження ми не використовуємо.',
          'Сповіщення доставляє сервіс твого браузера (Google, Mozilla, Apple або Microsoft). Текст сповіщення зашифровано: сервіс його не бачить.',
        ],
      },
      {
        title: 'Як видалити дані',
        items: [
          'Налаштування → «Видалити акаунт». Пошта, пароль і список друзів видаляються одразу; з нічних резервних копій — протягом 14 днів.',
        ],
      },
    ],
  },
  pt: {
    title: 'Privacidade',
    intro: 'O CS2 Form é um site não oficial, sem vínculo com o FACEIT. Aqui vai um resumo de quais dados a gente guarda.',
    sections: [
      {
        title: 'O que guardamos',
        items: [
          'Seu e-mail e senha — só se você se cadastrou. A senha é guardada como hash bcrypt: nem nós conseguimos ver a senha em si.',
          'O nick do FACEIT que você informou e sua lista de amigos.',
          'Histórico de ELO dos jogadores cujos perfis foram abertos ou que estão sendo acompanhados. São dados públicos do FACEIT.',
          'Códigos dos e-mails (confirmação de e-mail, redefinição de senha) — guardados como hash, válidos de 1 a 24 horas.',
          'Se você ativar as notificações: o endereço de notificações do seu dispositivo (fornecido pelo navegador) e o que já avisamos, para não repetir. Desative as notificações e o endereço é apagado.',
        ],
      },
      {
        title: 'O que não fazemos',
        items: [
          'Não vendemos nem repassamos dados para ninguém.',
          'Não usamos rastreadores de anúncios nem análises de terceiros.',
          'Não enviamos e-mails além dos necessários para a sua conta: confirmação de e-mail, redefinição e alteração de senha.',
        ],
      },
      {
        title: 'Quem mais participa',
        items: [
          'As estatísticas dos jogadores vêm da API oficial FACEIT Data API.',
          'Os e-mails são enviados pelo serviço Brevo: ele recebe só o endereço e o texto do e-mail.',
          'O servidor fica na Hetzner (Finlândia, UE). As fontes são carregadas do Google Fonts.',
          'Seu token de login fica guardado no seu navegador (localStorage); não usamos cookies de rastreamento.',
          'As notificações são entregues pelo serviço do seu navegador (Google, Mozilla, Apple ou Microsoft). O texto é criptografado: o serviço não consegue lê-lo.',
        ],
      },
      {
        title: 'Como excluir seus dados',
        items: [
          'Configurações → “Excluir conta”. Seu e-mail, senha e lista de amigos são excluídos na hora; dos backups noturnos — em até 14 dias.',
        ],
      },
    ],
  },
  es: {
    title: 'Privacidad',
    intro: 'CS2 Form es un sitio no oficial, sin relación con FACEIT. Aquí tienes un resumen de qué datos guardamos.',
    sections: [
      {
        title: 'Qué guardamos',
        items: [
          'Tu email y tu contraseña — solo si te registraste. La contraseña se guarda como hash bcrypt: ni siquiera nosotros podemos ver la contraseña.',
          'El nick de FACEIT que indicaste y tu lista de amigos.',
          'El historial de ELO de los jugadores cuyos perfiles se han abierto o que se están siguiendo. Son datos públicos de FACEIT.',
          'Los códigos de los correos (confirmación de email, restablecimiento de contraseña) — guardados como hash, válidos de 1 a 24 horas.',
          'Si activas las notificaciones: la dirección de notificaciones de tu dispositivo (la da el navegador) y lo que ya te hemos avisado, para no repetirnos. Si las desactivas, la dirección se borra.',
        ],
      },
      {
        title: 'Qué no hacemos',
        items: [
          'No vendemos ni compartimos datos con nadie.',
          'No usamos rastreadores publicitarios ni analítica de terceros.',
          'No enviamos correos aparte de los necesarios para tu cuenta: confirmación de email, restablecimiento y cambio de contraseña.',
        ],
      },
      {
        title: 'Quién más participa',
        items: [
          'Las estadísticas de los jugadores vienen de la API oficial FACEIT Data API.',
          'Los correos los envía el servicio Brevo: solo recibe la dirección y el texto del correo.',
          'El servidor está alojado en Hetzner (Finlandia, UE). Las fuentes se cargan desde Google Fonts.',
          'Tu token de sesión se guarda en tu navegador (localStorage); no usamos cookies de rastreo.',
          'Las notificaciones las entrega el servicio de tu navegador (Google, Mozilla, Apple o Microsoft). El texto va cifrado: el servicio no puede leerlo.',
        ],
      },
      {
        title: 'Cómo borrar tus datos',
        items: [
          'Ajustes → «Eliminar cuenta». Tu email, tu contraseña y tu lista de amigos se borran al instante; de las copias de seguridad nocturnas — en un plazo de 14 días.',
        ],
      },
    ],
  },
  de: {
    title: 'Datenschutz',
    intro: 'CS2 Form ist eine inoffizielle Seite und steht in keiner Verbindung zu FACEIT. Hier kurz, welche Daten wir speichern.',
    sections: [
      {
        title: 'Was wir speichern',
        items: [
          'Deine E-Mail und dein Passwort — nur wenn du dich registriert hast. Das Passwort wird als bcrypt-Hash gespeichert: Selbst wir sehen das Passwort nicht.',
          'Den FACEIT-Nickname, den du angegeben hast, und deine Freundesliste.',
          'Den ELO-Verlauf von Spielern, deren Profile aufgerufen wurden oder die verfolgt werden. Das sind öffentliche FACEIT-Daten.',
          'Codes aus E-Mails (E-Mail-Bestätigung, Passwort zurücksetzen) — als Hash gespeichert, 1 bis 24 Stunden gültig.',
          'Wenn du Benachrichtigungen einschaltest: die Benachrichtigungsadresse deines Geräts (vom Browser vergeben) und worüber wir dich schon informiert haben, damit nichts doppelt kommt. Schaltest du sie aus, wird die Adresse gelöscht.',
        ],
      },
      {
        title: 'Was wir nicht tun',
        items: [
          'Wir verkaufen keine Daten und geben sie an niemanden weiter.',
          'Wir nutzen keine Werbetracker und keine Analyse-Tools von Drittanbietern.',
          'Wir schicken keine E-Mails außer denen, die für deinen Account nötig sind: E-Mail-Bestätigung, Passwort zurücksetzen und Passwort ändern.',
        ],
      },
      {
        title: 'Wer noch beteiligt ist',
        items: [
          'Spielerstatistiken kommen aus der offiziellen FACEIT Data API.',
          'E-Mails verschickt der Dienst Brevo: Er erhält nur die Adresse und den Text der E-Mail.',
          'Der Server steht bei Hetzner (Finnland, EU). Schriftarten werden von Google Fonts geladen.',
          'Dein Login-Token wird in deinem Browser gespeichert (localStorage); Tracking-Cookies verwenden wir nicht.',
          'Benachrichtigungen stellt der Push-Dienst deines Browsers zu (Google, Mozilla, Apple oder Microsoft). Der Text ist verschlüsselt, der Dienst kann ihn nicht lesen.',
        ],
      },
      {
        title: 'So löschst du deine Daten',
        items: [
          'Einstellungen → „Account löschen“. E-Mail, Passwort und Freundesliste werden sofort gelöscht; aus den nächtlichen Backups — innerhalb von 14 Tagen.',
        ],
      },
    ],
  },
  pl: {
    title: 'Prywatność',
    intro: 'CS2 Form to nieoficjalna strona, niezwiązana z FACEIT. Tu krótko o tym, jakie dane przechowujemy.',
    sections: [
      {
        title: 'Co przechowujemy',
        items: [
          'E-mail i hasło — tylko jeśli się zarejestrowałeś. Hasło jest przechowywane jako hash bcrypt: nawet my nie widzimy samego hasła.',
          'Nick na FACEIT, który podałeś, i listę twoich znajomych.',
          'Historię ELO graczy, których profile otwierano lub których się śledzi. To publiczne dane FACEIT.',
          'Kody z maili (potwierdzenie e-maila, reset hasła) — jako hash, są ważne od 1 do 24 godzin.',
          'Jeśli włączysz powiadomienia: adres powiadomień twojego urządzenia (nadaje go przeglądarka) i to, o czym już cię powiadomiliśmy, żeby się nie powtarzać. Wyłączysz powiadomienia — adres zostanie usunięty.',
        ],
      },
      {
        title: 'Czego nie robimy',
        items: [
          'Nie sprzedajemy i nikomu nie przekazujemy danych.',
          'Nie używamy trackerów reklamowych ani zewnętrznej analityki.',
          'Nie wysyłamy maili poza tymi, które są potrzebne do konta: potwierdzenie e-maila, reset i zmiana hasła.',
        ],
      },
      {
        title: 'Kto jeszcze uczestniczy',
        items: [
          'Statystyki graczy — z oficjalnego FACEIT Data API.',
          'Maile wysyła serwis Brevo: otrzymuje tylko adres i treść wiadomości.',
          'Serwer znajduje się w Hetzner (Finlandia, UE). Czcionki są ładowane z Google Fonts.',
          'Token logowania jest przechowywany w twojej przeglądarce (localStorage), nie używamy cookies śledzących.',
          'Powiadomienia dostarcza usługa twojej przeglądarki (Google, Mozilla, Apple lub Microsoft). Treść jest zaszyfrowana: usługa jej nie widzi.',
        ],
      },
      {
        title: 'Jak usunąć dane',
        items: [
          'Ustawienia → „Usuń konto”. E-mail, hasło i lista znajomych są usuwane od razu; z nocnych kopii zapasowych — w ciągu 14 dni.',
        ],
      },
    ],
  },
  tr: {
    title: 'Gizlilik',
    intro: 'CS2 Form resmi olmayan bir sitedir, FACEIT ile bağlantısı yoktur. Burada hangi verileri sakladığımızı kısaca anlatıyoruz.',
    sections: [
      {
        title: 'Neleri saklıyoruz',
        items: [
          'E-posta ve şifren — sadece kayıt olduysan. Şifre bcrypt hash olarak saklanır: şifrenin kendisini biz bile göremeyiz.',
          'Girdiğin FACEIT nicki ve arkadaş listen.',
          'Profilleri açılan veya takip edilen oyuncuların ELO geçmişi. Bunlar FACEIT’in herkese açık verileridir.',
          'E-postalardaki kodlar (e-posta doğrulama, şifre sıfırlama) — hash olarak saklanır, 1 ila 24 saat geçerlidir.',
          'Bildirimleri açarsan: cihazının bildirim adresi (tarayıcı verir) ve tekrar etmemek için sana zaten neyi bildirdiğimiz. Bildirimleri kapatırsan adres silinir.',
        ],
      },
      {
        title: 'Neleri yapmıyoruz',
        items: [
          'Verileri kimseye satmıyor ve vermiyoruz.',
          'Reklam takipçileri ve üçüncü taraf analiz araçları kullanmıyoruz.',
          'Hesabın için gerekenler dışında e-posta göndermiyoruz: e-posta doğrulama, şifre sıfırlama ve şifre değişikliği.',
        ],
      },
      {
        title: 'Başka kimler dahil',
        items: [
          'Oyuncu istatistikleri resmi FACEIT Data API’den gelir.',
          'E-postaları Brevo servisi gönderir: yalnızca adresi ve e-posta metnini alır.',
          'Sunucu Hetzner’da bulunuyor (Finlandiya, AB). Yazı tipleri Google Fonts’tan yüklenir.',
          'Giriş token’ın tarayıcında (localStorage) saklanır; takip çerezleri kullanmıyoruz.',
          'Bildirimleri tarayıcının bildirim servisi (Google, Mozilla, Apple veya Microsoft) iletir. Metin şifrelidir: servis onu okuyamaz.',
        ],
      },
      {
        title: 'Verilerini nasıl silersin',
        items: [
          'Ayarlar → “Hesabı sil”. E-posta, şifre ve arkadaş listesi hemen silinir; gece alınan yedeklerden — 14 gün içinde.',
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
        <Card key={s.title} className="flex flex-col gap-3 p-5 sm:p-7">
          <h2 className="font-display text-xl font-bold">{s.title}</h2>
          <ul className="flex list-disc flex-col gap-2 pl-5 text-soft">
            {s.items.map(i => <li key={i}>{i}</li>)}
          </ul>
        </Card>
      ))}
    </div>
  )
}
