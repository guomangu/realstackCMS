import React from 'react'

export const Link = ({ children }: { children: React.ReactNode }) => React.createElement(React.Fragment, null, children)
export const Slot = () => null
export const Stack = Object.assign(() => null, { Screen: () => null })
export const Tabs = Object.assign(() => null, { Screen: () => null })
export const useLocalSearchParams = () => ({})
export const useRouter = () => ({ push: () => undefined, replace: () => undefined, back: () => undefined })
