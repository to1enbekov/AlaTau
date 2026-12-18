let deferred
export function captureInstall() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e
  })
}
export async function promptInstall() {
  if (!deferred) return false
  await deferred.prompt()
  deferred = null
  return true
}
