// Названия ролей для интерфейса, на двух языках: const roles = useT(ROLES); roles[player.role].
// Отдельный файл, а не ui.jsx: файл с компонентами должен экспортировать только компоненты
// (иначе ломается Fast Refresh).
export const ROLES = {
  ru: {
    rifler: 'Райфлер',
    sniper: 'Снайпер',
    entry: 'Энтри',
    support: 'Саппорт',
  },
  en: {
    rifler: 'Rifler',
    sniper: 'Sniper',
    entry: 'Entry',
    support: 'Support',
  },
  uz: {
    rifler: 'Rifler',
    sniper: 'Snayper',
    entry: 'Entry',
    support: 'Support',
  },
  uk: {
    rifler: 'Райфлер',
    sniper: 'Снайпер',
    entry: 'Ентрі',
    support: 'Саппорт',
  },
  pt: {
    rifler: 'Rifler',
    sniper: 'AWPer',
    entry: 'Entry',
    support: 'Suporte',
  },
  es: {
    rifler: 'Rifler',
    sniper: 'AWPer',
    entry: 'Entry',
    support: 'Support',
  },
  de: {
    rifler: 'Rifler',
    sniper: 'AWPer',
    entry: 'Entry',
    support: 'Support',
  },
  pl: {
    rifler: 'Rifler',
    sniper: 'Snajper',
    entry: 'Entry',
    support: 'Support',
  },
  tr: {
    rifler: 'Rifler',
    sniper: 'AWP\'ci',
    entry: 'Entry',
    support: 'Support',
  },
}
