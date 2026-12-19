import { useEffect, useState } from 'react'
import { getJSON } from '../api'
import { RankingsSwitch } from '../components/PageSwitch'
import { Card, Segmented } from '../components/ui'
import { useT } from '../lang'
import { compareHref, go, pageHref, playerHref } from '../route'
import { useAuth } from '../useAuth'

// Регионы FACEIT. Порядок — как на кнопках.
const REGIONS = ['eu', 'na', 'sa', 'sea', 'oce']

// Страны: сначала наша аудитория, потом популярные остальные.
const COUNTRIES_MAIN = ['uz', 'ru', 'kz', 'ua', 'by', 'kg', 'az', 'ge', 'am', 'tj', 'tm']
const COUNTRIES_OTHER = ['tr', 'pl', 'de', 'fr', 'gb', 'se', 'dk', 'fi', 'br', 'us']

const SHOWN = 25

const T = {
  ru: {
    title: 'ТОП-100',
    subtitle: 'Лучшие игроки FACEIT CS2 по ELO — по регионам и странам',
    regionLabel: 'Регион',
    countryLabel: 'Страна',
    allCountries: 'Все страны',
    ourCountries: 'Наши страны',
    otherCountries: 'Другие страны',
    // name — именительный, of — родительный («Лидер Европы»), in — предложный («в Европе»)
    regions: {
      eu: { name: 'Европа', of: 'Европы', in: 'в Европе' },
      na: { name: 'Северная Америка', of: 'Северной Америки', in: 'в Северной Америке' },
      sa: { name: 'Южная Америка', of: 'Южной Америки', in: 'в Южной Америке' },
      sea: { name: 'Юго-Восточная Азия', of: 'Юго-Восточной Азии', in: 'в Юго-Восточной Азии' },
      oce: { name: 'Океания', of: 'Океании', in: 'в Океании' },
    },
    // [название, родительный падеж] — «Лучший игрок Узбекистана»
    countries: {
      uz: ['Узбекистан', 'Узбекистана'], ru: ['Россия', 'России'], kz: ['Казахстан', 'Казахстана'],
      ua: ['Украина', 'Украины'], by: ['Беларусь', 'Беларуси'], kg: ['Кыргызстан', 'Кыргызстана'],
      az: ['Азербайджан', 'Азербайджана'], ge: ['Грузия', 'Грузии'], am: ['Армения', 'Армении'],
      tj: ['Таджикистан', 'Таджикистана'], tm: ['Туркменистан', 'Туркменистана'],
      tr: ['Турция', 'Турции'], pl: ['Польша', 'Польши'], de: ['Германия', 'Германии'],
      fr: ['Франция', 'Франции'], gb: ['Великобритания', 'Великобритании'], se: ['Швеция', 'Швеции'],
      dk: ['Дания', 'Дании'], fi: ['Финляндия', 'Финляндии'], br: ['Бразилия', 'Бразилии'],
      us: ['США', 'США'],
    },
    leaderRegion: (region, nick, elo) => `Лидер ${region.of} — ${nick}, ${elo} ELO`,
    leaderCountry: (country, region, nick, elo) => `Лучший игрок ${country} ${region.in} — ${nick}, ${elo} ELO`,
    youAre: pos => `Вы на ${pos}-м месте`,
    showAll: n => `Показать всех (${n})`,
    loading: 'Загружаю рейтинг…',
    empty: (country, region) => `В рейтинге ${region.of} нет игроков из страны «${country}». Попробуй другой регион.`,
    emptyRegion: 'Рейтинг пока пуст.',
    badFilter: 'Такого региона или страны нет в рейтинге FACEIT.',
    pos: '#',
    player: 'Игрок',
    country: 'Страна',
    level: 'Уровень',
    actions: 'Действия',
    you: 'вы',
    compareLabel: nick => `Сравнить себя с ${nick}`,
    compareTitle: 'Сравнить со мной',
  },
  en: {
    title: 'Top 100',
    subtitle: 'The best FACEIT CS2 players by ELO — by region and country',
    regionLabel: 'Region',
    countryLabel: 'Country',
    allCountries: 'All countries',
    ourCountries: 'Featured',
    otherCountries: 'Other countries',
    regions: {
      eu: { name: 'Europe', of: 'Europe', in: 'in Europe' },
      na: { name: 'North America', of: 'North America', in: 'in North America' },
      sa: { name: 'South America', of: 'South America', in: 'in South America' },
      sea: { name: 'Southeast Asia', of: 'Southeast Asia', in: 'in Southeast Asia' },
      oce: { name: 'Oceania', of: 'Oceania', in: 'in Oceania' },
    },
    countries: {
      uz: ['Uzbekistan', 'Uzbekistan'], ru: ['Russia', 'Russia'], kz: ['Kazakhstan', 'Kazakhstan'],
      ua: ['Ukraine', 'Ukraine'], by: ['Belarus', 'Belarus'], kg: ['Kyrgyzstan', 'Kyrgyzstan'],
      az: ['Azerbaijan', 'Azerbaijan'], ge: ['Georgia', 'Georgia'], am: ['Armenia', 'Armenia'],
      tj: ['Tajikistan', 'Tajikistan'], tm: ['Turkmenistan', 'Turkmenistan'],
      tr: ['Turkey', 'Turkey'], pl: ['Poland', 'Poland'], de: ['Germany', 'Germany'],
      fr: ['France', 'France'], gb: ['United Kingdom', 'the United Kingdom'], se: ['Sweden', 'Sweden'],
      dk: ['Denmark', 'Denmark'], fi: ['Finland', 'Finland'], br: ['Brazil', 'Brazil'],
      us: ['USA', 'the USA'],
    },
    leaderRegion: (region, nick, elo) => `Top player in ${region.of} — ${nick}, ${elo} ELO`,
    leaderCountry: (country, region, nick, elo) => `Best player from ${country} ${region.in} — ${nick}, ${elo} ELO`,
    youAre: pos => `You're #${pos}`,
    showAll: n => `Show all ${n}`,
    loading: 'Loading the leaderboard…',
    empty: (country, region) => `No players from ${country} in the ${region.name} leaderboard. Try another region.`,
    emptyRegion: 'The leaderboard is empty for now.',
    badFilter: 'FACEIT has no leaderboard for that region or country.',
    pos: '#',
    player: 'Player',
    country: 'Country',
    level: 'Level',
    actions: 'Actions',
    you: 'you',
    compareLabel: nick => `Compare yourself with ${nick}`,
    compareTitle: 'Compare with me',
  },
  uz: {
    title: 'TOP-100',
    subtitle: "FACEIT CS2 ning ELO bo'yicha eng yaxshi o'yinchilari — regionlar va davlatlar bo'yicha",
    regionLabel: 'Region',
    countryLabel: 'Davlat',
    allCountries: 'Barcha davlatlar',
    ourCountries: 'Bizning davlatlar',
    otherCountries: 'Boshqa davlatlar',
    regions: {
      eu: { name: 'Yevropa', of: 'Yevropa', in: 'Yevropada' },
      na: { name: 'Shimoliy Amerika', of: 'Shimoliy Amerika', in: 'Shimoliy Amerikada' },
      sa: { name: 'Janubiy Amerika', of: 'Janubiy Amerika', in: 'Janubiy Amerikada' },
      sea: { name: 'Janubi-Sharqiy Osiyo', of: 'Janubi-Sharqiy Osiyo', in: 'Janubi-Sharqiy Osiyoda' },
      oce: { name: 'Okeaniya', of: 'Okeaniya', in: 'Okeaniyada' },
    },
    countries: {
      uz: ["O'zbekiston", "O'zbekistonning"], ru: ['Rossiya', 'Rossiyaning'], kz: ["Qozog'iston", "Qozog'istonning"],
      ua: ['Ukraina', 'Ukrainaning'], by: ['Belarus', 'Belarusning'], kg: ["Qirg'iziston", "Qirg'izistonning"],
      az: ['Ozarbayjon', 'Ozarbayjonning'], ge: ['Gruziya', 'Gruziyaning'], am: ['Armaniston', 'Armanistonning'],
      tj: ['Tojikiston', 'Tojikistonning'], tm: ['Turkmaniston', 'Turkmanistonning'],
      tr: ['Turkiya', 'Turkiyaning'], pl: ['Polsha', 'Polshaning'], de: ['Germaniya', 'Germaniyaning'],
      fr: ['Fransiya', 'Fransiyaning'], gb: ['Buyuk Britaniya', 'Buyuk Britaniyaning'], se: ['Shvetsiya', 'Shvetsiyaning'],
      dk: ['Daniya', 'Daniyaning'], fi: ['Finlandiya', 'Finlandiyaning'], br: ['Braziliya', 'Braziliyaning'],
      us: ['AQSh', 'AQShning'],
    },
    leaderRegion: (region, nick, elo) => `${region.of} yetakchisi — ${nick}, ${elo} ELO`,
    leaderCountry: (country, region, nick, elo) => `${region.in} ${country} eng yaxshi o'yinchisi — ${nick}, ${elo} ELO`,
    youAre: pos => `Sen ${pos}-o'rindasan`,
    showAll: n => `Hammasini ko'rsatish (${n})`,
    loading: 'Reyting yuklanmoqda…',
    empty: (country, region) => `${region.of} reytingida «${country}» o'yinchilari yo'q. Boshqa regionni tanla.`,
    emptyRegion: "Reyting hozircha bo'sh.",
    badFilter: "FACEIT reytingida bunday region yoki davlat yo'q.",
    pos: '#',
    player: "O'yinchi",
    country: 'Davlat',
    level: 'Daraja',
    actions: 'Amallar',
    you: 'sen',
    compareLabel: nick => `O'zingni ${nick} bilan solishtir`,
    compareTitle: 'Men bilan solishtirish',
  },
  uk: {
    title: 'ТОП-100',
    subtitle: 'Найкращі гравці FACEIT CS2 за ELO — за регіонами та країнами',
    regionLabel: 'Регіон',
    countryLabel: 'Країна',
    allCountries: 'Усі країни',
    ourCountries: 'Наші країни',
    otherCountries: 'Інші країни',
    regions: {
      eu: { name: 'Європа', of: 'Європи', in: 'в Європі' },
      na: { name: 'Північна Америка', of: 'Північної Америки', in: 'у Північній Америці' },
      sa: { name: 'Південна Америка', of: 'Південної Америки', in: 'у Південній Америці' },
      sea: { name: 'Південно-Східна Азія', of: 'Південно-Східної Азії', in: 'у Південно-Східній Азії' },
      oce: { name: 'Океанія', of: 'Океанії', in: 'в Океанії' },
    },
    countries: {
      uz: ['Узбекистан', 'Узбекистану'], ru: ['Росія', 'Росії'], kz: ['Казахстан', 'Казахстану'],
      ua: ['Україна', 'України'], by: ['Білорусь', 'Білорусі'], kg: ['Киргизстан', 'Киргизстану'],
      az: ['Азербайджан', 'Азербайджану'], ge: ['Грузія', 'Грузії'], am: ['Вірменія', 'Вірменії'],
      tj: ['Таджикистан', 'Таджикистану'], tm: ['Туркменістан', 'Туркменістану'],
      tr: ['Туреччина', 'Туреччини'], pl: ['Польща', 'Польщі'], de: ['Німеччина', 'Німеччини'],
      fr: ['Франція', 'Франції'], gb: ['Велика Британія', 'Великої Британії'], se: ['Швеція', 'Швеції'],
      dk: ['Данія', 'Данії'], fi: ['Фінляндія', 'Фінляндії'], br: ['Бразилія', 'Бразилії'],
      us: ['США', 'США'],
    },
    leaderRegion: (region, nick, elo) => `Лідер ${region.of} — ${nick}, ${elo} ELO`,
    leaderCountry: (country, region, nick, elo) => `Найкращий гравець ${country} ${region.in} — ${nick}, ${elo} ELO`,
    youAre: pos => `Ти на ${pos}-му місці`,
    showAll: n => `Показати всіх (${n})`,
    loading: 'Завантажую рейтинг…',
    empty: (country, region) => `У рейтингу ${region.of} немає гравців з країни «${country}». Спробуй інший регіон.`,
    emptyRegion: 'Рейтинг поки порожній.',
    badFilter: 'Такого регіону чи країни немає в рейтингу FACEIT.',
    pos: '#',
    player: 'Гравець',
    country: 'Країна',
    level: 'Рівень',
    actions: 'Дії',
    you: 'ти',
    compareLabel: nick => `Порівняти себе з ${nick}`,
    compareTitle: 'Порівняти зі мною',
  },
  pt: {
    title: 'Top 100',
    subtitle: 'Os melhores jogadores de CS2 na FACEIT por ELO — por região e país',
    regionLabel: 'Região',
    countryLabel: 'País',
    allCountries: 'Todos os países',
    ourCountries: 'Em destaque',
    otherCountries: 'Outros países',
    regions: {
      eu: { name: 'Europa', of: 'da Europa', in: 'na Europa' },
      na: { name: 'América do Norte', of: 'da América do Norte', in: 'na América do Norte' },
      sa: { name: 'América do Sul', of: 'da América do Sul', in: 'na América do Sul' },
      sea: { name: 'Sudeste Asiático', of: 'do Sudeste Asiático', in: 'no Sudeste Asiático' },
      oce: { name: 'Oceania', of: 'da Oceania', in: 'na Oceania' },
    },
    countries: {
      uz: ['Uzbequistão', 'do Uzbequistão'], ru: ['Rússia', 'da Rússia'], kz: ['Cazaquistão', 'do Cazaquistão'],
      ua: ['Ucrânia', 'da Ucrânia'], by: ['Belarus', 'de Belarus'], kg: ['Quirguistão', 'do Quirguistão'],
      az: ['Azerbaijão', 'do Azerbaijão'], ge: ['Geórgia', 'da Geórgia'], am: ['Armênia', 'da Armênia'],
      tj: ['Tajiquistão', 'do Tajiquistão'], tm: ['Turcomenistão', 'do Turcomenistão'],
      tr: ['Turquia', 'da Turquia'], pl: ['Polônia', 'da Polônia'], de: ['Alemanha', 'da Alemanha'],
      fr: ['França', 'da França'], gb: ['Reino Unido', 'do Reino Unido'], se: ['Suécia', 'da Suécia'],
      dk: ['Dinamarca', 'da Dinamarca'], fi: ['Finlândia', 'da Finlândia'], br: ['Brasil', 'do Brasil'],
      us: ['EUA', 'dos EUA'],
    },
    leaderRegion: (region, nick, elo) => `Líder ${region.of} — ${nick}, ${elo} ELO`,
    leaderCountry: (country, region, nick, elo) => `Melhor jogador ${country} ${region.in} — ${nick}, ${elo} ELO`,
    youAre: pos => `Você está em #${pos}`,
    showAll: n => `Mostrar todos (${n})`,
    loading: 'Carregando o ranking…',
    empty: (country, region) => `Nenhum jogador de ${country} no ranking ${region.of}. Tente outra região.`,
    emptyRegion: 'O ranking está vazio por enquanto.',
    badFilter: 'A FACEIT não tem ranking para essa região ou país.',
    pos: '#',
    player: 'Jogador',
    country: 'País',
    level: 'Nível',
    actions: 'Ações',
    you: 'você',
    compareLabel: nick => `Comparar você com ${nick}`,
    compareTitle: 'Comparar comigo',
  },
  es: {
    title: 'Top 100',
    subtitle: 'Los mejores jugadores de CS2 en FACEIT por ELO — por región y país',
    regionLabel: 'Región',
    countryLabel: 'País',
    allCountries: 'Todos los países',
    ourCountries: 'Destacados',
    otherCountries: 'Otros países',
    regions: {
      eu: { name: 'Europa', of: 'de Europa', in: 'en Europa' },
      na: { name: 'Norteamérica', of: 'de Norteamérica', in: 'en Norteamérica' },
      sa: { name: 'Sudamérica', of: 'de Sudamérica', in: 'en Sudamérica' },
      sea: { name: 'Sudeste Asiático', of: 'del Sudeste Asiático', in: 'en el Sudeste Asiático' },
      oce: { name: 'Oceanía', of: 'de Oceanía', in: 'en Oceanía' },
    },
    countries: {
      uz: ['Uzbekistán', 'de Uzbekistán'], ru: ['Rusia', 'de Rusia'], kz: ['Kazajistán', 'de Kazajistán'],
      ua: ['Ucrania', 'de Ucrania'], by: ['Bielorrusia', 'de Bielorrusia'], kg: ['Kirguistán', 'de Kirguistán'],
      az: ['Azerbaiyán', 'de Azerbaiyán'], ge: ['Georgia', 'de Georgia'], am: ['Armenia', 'de Armenia'],
      tj: ['Tayikistán', 'de Tayikistán'], tm: ['Turkmenistán', 'de Turkmenistán'],
      tr: ['Turquía', 'de Turquía'], pl: ['Polonia', 'de Polonia'], de: ['Alemania', 'de Alemania'],
      fr: ['Francia', 'de Francia'], gb: ['Reino Unido', 'del Reino Unido'], se: ['Suecia', 'de Suecia'],
      dk: ['Dinamarca', 'de Dinamarca'], fi: ['Finlandia', 'de Finlandia'], br: ['Brasil', 'de Brasil'],
      us: ['EE. UU.', 'de EE. UU.'],
    },
    leaderRegion: (region, nick, elo) => `Líder ${region.of} — ${nick}, ${elo} ELO`,
    leaderCountry: (country, region, nick, elo) => `Mejor jugador ${country} ${region.in} — ${nick}, ${elo} ELO`,
    youAre: pos => `Estás en el puesto #${pos}`,
    showAll: n => `Mostrar todos (${n})`,
    loading: 'Cargando el ranking…',
    empty: (country, region) => `No hay jugadores de ${country} en el ranking ${region.of}. Prueba otra región.`,
    emptyRegion: 'El ranking está vacío por ahora.',
    badFilter: 'FACEIT no tiene ranking para esa región o país.',
    pos: '#',
    player: 'Jugador',
    country: 'País',
    level: 'Nivel',
    actions: 'Acciones',
    you: 'tú',
    compareLabel: nick => `Compararte con ${nick}`,
    compareTitle: 'Comparar conmigo',
  },
  de: {
    title: 'Top 100',
    subtitle: 'Die besten FACEIT-CS2-Spieler nach ELO — nach Region und Land',
    regionLabel: 'Region',
    countryLabel: 'Land',
    allCountries: 'Alle Länder',
    ourCountries: 'Hervorgehoben',
    otherCountries: 'Andere Länder',
    regions: {
      eu: { name: 'Europa', of: 'Europa', in: 'in Europa' },
      na: { name: 'Nordamerika', of: 'Nordamerika', in: 'in Nordamerika' },
      sa: { name: 'Südamerika', of: 'Südamerika', in: 'in Südamerika' },
      sea: { name: 'Südostasien', of: 'Südostasien', in: 'in Südostasien' },
      oce: { name: 'Ozeanien', of: 'Ozeanien', in: 'in Ozeanien' },
    },
    countries: {
      uz: ['Usbekistan', 'aus Usbekistan'], ru: ['Russland', 'aus Russland'], kz: ['Kasachstan', 'aus Kasachstan'],
      ua: ['Ukraine', 'aus der Ukraine'], by: ['Belarus', 'aus Belarus'], kg: ['Kirgisistan', 'aus Kirgisistan'],
      az: ['Aserbaidschan', 'aus Aserbaidschan'], ge: ['Georgien', 'aus Georgien'], am: ['Armenien', 'aus Armenien'],
      tj: ['Tadschikistan', 'aus Tadschikistan'], tm: ['Turkmenistan', 'aus Turkmenistan'],
      tr: ['Türkei', 'aus der Türkei'], pl: ['Polen', 'aus Polen'], de: ['Deutschland', 'aus Deutschland'],
      fr: ['Frankreich', 'aus Frankreich'], gb: ['Großbritannien', 'aus Großbritannien'], se: ['Schweden', 'aus Schweden'],
      dk: ['Dänemark', 'aus Dänemark'], fi: ['Finnland', 'aus Finnland'], br: ['Brasilien', 'aus Brasilien'],
      us: ['USA', 'aus den USA'],
    },
    leaderRegion: (region, nick, elo) => `Nr. 1 in ${region.of} — ${nick}, ${elo} ELO`,
    leaderCountry: (country, region, nick, elo) => `Bester Spieler ${country} ${region.in} — ${nick}, ${elo} ELO`,
    youAre: pos => `Du bist auf Platz ${pos}`,
    showAll: n => `Alle ${n} anzeigen`,
    loading: 'Lade die Rangliste…',
    empty: (country, region) => `Keine Spieler aus „${country}“ in der Rangliste für ${region.name}. Probier eine andere Region.`,
    emptyRegion: 'Die Rangliste ist noch leer.',
    badFilter: 'FACEIT hat keine Rangliste für diese Region oder dieses Land.',
    pos: '#',
    player: 'Spieler',
    country: 'Land',
    level: 'Level',
    actions: 'Aktionen',
    you: 'du',
    compareLabel: nick => `Dich mit ${nick} vergleichen`,
    compareTitle: 'Mit mir vergleichen',
  },
  pl: {
    title: 'TOP 100',
    subtitle: 'Najlepsi gracze FACEIT CS2 według ELO — według regionów i krajów',
    regionLabel: 'Region',
    countryLabel: 'Kraj',
    allCountries: 'Wszystkie kraje',
    ourCountries: 'Wyróżnione',
    otherCountries: 'Inne kraje',
    regions: {
      eu: { name: 'Europa', of: 'Europy', in: 'w Europie' },
      na: { name: 'Ameryka Północna', of: 'Ameryki Północnej', in: 'w Ameryce Północnej' },
      sa: { name: 'Ameryka Południowa', of: 'Ameryki Południowej', in: 'w Ameryce Południowej' },
      sea: { name: 'Azja Południowo-Wschodnia', of: 'Azji Południowo-Wschodniej', in: 'w Azji Południowo-Wschodniej' },
      oce: { name: 'Oceania', of: 'Oceanii', in: 'w Oceanii' },
    },
    countries: {
      uz: ['Uzbekistan', 'z Uzbekistanu'], ru: ['Rosja', 'z Rosji'], kz: ['Kazachstan', 'z Kazachstanu'],
      ua: ['Ukraina', 'z Ukrainy'], by: ['Białoruś', 'z Białorusi'], kg: ['Kirgistan', 'z Kirgistanu'],
      az: ['Azerbejdżan', 'z Azerbejdżanu'], ge: ['Gruzja', 'z Gruzji'], am: ['Armenia', 'z Armenii'],
      tj: ['Tadżykistan', 'z Tadżykistanu'], tm: ['Turkmenistan', 'z Turkmenistanu'],
      tr: ['Turcja', 'z Turcji'], pl: ['Polska', 'z Polski'], de: ['Niemcy', 'z Niemiec'],
      fr: ['Francja', 'z Francji'], gb: ['Wielka Brytania', 'z Wielkiej Brytanii'], se: ['Szwecja', 'ze Szwecji'],
      dk: ['Dania', 'z Danii'], fi: ['Finlandia', 'z Finlandii'], br: ['Brazylia', 'z Brazylii'],
      us: ['USA', 'z USA'],
    },
    leaderRegion: (region, nick, elo) => `Lider ${region.of} — ${nick}, ${elo} ELO`,
    leaderCountry: (country, region, nick, elo) => `Najlepszy gracz ${country} ${region.in} — ${nick}, ${elo} ELO`,
    youAre: pos => `Jesteś na ${pos}. miejscu`,
    showAll: n => `Pokaż wszystkich (${n})`,
    loading: 'Wczytuję ranking…',
    empty: (country, region) => `W rankingu ${region.of} nie ma graczy z kraju „${country}”. Spróbuj innego regionu.`,
    emptyRegion: 'Ranking jest na razie pusty.',
    badFilter: 'W rankingu FACEIT nie ma takiego regionu ani kraju.',
    pos: '#',
    player: 'Gracz',
    country: 'Kraj',
    level: 'Poziom',
    actions: 'Akcje',
    you: 'ty',
    compareLabel: nick => `Porównaj się z ${nick}`,
    compareTitle: 'Porównaj ze mną',
  },
  tr: {
    title: 'TOP 100',
    subtitle: "ELO'ya göre en iyi FACEIT CS2 oyuncuları — bölge ve ülkeye göre",
    regionLabel: 'Bölge',
    countryLabel: 'Ülke',
    allCountries: 'Tüm ülkeler',
    ourCountries: 'Öne çıkanlar',
    otherCountries: 'Diğer ülkeler',
    regions: {
      eu: { name: 'Avrupa', of: 'Avrupa', in: "Avrupa'da" },
      na: { name: 'Kuzey Amerika', of: 'Kuzey Amerika', in: "Kuzey Amerika'da" },
      sa: { name: 'Güney Amerika', of: 'Güney Amerika', in: "Güney Amerika'da" },
      sea: { name: 'Güneydoğu Asya', of: 'Güneydoğu Asya', in: "Güneydoğu Asya'da" },
      oce: { name: 'Okyanusya', of: 'Okyanusya', in: "Okyanusya'da" },
    },
    countries: {
      uz: ['Özbekistan', "Özbekistan'ın"], ru: ['Rusya', "Rusya'nın"], kz: ['Kazakistan', "Kazakistan'ın"],
      ua: ['Ukrayna', "Ukrayna'nın"], by: ['Belarus', "Belarus'un"], kg: ['Kırgızistan', "Kırgızistan'ın"],
      az: ['Azerbaycan', "Azerbaycan'ın"], ge: ['Gürcistan', "Gürcistan'ın"], am: ['Ermenistan', "Ermenistan'ın"],
      tj: ['Tacikistan', "Tacikistan'ın"], tm: ['Türkmenistan', "Türkmenistan'ın"],
      tr: ['Türkiye', "Türkiye'nin"], pl: ['Polonya', "Polonya'nın"], de: ['Almanya', "Almanya'nın"],
      fr: ['Fransa', "Fransa'nın"], gb: ['Birleşik Krallık', "Birleşik Krallık'ın"], se: ['İsveç', "İsveç'in"],
      dk: ['Danimarka', "Danimarka'nın"], fi: ['Finlandiya', "Finlandiya'nın"], br: ['Brezilya', "Brezilya'nın"],
      us: ['ABD', "ABD'nin"],
    },
    leaderRegion: (region, nick, elo) => `${region.of} lideri — ${nick}, ${elo} ELO`,
    leaderCountry: (country, region, nick, elo) => `${region.in} ${country} en iyi oyuncusu — ${nick}, ${elo} ELO`,
    youAre: pos => `${pos}. sıradasın`,
    showAll: n => `Tümünü göster (${n})`,
    loading: 'Sıralama yükleniyor…',
    empty: (country, region) => `${region.name} sıralamasında "${country}" oyuncusu yok. Başka bir bölge dene.`,
    emptyRegion: 'Sıralama şimdilik boş.',
    badFilter: "FACEIT sıralamasında böyle bir bölge ya da ülke yok.",
    pos: '#',
    player: 'Oyuncu',
    country: 'Ülke',
    level: 'Seviye',
    actions: 'İşlemler',
    you: 'sen',
    compareLabel: nick => `Kendini ${nick} ile karşılaştır`,
    compareTitle: 'Benimle karşılaştır',
  },
}

// Адрес страницы рейтинга: /top/eu, /top/eu?country=uz (на английском — /en/top/...).
function topHref(region, country) {
  return `${pageHref('top')}/${region}${country ? `?country=${country}` : ''}`
}

// region — регион из адреса ('eu', 'na'...), country — код страны или ''.
// Меняем фильтр — меняем адрес, а App создаёт страницу заново с новыми props.
export default function Top({ region: regionProp = 'eu', country: countryProp = '' }) {
  const t = useT(T)
  const { me } = useAuth() ?? {}
  const region = REGIONS.includes(regionProp?.toLowerCase()) ? regionProp.toLowerCase() : 'eu'
  const country = (countryProp || '').toLowerCase()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  // Сначала первые 25 — сто строк подряд на телефоне слишком длинно.
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    let ignore = false
    const q = `region=${region.toUpperCase()}${country ? `&country=${encodeURIComponent(country)}` : ''}`
    getJSON(`/api/top?${q}`)
      .then(d => { if (!ignore) setData(d) })
      .catch(err => {
        if (ignore) return
        // 400 — регион или страна не подошли. Запоминаем ключ текста, остальное — как есть.
        setError(err.status === 400 ? 'badFilter' : err.message)
      })
      .finally(() => { if (!ignore) setLoading(false) })
    return () => { ignore = true }
  }, [region, country])

  const regionText = t.regions[region]
  // Название страны: из нашего списка, иначе просто код (страну могли вписать в адрес руками).
  const countryNames = t.countries[country] ?? [country.toUpperCase(), country.toUpperCase()]
  const players = data?.players ?? []
  const leader = players[0]
  const myNick = me?.faceit_nickname?.toLowerCase()
  const mine = myNick ? players.find(p => p.nickname.toLowerCase() === myNick) : null
  // Ты ниже 25-го места — показываем сразу всех, чтобы было видно свою строку.
  const shown = showAll || mine?.position > SHOWN ? players : players.slice(0, SHOWN)

  const selectClass = 'h-12 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-[15px] text-white outline-none'

  return (
    <div className="flex flex-col gap-7">
      <RankingsSwitch active="top" />
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl font-extrabold tracking-tight">{t.title}</h1>
        <p className="text-muted">{t.subtitle}</p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="max-w-full overflow-x-auto">
          <Segmented label={t.regionLabel} value={region}
            onChange={r => go(topHref(r, country))}
            options={REGIONS.map(r => ({ value: r, label: r.toUpperCase() }))} />
        </div>
        <label className="flex flex-col gap-2 text-sm text-muted">
          {t.countryLabel}
          <select value={country} onChange={e => go(topHref(region, e.target.value))} className={selectClass}>
            <option value="" className="bg-ink">{t.allCountries}</option>
            <optgroup label={t.ourCountries} className="bg-ink">
              {COUNTRIES_MAIN.map(c => <option key={c} value={c} className="bg-ink">{t.countries[c][0]}</option>)}
            </optgroup>
            <optgroup label={t.otherCountries} className="bg-ink">
              {COUNTRIES_OTHER.map(c => <option key={c} value={c} className="bg-ink">{t.countries[c][0]}</option>)}
            </optgroup>
            {/* Страна из адреса, которой нет в списке, — добавляем, чтобы select её показал. */}
            {country && !t.countries[country] && <option value={country} className="bg-ink">{country.toUpperCase()}</option>}
          </select>
        </label>
      </div>

      {error && <Card className="px-6 py-5 text-soft">{t[error] ?? error}</Card>}

      {loading && <p className="text-muted">{t.loading}</p>}

      {data && players.length === 0 && (
        <Card className="px-6 py-8 text-center text-muted">
          {country ? t.empty(countryNames[0], regionText) : t.emptyRegion}
        </Card>
      )}

      {leader && (
        <>
          {/* Лидер и так первый в таблице — отдельной карточкой показываем только твоё место. */}
          {mine && <p className="text-sm font-semibold text-accent">{t.youAre(mine.position)}</p>}

          <Card className="p-4 sm:p-7">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="text-left text-muted">
                    <th scope="col" className="w-10 px-2 py-3 font-medium">{t.pos}</th>
                    <th scope="col" className="px-2 py-3 font-medium">{t.player}</th>
                    <th scope="col" className="hidden px-2 py-3 font-medium sm:table-cell">{t.country}</th>
                    <th scope="col" className="px-2 py-3 text-right font-medium">ELO</th>
                    {me?.faceit_nickname && (
                      <th scope="col" className="px-2 py-3"><span className="sr-only">{t.actions}</span></th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {shown.map(p => {
                    const isMe = p.nickname.toLowerCase() === myNick
                    return (
                      <tr key={p.player_id} className={`border-t border-white/5 ${isMe ? 'bg-accent/10' : ''}`}>
                        <td className={`px-2 py-3 tabular-nums ${p.position <= 3 ? 'font-bold text-accent' : 'text-soft'}`}>
                          {p.position}
                        </td>
                        {/* w-full — столбцу с ником всё свободное место; на телефоне страна и уровень — строкой под ником. */}
                        <td className="w-full max-w-0 px-2 py-0.5">
                          <span className="flex min-w-0 items-center gap-2.5">
                            <a href={playerHref(p.nickname)} className="flex min-h-11 min-w-0 flex-col justify-center font-semibold hover:text-accent">
                              <span className="truncate">{p.nickname}</span>
                              <span className="text-xs font-normal text-muted sm:hidden">{(p.country || '').toUpperCase()}</span>
                            </a>
                            {isMe && <span className="rounded-md bg-white/5 px-2 py-0.5 text-xs text-soft">{t.you}</span>}
                          </span>
                        </td>
                        <td className="hidden px-2 py-3 sm:table-cell">
                          <span title={t.countries[p.country]?.[0]}
                            className="rounded-md bg-white/5 px-2 py-0.5 text-xs font-semibold text-soft">
                            {(p.country || '').toUpperCase()}
                          </span>
                        </td>
                        <td className="px-2 py-3 text-right font-display font-bold tabular-nums">{p.faceit_elo}</td>
                        {me?.faceit_nickname && (
                          <td className="px-2 py-1.5">
                            <div className="flex justify-end">
                              {!isMe && (
                                <a href={compareHref(me.faceit_nickname, p.nickname)}
                                  aria-label={t.compareLabel(p.nickname)} title={t.compareTitle}
                                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 text-muted hover:text-accent">
                                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                                    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <path d="M7 4L3 8l4 4M3 8h13M17 20l4-4-4-4M21 16H8" />
                                  </svg>
                                </a>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            {shown.length < players.length && (
              <button type="button" onClick={() => setShowAll(true)}
                className="mt-3 h-11 w-full rounded-xl border border-white/10 text-sm font-semibold text-soft hover:text-white">
                {t.showAll(players.length)}
              </button>
            )}
          </Card>
        </>
      )}
    </div>
  )
}
