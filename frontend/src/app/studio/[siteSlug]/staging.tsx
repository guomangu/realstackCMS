import { useCallback, useState } from 'react'
import { View } from 'react-native'
import { ScreenShell } from '@/cms/studio/screen-shell'
import { StudioBtn } from '@/cms/studio/studio-btn'
import { useStudioSiteSlug } from '@/cms/studio/use-studio-site-slug'
import { useCmsQuery } from '@/cms/hooks/use-cms-query'
import { cmsHeadlessCollab } from '@/cms/api/cms-headless-collab-client'
import { useTheme } from '@/hooks/use-theme'
import { ThemedText } from '@/components/themed-text'

export default function StagingScreen() {
  const slug = useStudioSiteSlug()
  const [feedback, setFeedback] = useState('')
  const env = useCmsQuery(useCallback(() => cmsHeadlessCollab.staging(slug), [slug]), `staging:${slug}`)
  const diff = useCmsQuery(useCallback(() => cmsHeadlessCollab.diff(slug), [slug]), `staging-diff:${slug}`)
  const latest = (name: string) => env.data?.items.find((item) => item.environment === name)
  const capture = async (name: string) => {
    try { await cmsHeadlessCollab.snapshot(slug, name); env.reload(); diff.reload(); setFeedback(`${name} snapshot captured`) }
    catch { setFeedback('Snapshot failed') }
  }
  const promote = async (name: string) => {
    const snapshot = latest(name === 'production' ? 'staging' : 'draft')
    if (!snapshot) { setFeedback('Capture a snapshot before promoting'); return }
    try { await cmsHeadlessCollab.promote(slug, snapshot.id, name); env.reload(); setFeedback(`${name} promoted`) }
    catch { setFeedback('Promotion failed') }
  }
  return <ScreenShell title="Content Staging"><EnvironmentCards items={env.data?.items ?? []} onCapture={name => void capture(name)} onPromote={name => void promote(name)} /><ThemedText>Draft → staging → production diff</ThemedText><ThemedText>{JSON.stringify(diff.data ?? {})}</ThemedText><ThemedText>{feedback}</ThemedText></ScreenShell>
}

function EnvironmentCards({ items, onCapture, onPromote }: { items: { id: string; environment: string; updatedAt?: string }[]; onCapture: (name: string) => void; onPromote: (name: string) => void }) {
  const theme = useTheme()
  const latest = (name: string) => items.find((item) => item.environment === name)
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{['draft', 'staging', 'production'].map((name) => <View key={name} testID={`staging-card-${name}`} style={{ padding: 18, backgroundColor: theme.backgroundElement, borderWidth: 1, borderColor: theme.border }}><ThemedText>{name}</ThemedText><ThemedText>{latest(name)?.updatedAt ?? 'No snapshot'}</ThemedText><StudioBtn onPress={() => onCapture(name)}><ThemedText>Capture snapshot</ThemedText></StudioBtn><StudioBtn onPress={() => onPromote(name)}><ThemedText>Promote latest</ThemedText></StudioBtn></View>)}</View>
}
