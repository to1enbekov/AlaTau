export function initTheme() {
  const media = matchMedia('(prefers-color-scheme: dark)')
  const apply = () => {
    const preference = localStorage.getItem('theme') || 'auto'
    const scheme = preference === 'auto' ? (media.matches ? 'dark' : 'light') : preference
    document.documentElement.classList.toggle('dark', scheme === 'dark')
    document.documentElement.style.colorScheme = scheme
  }
  apply()
  media.addEventListener('change', apply)
  window.addEventListener('theme', apply)
}
