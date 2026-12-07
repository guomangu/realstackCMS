const modes = ['dark', 'dim', 'light']

export function resolveVisitorThemeMode(defaultMode, visitorOverride) {
  return modes.includes(visitorOverride) ? visitorOverride : modes.includes(defaultMode) ? defaultMode : 'light'
}

export function normalizeThemeSwitcherNode(node) {
  if (!node || typeof node !== 'object' || Array.isArray(node)) return null
  if (![node.type, node.component, node.name].includes('ui.theme_switcher')) return null
  const props = node.resolvedProps ?? node.props
  const normalizedProps = props && typeof props === 'object' && !Array.isArray(props) ? props : {}
  const rest = { ...node }
  delete rest.component
  delete rest.name
  delete rest.resolvedProps
  return { ...rest, type: 'ThemeSwitcher', props: normalizedProps, children: Array.isArray(node.children) ? node.children : [] }
}
