/** Le proxy de développement demande une API de même origine pour Studio. */
export function runtimeEnvScript(apiUrl, sameOrigin) {
  const base = sameOrigin ? '/' : apiUrl
  if (!base) return ''
  const json = JSON.stringify({ API_BASE_URL: base }).replace(/<\//g, '<\\/')
  return `<script>window.__RS_ENV__=${json}</script>`
}
