export function isStrongBootstrapToken(value?: string): value is string {
  return Boolean(value && value.length >= 32 && new Set(value).size >= 8 &&
    !/(change.?me|replace.?me|your.?secret|dev.?secret|test.?secret|sample|example|password)/i.test(value))
}
