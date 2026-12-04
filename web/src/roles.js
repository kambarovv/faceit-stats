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
}
