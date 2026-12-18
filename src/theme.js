export function initTheme() {
  const media = matchMedia('(prefers-color-scheme: dark)')
  const tg = window.Telegram?.WebApp
  const apply = () => {
    const preference = localStorage.getItem('theme') || 'auto'
    const scheme =
      preference === 'auto'
        ? (tg?.initData && tg.colorScheme) || (media.matches ? 'dark' : 'light')
        : preference
    document.documentElement.classList.toggle('dark', scheme === 'dark')
    document.documentElement.style.colorScheme = scheme
  }
  apply()
  media.addEventListener('change', apply)
  window.addEventListener('theme', apply)
  tg?.onEvent('themeChanged', apply)
}
