import { Card } from '../components/ui'
import { useT } from '../lang'

// Справка для новичков. Тексты — данные, разметка одна на всех.
// Тексты на двух языках: T.ru и T.en с одинаковыми ключами.
// Роли — правила те же, что в internal/stats/roles.go. Меняешь там — поменяй и здесь (в обоих языках).
const T = {
  ru: {
    title: 'Справка',
    intro: 'Что значат цифры на сайте и как понять, хорошо ли играет игрок. Ориентиры примерные — на разных уровнях они разные.',
    basicsTitle: 'Основные показатели',
    example: 'Пример: ',
    levelsTitle: 'Уровни FACEIT',
    levelsIntro: 'Уровень зависит только от ELO. Ниже — минимальный ELO каждого уровня в CS2.',
    level: 'Уровень',
    eloFrom: 'ELO от',
    styleTitle: 'Стиль игры',
    styleIntro: 'Эти показатели FACEIT считает только за всё время — в данных последних матчей их нет.',
    rolesTitle: 'Роли',
    rolesIntro: 'Сайт определяет основную роль игрока по его статистике. Проверяем по порядку: снайпер, энтри, саппорт, иначе — райфлер.',
    howRule: 'Как определяем: ',
    readingTitle: 'Как читать сайт',
    basics: [
      {
        term: 'K/D',
        full: 'Kills / Deaths — убийства на одну смерть',
        text: 'Сколько врагов игрок убивает, пока умирает сам один раз. Считаем как FACEIT: K/D каждого матча, потом среднее по матчам.',
        example: '20 убийств и 16 смертей за матч — K/D 1.25.',
        scale: 'Меньше 0.9 — чаще умирает, чем убивает · около 1.0 — средне · от 1.2 — сильно',
      },
      {
        term: 'ADR',
        full: 'Average Damage per Round — средний урон за раунд',
        text: 'Сколько урона игрок наносит за раунд. Честнее K/D: учитывает и урон без добивания, когда добил кто-то другой.',
        example: '1800 урона за матч из 24 раундов — ADR 75.',
        scale: 'До 65 — мало · 70–80 — средне · от 85 — много',
      },
      {
        term: 'HS%',
        full: 'Headshots — доля убийств в голову',
        text: 'Какая часть убийств сделана выстрелом в голову. Показывает стиль и прицел, но не «лучше/хуже» сама по себе: у снайперов HS% обычно ниже.',
        example: '10 убийств, из них 5 в голову — HS% 50.',
        scale: 'У большинства игроков 40–55%',
      },
      {
        term: 'Винрейт',
        full: 'Win rate — процент побед',
        text: 'Сколько матчей из всех игрок выиграл. При честном подборе соперников он держится около 50%: чем лучше играешь, тем сильнее соперники.',
        example: '11 побед из 20 матчей — винрейт 55%.',
        scale: 'Около 50% — нормально · заметно выше 50% за много матчей — игрок растёт',
      },
      {
        term: 'ELO',
        full: 'Рейтинг игрока на FACEIT',
        text: 'Победа добавляет ELO, поражение отнимает — обычно около 25 за матч. По ELO определяется уровень (1–10) и подбираются соперники.',
        example: '1141 ELO — 5-й уровень. До 6-го нужно 1201.',
        scale: 'В профиле видно, сколько осталось до следующего уровня и какой запас до понижения',
      },
    ],
    style: [
      { term: 'Первым в бой', text: 'В какой доле раундов игрок первым вступает в перестрелку. Высокое значение — игрок открывает раунды.' },
      { term: 'Выигрывает первую дуэль', text: 'Как часто первая перестрелка раунда заканчивается в пользу игрока. Выигранная первая дуэль даёт команде 5 на 4.' },
      { term: 'Убийства с AWP', text: 'Какая доля всех убийств сделана из снайперской винтовки AWP.' },
      { term: 'Флешки срабатывают', text: 'Какая доля брошенных светошумовых гранат ослепила хотя бы одного врага.' },
      { term: 'Урон гранатами', text: 'Сколько урона за раунд игрок наносит гранатами (HE и молотов). Признак игрока, который помогает команде утилити.' },
      { term: 'Клатчи 1 на 1', text: 'Клатч — когда игрок остался последним в команде. Здесь — какую долю ситуаций «один на один» он выиграл.' },
    ],
    roles: [
      {
        name: 'Райфлер',
        what: 'Основа команды: играет с автоматами (AK-47, M4), держит позиции, добивает и выигрывает перестрелки.',
        rule: 'Все, кто не подошёл под другие роли.',
      },
      {
        name: 'Снайпер',
        what: 'Играет с AWP: держит длинные линии и забирает первое убийство издалека.',
        rule: 'Не меньше 35% всех убийств — с AWP.',
      },
      {
        name: 'Энтри',
        what: 'Первым заходит на точку и открывает раунд. Рискует больше всех, зато создаёт команде преимущество.',
        rule: 'Первым в бой не меньше чем в 25% раундов и выигрывает хотя бы половину первых дуэлей.',
      },
      {
        name: 'Саппорт',
        what: 'Помогает команде гранатами: ослепляет врагов, закрывает обзор, наносит урон утилити.',
        rule: 'Не меньше половины флешек срабатывают и от 5 урона гранатами за раунд.',
      },
    ],
    reading: [
      { term: 'Последние матчи и всё время', text: '«Всё время» — вся история игрока, включая старые матчи CS:GO. «Последние матчи» — до 20 последних матчей CS2: это текущая форма. Если игрок давно не играл, сайт предупредит, что форма устарела.' },
      { term: 'Стрелки у цифр', text: 'Сравнивают последние матчи со «всем временем». Бирюзовая стрелка вверх — игрок сейчас играет лучше, чем обычно. У HS% стрелка серая: больше или меньше — не значит лучше.' },
      { term: 'Лучшая и худшая карта', text: 'По винрейту. Карту с 1–2 матчами не называем лучшей: 100% побед за один матч — случайность. Нужно от 3 матчей за последние 10 и от 10 — за всё время.' },
      { term: 'История ELO', text: 'Сайт записывает ELO, когда кто-то открывает профиль, и раз в час — для игроков, за которыми кто-то из вошедших включил «Следить за ELO». График появится, когда ELO изменится.' },
      { term: 'Роль игрока', text: 'Определяется по статистике за всё время по правилам выше. Это подсказка о стиле, а не приговор: многие игроки совмещают роли.' },
    ],
  },
  en: {
    title: 'Guide',
    intro: 'What the numbers on the site mean and how to tell if a player is good. The benchmarks are rough — they differ between levels.',
    basicsTitle: 'Key stats',
    example: 'Example: ',
    levelsTitle: 'FACEIT levels',
    levelsIntro: 'Your level depends only on ELO. Below is the minimum ELO for each CS2 level.',
    level: 'Level',
    eloFrom: 'ELO from',
    styleTitle: 'Playstyle',
    styleIntro: 'FACEIT only provides these stats for all time — they aren\'t in recent match data.',
    rolesTitle: 'Roles',
    rolesIntro: 'The site picks a player\'s main role from their stats. We check in order: sniper, entry, support, otherwise rifler.',
    howRule: 'How we decide: ',
    readingTitle: 'How to read the site',
    basics: [
      {
        term: 'K/D',
        full: 'Kills / Deaths — kills per death',
        text: 'How many enemies a player kills for every time they die. We calculate it like FACEIT does: K/D for each match, then the average across matches.',
        example: '20 kills and 16 deaths in a match — K/D 1.25.',
        scale: 'Below 0.9 — dies more than kills · around 1.0 — average · 1.2+ — strong',
      },
      {
        term: 'ADR',
        full: 'Average Damage per Round',
        text: 'How much damage a player deals per round. Fairer than K/D: it also counts damage when a teammate got the kill.',
        example: '1800 damage in a 24-round match — ADR 75.',
        scale: 'Under 65 — low · 70–80 — average · 85+ — high',
      },
      {
        term: 'HS%',
        full: 'Headshots — share of kills to the head',
        text: 'What share of kills were headshots. Shows playstyle and aim, but isn\'t "better/worse" on its own: snipers usually have a lower HS%.',
        example: '10 kills, 5 of them headshots — HS% 50.',
        scale: 'Most players are at 40–55%',
      },
      {
        term: 'Win rate',
        full: 'Win rate — percentage of matches won',
        text: 'How many of their matches a player has won. With fair matchmaking it stays around 50%: the better you play, the stronger your opponents.',
        example: '11 wins out of 20 matches — 55% win rate.',
        scale: 'Around 50% — normal · well above 50% over many matches — the player is improving',
      },
      {
        term: 'ELO',
        full: 'A player\'s FACEIT rating',
        text: 'A win adds ELO, a loss takes it away — usually about 25 per match. ELO sets your level (1–10) and who you get matched against.',
        example: '1141 ELO — level 5. Level 6 starts at 1201.',
        scale: 'The profile shows how much is left to the next level and your buffer before dropping a level',
      },
    ],
    style: [
      { term: 'Opens the round', text: 'In what share of rounds the player takes the first duel. A high value means the player opens rounds.' },
      { term: 'Wins the opening duel', text: 'How often the round\'s first duel goes the player\'s way. Winning the opening duel gives the team a 5v4.' },
      { term: 'AWP kills', text: 'What share of all kills were made with the AWP sniper rifle.' },
      { term: 'Flashes that land', text: 'What share of thrown flashbangs blinded at least one enemy.' },
      { term: 'Utility damage', text: 'How much damage per round the player deals with grenades (HE and molotovs). A sign of a player who helps the team with utility.' },
      { term: '1v1 clutches', text: 'A clutch is when a player is the last one alive on their team. Here — what share of 1v1 situations they won.' },
    ],
    roles: [
      {
        name: 'Rifler',
        what: 'The backbone of the team: plays rifles (AK-47, M4), holds positions, trades and wins gunfights.',
        rule: 'Everyone who doesn\'t fit the other roles.',
      },
      {
        name: 'Sniper',
        what: 'Plays the AWP: holds long angles and picks up the opening kill from range.',
        rule: 'At least 35% of all kills are with the AWP.',
      },
      {
        name: 'Entry',
        what: 'First onto the site, opens the round. Takes the most risk but creates an advantage for the team.',
        rule: 'Takes the first duel in at least 25% of rounds and wins at least half of opening duels.',
      },
      {
        name: 'Support',
        what: 'Helps the team with utility: blinds enemies, blocks vision, deals grenade damage.',
        rule: 'At least half of flashes land and 5+ utility damage per round.',
      },
    ],
    reading: [
      { term: 'Recent matches and all time', text: '"All time" is the player\'s whole history, including old CS:GO matches. "Recent matches" means up to the last 20 CS2 matches: current form. If the player hasn\'t played for a while, the site will warn that the form is outdated.' },
      { term: 'Arrows next to numbers', text: 'They compare recent matches with "all time". A teal up arrow means the player is doing better than usual right now. For HS% the arrow is grey: higher or lower doesn\'t mean better.' },
      { term: 'Best and worst map', text: 'By win rate. A map with 1–2 matches isn\'t called the best: 100% wins in one match is luck. It takes 3+ matches in the last 10, or 10+ over all time.' },
      { term: 'ELO history', text: 'The site records ELO when someone opens a profile, and every hour for players that a signed-in user is tracking with "Track ELO". The chart appears once the ELO changes.' },
      { term: 'Player role', text: 'Based on all-time stats using the rules above. It\'s a hint about playstyle, not a verdict: many players mix roles.' },
    ],
  },
  uz: {
    title: "Qo'llanma",
    intro: "Saytdagi raqamlar nimani anglatadi va o'yinchi yaxshi o'ynayaptimi, qanday bilish mumkin. Mezonlar taxminiy — har xil darajalarda ular har xil.",
    basicsTitle: "Asosiy ko'rsatkichlar",
    example: "Misol: ",
    levelsTitle: "FACEIT darajalari",
    levelsIntro: "Daraja faqat ELO'ga bog'liq. Quyida CS2'dagi har bir darajaning minimal ELO'si.",
    level: "Daraja",
    eloFrom: "Minimal ELO",
    styleTitle: "O'yin uslubi",
    styleIntro: "Bu ko'rsatkichlarni FACEIT faqat butun vaqt uchun beradi — so'nggi matchlar ma'lumotida ular yo'q.",
    rolesTitle: "Rollar",
    rolesIntro: "Sayt o'yinchining asosiy rolini statistikasi bo'yicha aniqlaydi. Tartib bilan tekshiramiz: snayper, entry, support, aks holda — rifler.",
    howRule: "Qanday aniqlaymiz: ",
    readingTitle: "Saytni qanday o'qish kerak",
    basics: [
      {
        term: "K/D",
        full: "Kills / Deaths — bir o'limga to'g'ri keladigan o'ldirishlar",
        text: "O'yinchi bir marta o'lguncha nechta raqibni o'ldiradi. FACEIT kabi hisoblaymiz: har bir matchning K/D'si, keyin matchlar bo'yicha o'rtachasi.",
        example: "Matchda 20 ta o'ldirish va 16 ta o'lim — K/D 1.25.",
        scale: "0.9 dan kam — o'ldirishdan ko'ra ko'proq o'ladi · taxminan 1.0 — o'rtacha · 1.2 dan — kuchli",
      },
      {
        term: "ADR",
        full: "Average Damage per Round — raunddagi o'rtacha zarar",
        text: "O'yinchi bir raundda qancha zarar yetkazadi. K/D'dan adolatliroq: boshqa birov o'ldirib qo'ygan holatlardagi zararni ham hisobga oladi.",
        example: "24 raundli matchda 1800 zarar — ADR 75.",
        scale: "65 gacha — kam · 70–80 — o'rtacha · 85 dan — ko'p",
      },
      {
        term: "HS%",
        full: "Headshots — boshga o'ldirishlar ulushi",
        text: "O'ldirishlarning qancha qismi boshga otib qilingan. Uslub va nishonni ko'rsatadi, lekin o'zi «yaxshi/yomon» degani emas: snayperlarda HS% odatda pastroq.",
        example: "10 ta o'ldirish, shundan 5 tasi boshga — HS% 50.",
        scale: "Ko'pchilik o'yinchilarda 40–55%",
      },
      {
        term: "G'alaba foizi",
        full: "Win rate — yutilgan matchlar foizi",
        text: "O'yinchi barcha matchlaridan qanchasini yutgan. Raqiblar adolatli tanlanganda u 50% atrofida turadi: qanchalik yaxshi o'ynasang, raqiblar shunchalik kuchli bo'ladi.",
        example: "20 matchdan 11 ta g'alaba — g'alaba foizi 55%.",
        scale: "Taxminan 50% — normal · ko'p matchlarda 50% dan sezilarli yuqori — o'yinchi o'smoqda",
      },
      {
        term: "ELO",
        full: "O'yinchining FACEIT'dagi reytingi",
        text: "G'alaba ELO qo'shadi, mag'lubiyat ayiradi — odatda bir matchga taxminan 25. ELO bo'yicha daraja (1–10) aniqlanadi va raqiblar tanlanadi.",
        example: "1141 ELO — 5-daraja. 6-darajaga 1201 kerak.",
        scale: "Profilda keyingi darajagacha qancha qolgani va pastga tushishgacha qancha zaxira borligi ko'rinadi",
      },
    ],
    style: [
      { term: "Birinchi jangga kiradi", text: "Raundlarning qancha qismida o'yinchi birinchi bo'lib otishmaga kiradi. Yuqori qiymat — o'yinchi raundlarni ochadi." },
      { term: "Birinchi duelni yutadi", text: "Raunddagi birinchi otishma qanchalik tez-tez o'yinchi foydasiga tugaydi. Yutilgan birinchi duel jamoaga 5 ga 4 ustunlik beradi." },
      { term: "AWP bilan o'ldirishlar", text: "Barcha o'ldirishlarning qancha qismi AWP snayper miltig'idan qilingan." },
      { term: "Ishlagan fleshkalar", text: "Tashlangan fleshkalarning qancha qismi kamida bitta raqibni ko'r qilgan." },
      { term: "Granatalar zarari", text: "O'yinchi bir raundda granatalar (HE va molotov) bilan qancha zarar yetkazadi. Jamoaga utility bilan yordam beradigan o'yinchi belgisi." },
      { term: "1v1 klatchlar", text: "Klatch — o'yinchi jamoada oxirgi bo'lib qolganda. Bu yerda — «birga bir» vaziyatlarining qancha qismini yutgani." },
    ],
    roles: [
      {
        name: "Rifler",
        what: "Jamoaning asosi: avtomatlar (AK-47, M4) bilan o'ynaydi, pozitsiyalarni ushlaydi, trade qiladi va otishmalarni yutadi.",
        rule: "Boshqa rollarga to'g'ri kelmagan hamma.",
      },
      {
        name: "Snayper",
        what: "AWP bilan o'ynaydi: uzun chiziqlarni ushlaydi va uzoqdan birinchi o'ldirishni oladi.",
        rule: "Barcha o'ldirishlarning kamida 35% i — AWP bilan.",
      },
      {
        name: "Entry",
        what: "Nuqtaga birinchi kiradi va raundni ochadi. Hammadan ko'p tavakkal qiladi, lekin jamoaga ustunlik yaratadi.",
        rule: "Raundlarning kamida 25% ida birinchi jangga kiradi va birinchi duellarning kamida yarmini yutadi.",
      },
      {
        name: "Support",
        what: "Jamoaga granatalar bilan yordam beradi: raqiblarni ko'r qiladi, ko'rinishni yopadi, utility bilan zarar yetkazadi.",
        rule: "Fleshkalarning kamida yarmi ishlaydi va raundiga kamida 5 granata zarari.",
      },
    ],
    reading: [
      { term: "So'nggi matchlar va butun vaqt", text: "«Butun vaqt» — o'yinchining butun tarixi, eski CS:GO matchlari bilan birga. «So'nggi matchlar» — oxirgi 20 tagacha CS2 matchi: bu hozirgi forma. Agar o'yinchi uzoq vaqt o'ynamagan bo'lsa, sayt forma eskirgani haqida ogohlantiradi." },
      { term: "Raqamlar yonidagi strelkalar", text: "So'nggi matchlarni «butun vaqt» bilan solishtiradi. Yuqoriga qaragan firuza strelka — o'yinchi hozir odatdagidan yaxshiroq o'ynayapti. HS% da strelka kulrang: ko'p yoki kam — yaxshiroq degani emas." },
      { term: "Eng yaxshi va eng yomon karta", text: "G'alaba foizi bo'yicha. 1–2 matchli kartani eng yaxshi demaymiz: bitta matchda 100% g'alaba — tasodif. So'nggi 10 tadan kamida 3 ta match va butun vaqt uchun kamida 10 ta kerak." },
      { term: "ELO tarixi", text: "Sayt ELO'ni kimdir profilni ochganda yozib boradi, shuningdek har soatda — tizimga kirgan kimdir «ELO'ni kuzatish»ni yoqqan o'yinchilar uchun. ELO o'zgarganda grafik paydo bo'ladi." },
      { term: "O'yinchi roli", text: "Yuqoridagi qoidalar bo'yicha butun vaqt statistikasidan aniqlanadi. Bu uslub haqida maslahat, hukm emas: ko'p o'yinchilar rollarni birlashtiradi." },
    ],
  },
  uk: {
    title: "Довідка",
    intro: "Що означають цифри на сайті і як зрозуміти, чи добре грає гравець. Орієнтири приблизні — на різних рівнях вони різні.",
    basicsTitle: "Основні показники",
    example: "Приклад: ",
    levelsTitle: "Рівні FACEIT",
    levelsIntro: "Рівень залежить тільки від ELO. Нижче — мінімальний ELO кожного рівня в CS2.",
    level: "Рівень",
    eloFrom: "ELO від",
    styleTitle: "Стиль гри",
    styleIntro: "Ці показники FACEIT рахує тільки за весь час — у даних останніх матчів їх немає.",
    rolesTitle: "Ролі",
    rolesIntro: "Сайт визначає основну роль гравця за його статистикою. Перевіряємо по черзі: снайпер, ентрі, саппорт, інакше — райфлер.",
    howRule: "Як визначаємо: ",
    readingTitle: "Як читати сайт",
    basics: [
      {
        term: "K/D",
        full: "Kills / Deaths — вбивства на одну смерть",
        text: "Скільки ворогів гравець вбиває, поки сам помирає один раз. Рахуємо як FACEIT: K/D кожного матчу, потім середнє по матчах.",
        example: "20 вбивств і 16 смертей за матч — K/D 1.25.",
        scale: "Менше 0.9 — частіше помирає, ніж вбиває · близько 1.0 — середньо · від 1.2 — сильно",
      },
      {
        term: "ADR",
        full: "Average Damage per Round — середня шкода за раунд",
        text: "Скільки шкоди гравець завдає за раунд. Чесніше за K/D: враховує й шкоду без добивання, коли добив хтось інший.",
        example: "1800 шкоди за матч із 24 раундів — ADR 75.",
        scale: "До 65 — мало · 70–80 — середньо · від 85 — багато",
      },
      {
        term: "HS%",
        full: "Headshots — частка вбивств у голову",
        text: "Яка частина вбивств зроблена пострілом у голову. Показує стиль і приціл, але сама по собі не означає «краще/гірше»: у снайперів HS% зазвичай нижчий.",
        example: "10 вбивств, із них 5 у голову — HS% 50.",
        scale: "У більшості гравців 40–55%",
      },
      {
        term: "Вінрейт",
        full: "Win rate — відсоток перемог",
        text: "Скільки матчів з усіх гравець виграв. За чесного підбору суперників він тримається біля 50%: що краще граєш, то сильніші суперники.",
        example: "11 перемог із 20 матчів — вінрейт 55%.",
        scale: "Близько 50% — нормально · помітно вище 50% за багато матчів — гравець росте",
      },
      {
        term: "ELO",
        full: "Рейтинг гравця на FACEIT",
        text: "Перемога додає ELO, поразка забирає — зазвичай близько 25 за матч. За ELO визначається рівень (1–10) і підбираються суперники.",
        example: "1141 ELO — 5-й рівень. До 6-го потрібно 1201.",
        scale: "У профілі видно, скільки лишилося до наступного рівня і який запас до пониження",
      },
    ],
    style: [
      { term: "Першим у бій", text: "У якій частці раундів гравець першим вступає в перестрілку. Високе значення — гравець відкриває раунди." },
      { term: "Виграє першу дуель", text: "Як часто перша перестрілка раунду закінчується на користь гравця. Виграна перша дуель дає команді 5 на 4." },
      { term: "Вбивства з AWP", text: "Яка частка всіх вбивств зроблена зі снайперської гвинтівки AWP." },
      { term: "Флешки спрацьовують", text: "Яка частка кинутих світлошумових гранат засліпила хоча б одного ворога." },
      { term: "Шкода гранатами", text: "Скільки шкоди за раунд гравець завдає гранатами (HE і молотов). Ознака гравця, який допомагає команді ютіліті." },
      { term: "Клатчі 1 на 1", text: "Клатч — коли гравець залишився останнім у команді. Тут — яку частку ситуацій «один на один» він виграв." },
    ],
    roles: [
      {
        name: "Райфлер",
        what: "Основа команди: грає з автоматами (AK-47, M4), тримає позиції, добиває і виграє перестрілки.",
        rule: "Усі, хто не підійшов під інші ролі.",
      },
      {
        name: "Снайпер",
        what: "Грає з AWP: тримає довгі лінії і забирає перше вбивство здалеку.",
        rule: "Не менше 35% усіх вбивств — з AWP.",
      },
      {
        name: "Ентрі",
        what: "Першим заходить на точку й відкриває раунд. Ризикує більше за всіх, зате створює команді перевагу.",
        rule: "Першим у бій щонайменше в 25% раундів і виграє хоча б половину перших дуелей.",
      },
      {
        name: "Саппорт",
        what: "Допомагає команді гранатами: засліплює ворогів, закриває огляд, завдає шкоди ютіліті.",
        rule: "Щонайменше половина флешок спрацьовує і від 5 шкоди гранатами за раунд.",
      },
    ],
    reading: [
      { term: "Останні матчі й весь час", text: "«Весь час» — уся історія гравця, включно зі старими матчами CS:GO. «Останні матчі» — до 20 останніх матчів CS2: це поточна форма. Якщо гравець давно не грав, сайт попередить, що форма застаріла." },
      { term: "Стрілки біля цифр", text: "Порівнюють останні матчі з «усім часом». Бірюзова стрілка вгору — гравець зараз грає краще, ніж зазвичай. У HS% стрілка сіра: більше чи менше — не означає краще." },
      { term: "Найкраща й найгірша карта", text: "За вінрейтом. Карту з 1–2 матчами не називаємо найкращою: 100% перемог за один матч — випадковість. Потрібно від 3 матчів з останніх 10 і від 10 — за весь час." },
      { term: "Історія ELO", text: "Сайт записує ELO, коли хтось відкриває профіль, і щогодини — для гравців, за якими хтось із тих, хто увійшов, увімкнув «Стежити за ELO». Графік з'явиться, коли ELO зміниться." },
      { term: "Роль гравця", text: "Визначається за статистикою за весь час за правилами вище. Це підказка про стиль, а не вирок: багато гравців поєднують ролі." },
    ],
  },
  pt: {
    title: 'Guia',
    intro: 'O que significam os números do site e como saber se um jogador é bom. As referências são aproximadas — mudam de um nível para outro.',
    basicsTitle: 'Estatísticas principais',
    example: 'Exemplo: ',
    levelsTitle: 'Níveis da FACEIT',
    levelsIntro: 'Seu nível depende só do ELO. Abaixo, o ELO mínimo de cada nível no CS2.',
    level: 'Nível',
    eloFrom: 'ELO a partir de',
    styleTitle: 'Estilo de jogo',
    styleIntro: 'A FACEIT só fornece essas estatísticas para todo o período — elas não aparecem nos dados das partidas recentes.',
    rolesTitle: 'Funções',
    rolesIntro: 'O site define a função principal do jogador pelas estatísticas. Verificamos nesta ordem: AWPer, entry, suporte; se nenhuma, rifler.',
    howRule: 'Como definimos: ',
    readingTitle: 'Como ler o site',
    basics: [
      {
        term: 'K/D',
        full: 'Kills / Deaths — abates por morte',
        text: 'Quantos inimigos o jogador mata a cada vez que morre. Calculamos como a FACEIT: o K/D de cada partida e depois a média entre as partidas.',
        example: '20 abates e 16 mortes numa partida — K/D 1.25.',
        scale: 'Abaixo de 0.9 — morre mais do que mata · por volta de 1.0 — na média · 1.2+ — forte',
      },
      {
        term: 'ADR',
        full: 'Average Damage per Round — dano médio por round',
        text: 'Quanto dano o jogador causa por round. Mais justo que o K/D: também conta o dano quando outro do time pegou o abate.',
        example: '1800 de dano numa partida de 24 rounds — ADR 75.',
        scale: 'Abaixo de 65 — baixo · 70–80 — na média · 85+ — alto',
      },
      {
        term: 'HS%',
        full: 'Headshots — porcentagem de abates na cabeça',
        text: 'Que parte dos abates foi com tiro na cabeça. Mostra o estilo e a mira, mas sozinho não diz se é “melhor/pior”: snipers costumam ter HS% mais baixo.',
        example: '10 abates, 5 deles na cabeça — HS% 50.',
        scale: 'A maioria dos jogadores fica entre 40–55%',
      },
      {
        term: 'Win rate',
        full: 'Win rate — porcentagem de vitórias',
        text: 'Quantas partidas o jogador venceu do total. Com um matchmaking justo, fica perto de 50%: quanto melhor você joga, mais fortes são os adversários.',
        example: '11 vitórias em 20 partidas — win rate de 55%.',
        scale: 'Perto de 50% — normal · bem acima de 50% em muitas partidas — o jogador está evoluindo',
      },
      {
        term: 'ELO',
        full: 'A pontuação do jogador na FACEIT',
        text: 'Vitória dá ELO, derrota tira — geralmente cerca de 25 por partida. O ELO define seu nível (1–10) e contra quem você joga.',
        example: '1141 ELO — nível 5. O nível 6 começa em 1201.',
        scale: 'O perfil mostra quanto falta para o próximo nível e qual sua margem antes de cair de nível',
      },
    ],
    style: [
      { term: 'Abre o round', text: 'Em que parte dos rounds o jogador entra no primeiro duelo. Um valor alto significa que o jogador abre os rounds.' },
      { term: 'Vence o primeiro duelo', text: 'Com que frequência o primeiro duelo do round termina a favor do jogador. Vencer o primeiro duelo deixa o time em 5v4.' },
      { term: 'Abates de AWP', text: 'Que parte de todos os abates foi feita com o rifle de precisão AWP.' },
      { term: 'Flashes que cegam', text: 'Que parte das flashbangs lançadas cegou pelo menos um inimigo.' },
      { term: 'Dano com granadas', text: 'Quanto dano por round o jogador causa com granadas (HE e molotov). Sinal de um jogador que ajuda o time com utilitárias.' },
      { term: 'Clutches 1v1', text: 'Clutch é quando o jogador é o último vivo do time. Aqui — que parte das situações 1v1 ele venceu.' },
    ],
    roles: [
      {
        name: 'Rifler',
        what: 'A base do time: joga de rifle (AK-47, M4), segura posições, faz trade e vence as trocações.',
        rule: 'Todo mundo que não se encaixa nas outras funções.',
      },
      {
        name: 'AWPer',
        what: 'Joga de AWP: segura ângulos longos e pega o primeiro abate de longe.',
        rule: 'Pelo menos 35% de todos os abates são de AWP.',
      },
      {
        name: 'Entry',
        what: 'É o primeiro a entrar no bomb e abre o round. Arrisca mais que todos, mas cria vantagem para o time.',
        rule: 'Entra no primeiro duelo em pelo menos 25% dos rounds e vence pelo menos metade dos primeiros duelos.',
      },
      {
        name: 'Suporte',
        what: 'Ajuda o time com utilitárias: cega inimigos, bloqueia a visão, causa dano com granadas.',
        rule: 'Pelo menos metade das flashes cegam e 5+ de dano com granadas por round.',
      },
    ],
    reading: [
      { term: 'Partidas recentes e todo o período', text: '“Todo o período” é todo o histórico do jogador, incluindo partidas antigas de CS:GO. “Partidas recentes” são até as últimas 20 partidas de CS2: a fase atual. Se o jogador não joga há um tempo, o site avisa que a fase está desatualizada.' },
      { term: 'Setas ao lado dos números', text: 'Comparam as partidas recentes com “todo o período”. Seta turquesa para cima — o jogador está jogando melhor que o normal agora. No HS% a seta é cinza: mais ou menos não significa melhor.' },
      { term: 'Melhor e pior mapa', text: 'Pelo win rate. Um mapa com 1–2 partidas não é chamado de melhor: 100% de vitórias em uma partida é sorte. É preciso 3+ partidas nas últimas 10, ou 10+ em todo o período.' },
      { term: 'Histórico de ELO', text: 'O site registra o ELO quando alguém abre um perfil, e a cada hora para jogadores que algum usuário logado está acompanhando com “Acompanhar ELO”. O gráfico aparece quando o ELO muda.' },
      { term: 'Função do jogador', text: 'Baseada nas estatísticas de todo o período, pelas regras acima. É uma dica sobre o estilo, não um veredito: muitos jogadores misturam funções.' },
    ],
  },
  es: {
    title: 'Guía',
    intro: 'Qué significan los números del sitio y cómo saber si un jugador es bueno. Las referencias son aproximadas — cambian según el nivel.',
    basicsTitle: 'Estadísticas clave',
    example: 'Ejemplo: ',
    levelsTitle: 'Niveles de FACEIT',
    levelsIntro: 'Tu nivel depende solo del ELO. Abajo tienes el ELO mínimo de cada nivel en CS2.',
    level: 'Nivel',
    eloFrom: 'ELO desde',
    styleTitle: 'Estilo de juego',
    styleIntro: 'FACEIT solo da estas estadísticas para todo el historial — no aparecen en los datos de partidas recientes.',
    rolesTitle: 'Roles',
    rolesIntro: 'El sitio elige el rol principal del jugador según sus estadísticas. Comprobamos en orden: AWPer, entry, support y, si no, rifler.',
    howRule: 'Cómo lo decidimos: ',
    readingTitle: 'Cómo leer el sitio',
    basics: [
      {
        term: 'K/D',
        full: 'Kills / Deaths — bajas por muerte',
        text: 'Cuántos enemigos mata un jugador por cada vez que muere. Lo calculamos como FACEIT: el K/D de cada partida y luego la media entre partidas.',
        example: '20 bajas y 16 muertes en una partida — K/D 1.25.',
        scale: 'Menos de 0.9 — muere más de lo que mata · alrededor de 1.0 — normal · 1.2+ — fuerte',
      },
      {
        term: 'ADR',
        full: 'Average Damage per Round — daño medio por ronda',
        text: 'Cuánto daño hace un jugador por ronda. Más justo que el K/D: también cuenta el daño cuando la baja se la llevó un compañero.',
        example: '1800 de daño en una partida de 24 rondas — ADR 75.',
        scale: 'Menos de 65 — bajo · 70–80 — normal · 85+ — alto',
      },
      {
        term: 'HS%',
        full: 'Headshots — porcentaje de bajas a la cabeza',
        text: 'Qué parte de las bajas fueron a la cabeza. Muestra el estilo y la puntería, pero por sí solo no es «mejor/peor»: los snipers suelen tener menos HS%.',
        example: '10 bajas, 5 de ellas a la cabeza — HS% 50.',
        scale: 'La mayoría de jugadores está entre 40–55%',
      },
      {
        term: 'Winrate',
        full: 'Win rate — porcentaje de partidas ganadas',
        text: 'Cuántas de sus partidas ha ganado el jugador. Con un emparejamiento justo se queda cerca del 50%: cuanto mejor juegas, más fuertes son tus rivales.',
        example: '11 victorias de 20 partidas — winrate del 55%.',
        scale: 'Cerca del 50% — normal · bastante por encima del 50% en muchas partidas — el jugador está mejorando',
      },
      {
        term: 'ELO',
        full: 'La puntuación del jugador en FACEIT',
        text: 'Una victoria suma ELO y una derrota resta — normalmente unos 25 por partida. El ELO marca tu nivel (1–10) y contra quién te emparejan.',
        example: '1141 ELO — nivel 5. El nivel 6 empieza en 1201.',
        scale: 'El perfil muestra cuánto te falta para el siguiente nivel y qué margen tienes antes de bajar de nivel',
      },
    ],
    style: [
      { term: 'Abre la ronda', text: 'En qué parte de las rondas el jugador entra en el primer duelo. Un valor alto significa que el jugador abre las rondas.' },
      { term: 'Gana el primer duelo', text: 'Con qué frecuencia el primer duelo de la ronda acaba a favor del jugador. Ganarlo deja al equipo en un 5v4.' },
      { term: 'Bajas con AWP', text: 'Qué parte de todas las bajas se hicieron con el rifle de francotirador AWP.' },
      { term: 'Flashes que ciegan', text: 'Qué parte de las flashbangs lanzadas cegó al menos a un enemigo.' },
      { term: 'Daño con granadas', text: 'Cuánto daño por ronda hace el jugador con granadas (HE y molotov). Señal de un jugador que ayuda al equipo con utilidad.' },
      { term: 'Clutches 1v1', text: 'Un clutch es cuando el jugador queda último vivo de su equipo. Aquí — qué parte de las situaciones 1v1 ganó.' },
    ],
    roles: [
      {
        name: 'Rifler',
        what: 'La base del equipo: juega con rifles (AK-47, M4), aguanta posiciones, tradea y gana tiroteos.',
        rule: 'Todos los que no encajan en los otros roles.',
      },
      {
        name: 'AWPer',
        what: 'Juega con AWP: cubre ángulos largos y consigue la primera baja desde lejos.',
        rule: 'Al menos el 35% de todas las bajas son con AWP.',
      },
      {
        name: 'Entry',
        what: 'Es el primero en entrar al site y abre la ronda. Arriesga más que nadie, pero le da ventaja al equipo.',
        rule: 'Entra en el primer duelo en al menos el 25% de las rondas y gana al menos la mitad de los primeros duelos.',
      },
      {
        name: 'Support',
        what: 'Ayuda al equipo con utilidad: ciega a los enemigos, tapa la visión, hace daño con granadas.',
        rule: 'Al menos la mitad de las flashes ciegan y 5+ de daño con granadas por ronda.',
      },
    ],
    reading: [
      { term: 'Partidas recientes y todo el historial', text: '«Todo el historial» es toda la historia del jugador, incluidas partidas antiguas de CS:GO. «Partidas recientes» son hasta las últimas 20 partidas de CS2: la forma actual. Si el jugador lleva tiempo sin jugar, el sitio avisará de que la forma está desactualizada.' },
      { term: 'Flechas junto a los números', text: 'Comparan las partidas recientes con «todo el historial». Una flecha turquesa hacia arriba significa que el jugador está jugando mejor de lo normal. En HS% la flecha es gris: más o menos no significa mejor.' },
      { term: 'Mejor y peor mapa', text: 'Por winrate. Un mapa con 1–2 partidas no se considera el mejor: 100% de victorias en una partida es suerte. Hacen falta 3+ partidas de las últimas 10, o 10+ en todo el historial.' },
      { term: 'Historial de ELO', text: 'El sitio guarda el ELO cuando alguien abre un perfil, y cada hora para los jugadores que algún usuario con sesión iniciada sigue con «Seguir ELO». La gráfica aparece cuando el ELO cambia.' },
      { term: 'Rol del jugador', text: 'Se basa en las estadísticas de todo el historial con las reglas de arriba. Es una pista sobre el estilo, no un veredicto: muchos jugadores combinan roles.' },
    ],
  },
  de: {
    title: 'Hilfe',
    intro: 'Was die Zahlen auf der Seite bedeuten und wie du erkennst, ob jemand gut spielt. Die Richtwerte sind grob — je nach Level unterscheiden sie sich.',
    basicsTitle: 'Wichtigste Werte',
    example: 'Beispiel: ',
    levelsTitle: 'FACEIT-Level',
    levelsIntro: 'Dein Level hängt nur vom ELO ab. Unten siehst du das Mindest-ELO für jedes Level in CS2.',
    level: 'Level',
    eloFrom: 'ELO ab',
    styleTitle: 'Spielstil',
    styleIntro: 'Diese Werte liefert FACEIT nur für die gesamte Zeit — in den Daten der letzten Matches fehlen sie.',
    rolesTitle: 'Rollen',
    rolesIntro: 'Die Seite bestimmt die Hauptrolle eines Spielers anhand seiner Stats. Wir prüfen der Reihe nach: AWPer, Entry, Support, sonst Rifler.',
    howRule: 'So bestimmen wir das: ',
    readingTitle: 'So liest du die Seite',
    basics: [
      {
        term: 'K/D',
        full: 'Kills / Deaths — Kills pro Tod',
        text: 'Wie viele Gegner ein Spieler tötet, bevor er selbst einmal stirbt. Wir rechnen wie FACEIT: K/D jedes Matches, dann der Durchschnitt über alle Matches.',
        example: '20 Kills und 16 Tode in einem Match — K/D 1.25.',
        scale: 'Unter 0.9 — stirbt öfter, als er tötet · um 1.0 — Durchschnitt · ab 1.2 — stark',
      },
      {
        term: 'ADR',
        full: 'Average Damage per Round — durchschnittlicher Schaden pro Runde',
        text: 'Wie viel Schaden ein Spieler pro Runde macht. Fairer als K/D: zählt auch Schaden, wenn ein Teammate den Kill bekommen hat.',
        example: '1800 Schaden in einem Match mit 24 Runden — ADR 75.',
        scale: 'Unter 65 — wenig · 70–80 — Durchschnitt · ab 85 — viel',
      },
      {
        term: 'HS%',
        full: 'Headshots — Anteil der Kills per Kopfschuss',
        text: 'Welcher Anteil der Kills per Headshot kam. Zeigt Spielstil und Aim, ist aber für sich allein nicht „besser/schlechter“: Sniper haben meist eine niedrigere HS%.',
        example: '10 Kills, davon 5 Headshots — HS% 50.',
        scale: 'Die meisten Spieler liegen bei 40–55%',
      },
      {
        term: 'Winrate',
        full: 'Win rate — Anteil gewonnener Matches',
        text: 'Wie viele seiner Matches ein Spieler gewonnen hat. Bei fairem Matchmaking bleibt sie um 50%: Je besser du spielst, desto stärker die Gegner.',
        example: '11 Siege aus 20 Matches — Winrate 55%.',
        scale: 'Um 50% — normal · über viele Matches deutlich über 50% — der Spieler wird besser',
      },
      {
        term: 'ELO',
        full: 'Die FACEIT-Wertung eines Spielers',
        text: 'Ein Sieg bringt ELO, eine Niederlage kostet welches — meist etwa 25 pro Match. Das ELO bestimmt dein Level (1–10) und gegen wen du spielst.',
        example: '1141 ELO — Level 5. Level 6 beginnt bei 1201.',
        scale: 'Im Profil siehst du, wie viel bis zum nächsten Level fehlt und wie viel Puffer du bis zum Abstieg hast',
      },
    ],
    style: [
      { term: 'Eröffnet die Runde', text: 'In welchem Anteil der Runden der Spieler das erste Duell nimmt. Ein hoher Wert heißt: Der Spieler eröffnet die Runden.' },
      { term: 'Gewinnt das Opening-Duell', text: 'Wie oft das erste Duell der Runde für den Spieler ausgeht. Ein gewonnenes Opening-Duell bringt dem Team ein 5v4.' },
      { term: 'AWP-Kills', text: 'Welcher Anteil aller Kills mit dem Scharfschützengewehr AWP gemacht wurde.' },
      { term: 'Flashes, die treffen', text: 'Welcher Anteil der geworfenen Flashbangs mindestens einen Gegner geblendet hat.' },
      { term: 'Granatenschaden', text: 'Wie viel Schaden pro Runde der Spieler mit Granaten (HE und Molotovs) macht. Ein Zeichen für einen Spieler, der dem Team mit Utility hilft.' },
      { term: '1v1-Clutches', text: 'Ein Clutch ist, wenn ein Spieler als Letzter seines Teams noch lebt. Hier — welchen Anteil der 1v1-Situationen er gewonnen hat.' },
    ],
    roles: [
      {
        name: 'Rifler',
        what: 'Das Rückgrat des Teams: spielt Gewehre (AK-47, M4), hält Positionen, tradet und gewinnt Duelle.',
        rule: 'Alle, die in keine andere Rolle passen.',
      },
      {
        name: 'AWPer',
        what: 'Spielt die AWP: hält lange Winkel und holt sich den ersten Kill aus der Distanz.',
        rule: 'Mindestens 35% aller Kills mit der AWP.',
      },
      {
        name: 'Entry',
        what: 'Geht als Erster auf den Bombspot und eröffnet die Runde. Geht das größte Risiko ein, verschafft dem Team aber einen Vorteil.',
        rule: 'Nimmt in mindestens 25% der Runden das erste Duell und gewinnt mindestens die Hälfte der Opening-Duelle.',
      },
      {
        name: 'Support',
        what: 'Hilft dem Team mit Utility: blendet Gegner, nimmt Sicht, macht Granatenschaden.',
        rule: 'Mindestens die Hälfte der Flashes trifft und ab 5 Granatenschaden pro Runde.',
      },
    ],
    reading: [
      { term: 'Letzte Matches und gesamte Zeit', text: '„Gesamte Zeit“ ist die ganze Historie des Spielers, inklusive alter CS:GO-Matches. „Letzte Matches“ sind bis zu 20 der letzten CS2-Matches: die aktuelle Form. Hat der Spieler länger nicht gespielt, warnt die Seite, dass die Form veraltet ist.' },
      { term: 'Pfeile neben den Zahlen', text: 'Sie vergleichen die letzten Matches mit der „gesamten Zeit“. Ein türkiser Pfeil nach oben heißt: Der Spieler spielt gerade besser als sonst. Bei HS% ist der Pfeil grau: Mehr oder weniger heißt nicht besser.' },
      { term: 'Beste und schlechteste Map', text: 'Nach Winrate. Eine Map mit 1–2 Matches nennen wir nicht die beste: 100% Siege in einem Match sind Zufall. Nötig sind ab 3 Matches in den letzten 10 oder ab 10 über die gesamte Zeit.' },
      { term: 'ELO-Verlauf', text: 'Die Seite speichert das ELO, wenn jemand ein Profil öffnet, und stündlich für Spieler, denen ein angemeldeter Nutzer mit „ELO verfolgen“ folgt. Das Diagramm erscheint, sobald sich das ELO ändert.' },
      { term: 'Rolle des Spielers', text: 'Ergibt sich aus den Stats der gesamten Zeit nach den Regeln oben. Es ist ein Hinweis auf den Spielstil, kein Urteil: Viele Spieler kombinieren Rollen.' },
    ],
  },
  pl: {
    title: 'Poradnik',
    intro: 'Co oznaczają liczby na stronie i jak poznać, czy ktoś dobrze gra. Progi są orientacyjne — na różnych poziomach są inne.',
    basicsTitle: 'Najważniejsze statystyki',
    example: 'Przykład: ',
    levelsTitle: 'Poziomy FACEIT',
    levelsIntro: 'Poziom zależy tylko od ELO. Poniżej — minimalne ELO dla każdego poziomu w CS2.',
    level: 'Poziom',
    eloFrom: 'ELO od',
    styleTitle: 'Styl gry',
    styleIntro: 'FACEIT podaje te statystyki tylko za cały czas — w danych z ostatnich meczów ich nie ma.',
    rolesTitle: 'Role',
    rolesIntro: 'Strona określa główną rolę gracza na podstawie jego statystyk. Sprawdzamy po kolei: snajper, entry, support, a jeśli nie — rifler.',
    howRule: 'Jak określamy: ',
    readingTitle: 'Jak czytać stronę',
    basics: [
      {
        term: 'K/D',
        full: 'Kills / Deaths — zabójstwa na jedną śmierć',
        text: 'Ilu przeciwników gracz zabija, zanim sam zginie raz. Liczymy jak FACEIT: K/D z każdego meczu, a potem średnia z meczów.',
        example: '20 zabójstw i 16 śmierci w meczu — K/D 1.25.',
        scale: 'Poniżej 0.9 — częściej ginie, niż zabija · około 1.0 — średnio · od 1.2 — mocno',
      },
      {
        term: 'ADR',
        full: 'Average Damage per Round — średnie obrażenia na rundę',
        text: 'Ile obrażeń gracz zadaje na rundę. Uczciwsze niż K/D: liczy też obrażenia, gdy kill wpadł komuś innemu.',
        example: '1800 obrażeń w meczu na 24 rundy — ADR 75.',
        scale: 'Poniżej 65 — mało · 70–80 — średnio · od 85 — dużo',
      },
      {
        term: 'HS%',
        full: 'Headshots — odsetek zabójstw w głowę',
        text: 'Jaka część zabójstw to strzały w głowę. Pokazuje styl i celność, ale sama w sobie nie znaczy „lepiej/gorzej”: snajperzy zwykle mają niższy HS%.',
        example: '10 zabójstw, z tego 5 w głowę — HS% 50.',
        scale: 'Większość graczy ma 40–55%',
      },
      {
        term: 'Winrate',
        full: 'Win rate — odsetek wygranych meczów',
        text: 'Ile ze wszystkich meczów gracz wygrał. Przy uczciwym doborze przeciwników trzyma się około 50%: im lepiej grasz, tym silniejsi rywale.',
        example: '11 wygranych na 20 meczów — winrate 55%.',
        scale: 'Około 50% — normalnie · wyraźnie powyżej 50% przez wiele meczów — gracz się rozwija',
      },
      {
        term: 'ELO',
        full: 'Ranking gracza na FACEIT',
        text: 'Wygrana dodaje ELO, przegrana odejmuje — zwykle około 25 za mecz. ELO wyznacza poziom (1–10) i dobór przeciwników.',
        example: '1141 ELO — 5. poziom. Do 6. potrzeba 1201.',
        scale: 'W profilu widać, ile zostało do następnego poziomu i jaki masz zapas przed spadkiem',
      },
    ],
    style: [
      { term: 'Pierwszy w akcji', text: 'W jakiej części rund gracz jako pierwszy wchodzi w wymianę ognia. Wysoka wartość — gracz otwiera rundy.' },
      { term: 'Wygrywa pierwszy pojedynek', text: 'Jak często pierwszy pojedynek w rundzie kończy się na korzyść gracza. Wygrany pierwszy pojedynek daje drużynie 5 na 4.' },
      { term: 'Zabójstwa z AWP', text: 'Jaka część wszystkich zabójstw padła z karabinu snajperskiego AWP.' },
      { term: 'Skuteczne flashe', text: 'Jaka część rzuconych granatów błyskowych oślepiła co najmniej jednego przeciwnika.' },
      { term: 'Obrażenia z granatów', text: 'Ile obrażeń na rundę gracz zadaje granatami (HE i mołotowy). Znak gracza, który pomaga drużynie utility.' },
      { term: 'Clutche 1 na 1', text: 'Clutch — gdy gracz został ostatni w drużynie. Tutaj — jaką część sytuacji „jeden na jednego” wygrał.' },
    ],
    roles: [
      {
        name: 'Rifler',
        what: 'Trzon drużyny: gra karabinami (AK-47, M4), trzyma pozycje, dobija i wygrywa wymiany ognia.',
        rule: 'Wszyscy, którzy nie pasują do innych ról.',
      },
      {
        name: 'Snajper',
        what: 'Gra AWP: trzyma długie linie i zabiera pierwsze zabójstwo z daleka.',
        rule: 'Co najmniej 35% wszystkich zabójstw — z AWP.',
      },
      {
        name: 'Entry',
        what: 'Pierwszy wchodzi na bombsite i otwiera rundę. Ryzykuje najbardziej, ale daje drużynie przewagę.',
        rule: 'Pierwszy w akcji w co najmniej 25% rund i wygrywa co najmniej połowę pierwszych pojedynków.',
      },
      {
        name: 'Support',
        what: 'Pomaga drużynie granatami: oślepia przeciwników, zasłania widok, zadaje obrażenia utility.',
        rule: 'Co najmniej połowa flashy jest skuteczna i od 5 obrażeń z granatów na rundę.',
      },
    ],
    reading: [
      { term: 'Ostatnie mecze i cały czas', text: '„Cały czas” to cała historia gracza, łącznie ze starymi meczami CS:GO. „Ostatnie mecze” to do 20 ostatnich meczów CS2: aktualna forma. Jeśli gracz dawno nie grał, strona ostrzeże, że forma jest nieaktualna.' },
      { term: 'Strzałki przy liczbach', text: 'Porównują ostatnie mecze z „całym czasem”. Turkusowa strzałka w górę — gracz gra teraz lepiej niż zwykle. Przy HS% strzałka jest szara: więcej czy mniej nie znaczy lepiej.' },
      { term: 'Najlepsza i najgorsza mapa', text: 'Według winrate. Mapy z 1–2 meczami nie nazywamy najlepszą: 100% wygranych w jednym meczu to przypadek. Potrzeba co najmniej 3 meczów z ostatnich 10 i co najmniej 10 — za cały czas.' },
      { term: 'Historia ELO', text: 'Strona zapisuje ELO, gdy ktoś otwiera profil, i co godzinę — dla graczy, których ktoś zalogowany obserwuje przez „Śledź ELO”. Wykres pojawi się, gdy ELO się zmieni.' },
      { term: 'Rola gracza', text: 'Określana na podstawie statystyk za cały czas według zasad powyżej. To wskazówka co do stylu, a nie wyrok: wielu graczy łączy role.' },
    ],
  },
  tr: {
    title: "Rehber",
    intro: "Sitedeki sayılar ne anlama geliyor ve bir oyuncunun iyi oynayıp oynamadığını nasıl anlarsın. Ölçüler yaklaşık — seviyeden seviyeye değişir.",
    basicsTitle: "Temel istatistikler",
    example: "Örnek: ",
    levelsTitle: "FACEIT seviyeleri",
    levelsIntro: "Seviyen sadece ELO'ya bağlı. Aşağıda CS2'deki her seviyenin minimum ELO'su var.",
    level: "Seviye",
    eloFrom: "Minimum ELO",
    styleTitle: "Oyun tarzı",
    styleIntro: "FACEIT bu istatistikleri sadece tüm zamanlar için veriyor — son maç verilerinde yoklar.",
    rolesTitle: "Roller",
    rolesIntro: "Site, oyuncunun ana rolünü istatistiklerine göre belirler. Sırayla kontrol ediyoruz: AWP'ci, entry, support; hiçbiri değilse rifler.",
    howRule: "Nasıl belirliyoruz: ",
    readingTitle: "Site nasıl okunur",
    basics: [
      {
        term: "K/D",
        full: "Kills / Deaths — ölüm başına kill",
        text: "Oyuncunun bir kez ölene kadar kaç rakip öldürdüğü. FACEIT gibi hesaplıyoruz: her maçın K/D'si, sonra maçların ortalaması.",
        example: "Bir maçta 20 kill ve 16 ölüm — K/D 1.25.",
        scale: "0.9'un altı — öldürdüğünden çok ölüyor · 1.0 civarı — ortalama · 1.2 ve üstü — güçlü",
      },
      {
        term: "ADR",
        full: "Average Damage per Round — round başına ortalama hasar",
        text: "Oyuncunun round başına verdiği hasar. K/D'den daha adil: kill'i bir takım arkadaşı alsa bile verilen hasarı sayar.",
        example: "24 roundluk bir maçta 1800 hasar — ADR 75.",
        scale: "65'in altı — düşük · 70–80 — ortalama · 85 ve üstü — yüksek",
      },
      {
        term: "HS%",
        full: "Headshots — kafadan kill oranı",
        text: "Kill'lerin ne kadarının kafaya atışla yapıldığı. Tarzı ve aim'i gösterir ama tek başına “daha iyi/kötü” demek değil: sniper'ların HS%'si genelde daha düşüktür.",
        example: "10 kill, 5'i kafadan — HS% 50.",
        scale: "Çoğu oyuncu %40–55 arasında",
      },
      {
        term: "Winrate",
        full: "Win rate — kazanılan maçların yüzdesi",
        text: "Oyuncunun tüm maçlarından kaçını kazandığı. Adil eşleştirmede %50 civarında kalır: ne kadar iyi oynarsan rakiplerin o kadar güçlü olur.",
        example: "20 maçta 11 galibiyet — %55 winrate.",
        scale: "%50 civarı — normal · çok maçta %50'nin belirgin üstü — oyuncu gelişiyor",
      },
      {
        term: "ELO",
        full: "Oyuncunun FACEIT puanı",
        text: "Galibiyet ELO ekler, mağlubiyet düşürür — genelde maç başına 25 civarı. ELO seviyeni (1–10) ve kimlerle eşleşeceğini belirler.",
        example: "1141 ELO — 5. seviye. 6. seviye 1201'de başlar.",
        scale: "Profilde bir sonraki seviyeye ne kadar kaldığı ve seviye düşmeden önceki payın görünür",
      },
    ],
    style: [
      { term: "İlk çatışmaya girer", text: "Oyuncunun roundların ne kadarında ilk düelloya girdiği. Yüksek değer, oyuncunun roundları açtığı anlamına gelir." },
      { term: "İlk düelloyu kazanır", text: "Roundun ilk düellosunun ne sıklıkla oyuncunun lehine bittiği. İlk düelloyu kazanmak takımı 5v4 öne geçirir." },
      { term: "AWP kill'leri", text: "Tüm kill'lerin ne kadarının AWP keskin nişancı tüfeğiyle yapıldığı." },
      { term: "İşe yarayan flash'lar", text: "Atılan flashbang'lerin ne kadarının en az bir rakibi kör ettiği." },
      { term: "Bomba hasarı", text: "Oyuncunun round başına bombalarla (HE ve molotof) verdiği hasar. Takıma utility ile yardım eden oyuncunun işareti." },
      { term: "1v1 clutch'lar", text: "Clutch, oyuncunun takımında hayatta kalan son kişi olduğu durumdur. Burada — 1v1 durumlarının ne kadarını kazandığı." },
    ],
    roles: [
      {
        name: "Rifler",
        what: "Takımın bel kemiği: tüfek (AK-47, M4) oynar, pozisyon tutar, trade yapar ve düelloları kazanır.",
        rule: "Diğer rollere uymayan herkes.",
      },
      {
        name: "AWP'ci",
        what: "AWP oynar: uzun açıları tutar ve uzaktan ilk kill'i alır.",
        rule: "Tüm kill'lerin en az %35'i AWP ile.",
      },
      {
        name: "Entry",
        what: "Bölgeye ilk girer ve roundu açar. En çok riski alır ama takıma avantaj yaratır.",
        rule: "Roundların en az %25'inde ilk düelloya girer ve ilk düelloların en az yarısını kazanır.",
      },
      {
        name: "Support",
        what: "Takıma utility ile yardım eder: rakipleri kör eder, görüşü kapatır, bomba hasarı verir.",
        rule: "Flash'ların en az yarısı işe yarar ve round başına 5+ bomba hasarı.",
      },
    ],
    reading: [
      { term: "Son maçlar ve tüm zamanlar", text: "“Tüm zamanlar”, oyuncunun eski CS:GO maçları dahil tüm geçmişidir. “Son maçlar”, son 20'ye kadar CS2 maçıdır: güncel form. Oyuncu uzun süredir oynamadıysa site formun eskidiği konusunda uyarır." },
      { term: "Sayıların yanındaki oklar", text: "Son maçları “tüm zamanlar” ile karşılaştırır. Yukarı turkuaz ok — oyuncu şu an her zamankinden iyi oynuyor. HS%'de ok gridir: daha fazla ya da az olması daha iyi demek değil." },
      { term: "En iyi ve en kötü harita", text: "Winrate'e göre. 1–2 maçlık haritaya en iyi demiyoruz: tek maçta %100 galibiyet şanstır. Son 10 maçta en az 3, tüm zamanlarda en az 10 maç gerekir." },
      { term: "ELO geçmişi", text: "Site, biri profili açtığında ELO'yu kaydeder; giriş yapmış bir kullanıcının “ELO'yu takip et” ile takip ettiği oyuncular için de her saat kaydeder. ELO değişince grafik görünür." },
      { term: "Oyuncu rolü", text: "Yukarıdaki kurallara göre tüm zamanların istatistiklerinden belirlenir. Bu, tarz hakkında bir ipucu, kesin hüküm değil: birçok oyuncu rolleri karıştırır." },
    ],
  },
}

const LEVELS = [[1, 100], [2, 501], [3, 751], [4, 901], [5, 1051], [6, 1201], [7, 1351], [8, 1531], [9, 1751], [10, 2001]]

function Section({ title, intro, children }) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-2xl font-bold">{title}</h2>
        {intro && <p className="text-muted">{intro}</p>}
      </div>
      {children}
    </section>
  )
}

export default function Info() {
  const t = useT(T)
  return (
    <div className="flex flex-col gap-12">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl font-extrabold tracking-tight">{t.title}</h1>
        <p className="max-w-2xl text-muted">
          {t.intro}
        </p>
      </div>

      <Section title={t.basicsTitle}>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(18rem,100%),1fr))] gap-4">
          {t.basics.map(b => (
            <Card key={b.term} className="flex flex-col gap-3 p-6">
              <div className="flex flex-col gap-0.5">
                <h3 className="font-display text-2xl font-extrabold text-accent">{b.term}</h3>
                <span className="text-sm text-soft">{b.full}</span>
              </div>
              <p className="text-sm leading-relaxed">{b.text}</p>
              <p className="text-sm text-soft"><span className="text-muted">{t.example}</span>{b.example}</p>
              <p className="mt-auto rounded-xl bg-white/[0.04] px-3 py-2.5 text-sm text-soft">{b.scale}</p>
            </Card>
          ))}
        </div>
      </Section>

      <Section title={t.levelsTitle} intro={t.levelsIntro}>
        <Card className="overflow-x-auto p-5">
          <table className="w-full min-w-140 border-collapse text-sm">
            <thead>
              <tr className="text-left text-muted">
                <th scope="col" className="px-2 py-2 font-medium">{t.level}</th>
                {LEVELS.map(([lvl]) => (
                  <th key={lvl} scope="col" className="px-2 py-2 text-center font-display text-base font-bold text-white">{lvl}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-white/5">
                <th scope="row" className="px-2 py-3 text-left font-medium text-muted">{t.eloFrom}</th>
                {LEVELS.map(([lvl, elo]) => (
                  <td key={lvl} className="px-2 py-3 text-center tabular-nums">{elo}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </Card>
      </Section>

      <Section title={t.styleTitle} intro={t.styleIntro}>
        <Card className="flex flex-col p-2">
          {t.style.map(s => (
            <div key={s.term} className="flex flex-col gap-1 border-b border-white/5 px-4 py-4 last:border-0 sm:flex-row sm:gap-6">
              <h3 className="flex-none font-semibold sm:w-56">{s.term}</h3>
              <p className="text-sm leading-relaxed text-soft">{s.text}</p>
            </div>
          ))}
        </Card>
      </Section>

      <Section title={t.rolesTitle} intro={t.rolesIntro}>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(16rem,100%),1fr))] gap-4">
          {t.roles.map(r => (
            <Card key={r.name} className="flex flex-col gap-3 p-6">
              <span className="self-start rounded-full border border-accent/35 bg-accent/10 px-3.5 py-1.5 text-sm font-semibold text-accent">
                {r.name}
              </span>
              <p className="text-sm leading-relaxed">{r.what}</p>
              <p className="mt-auto text-sm text-soft"><span className="text-muted">{t.howRule}</span>{r.rule}</p>
            </Card>
          ))}
        </div>
      </Section>

      <Section title={t.readingTitle}>
        <Card className="flex flex-col p-2">
          {t.reading.map(s => (
            <div key={s.term} className="flex flex-col gap-1 border-b border-white/5 px-4 py-4 last:border-0 sm:flex-row sm:gap-6">
              <h3 className="flex-none font-semibold sm:w-56">{s.term}</h3>
              <p className="text-sm leading-relaxed text-soft">{s.text}</p>
            </div>
          ))}
        </Card>
      </Section>
    </div>
  )
}
