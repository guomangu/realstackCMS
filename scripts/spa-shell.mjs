const ROOT_BEFORE_ENTRY = /(<div\b(?=[^>]*\bid\s*=\s*["']root["'])[^>]*>)[\s\S]*?(<\/div\s*>)(?=\s*<script\b(?=[^>]*\bsrc\s*=\s*["']\/_expo\/static\/js\/))/i

export function createSpaShell(html) {
  if (!ROOT_BEFORE_ENTRY.test(html)) {
    throw new Error('Expo static HTML is missing its root container or entry bundle')
  }
  const shell = html.replace(ROOT_BEFORE_ENTRY, '$1$2')
  return shell.replace(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi, (script, attributes, body) => {
    const reactMarker = /\bid\s*=\s*["']_R_["']/i.test(attributes)
    return reactMarker || body.includes('__EXPO_ROUTER_HYDRATE__') ? '' : script
  })
}
