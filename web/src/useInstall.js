import { useEffect, useState } from 'react'

// Установка сайта как приложения (PWA).
// Android / Chrome / Edge: браузер присылает событие beforeinstallprompt — сохраняем его и по кнопке
// показываем системное окно «Установить». На iPhone такого события нет: там только
// «Поделиться → На экран «Домой»», поэтому для iOS отдаём подсказку (ios = true).
export function useInstall() {
  const [prompt, setPrompt] = useState(null)
  const [installed, setInstalled] = useState(
    () => window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true,
  )

  useEffect(() => {
    const onPrompt = e => { e.preventDefault(); setPrompt(e) }
    const onInstalled = () => { setInstalled(true); setPrompt(null) }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent)
  async function install() {
    if (!prompt) return
    prompt.prompt()
    await prompt.userChoice.catch(() => null)
    setPrompt(null) // второй раз то же событие использовать нельзя
  }
  return { canInstall: !installed && prompt !== null, iosHint: !installed && ios, install }
}
