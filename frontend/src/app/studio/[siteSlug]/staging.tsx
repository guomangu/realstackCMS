import { useCallback, useState } from 'react'
import { View } from 'react-native'
import { ScreenShell } from '@/cms/studio/screen-shell'
import { StudioBtn } from '@/cms/studio/studio-btn'
import { useStudioSiteSlug } from '@/cms/studio/use-studio-site-slug'
import { useCmsQuery } from '@/cms/hooks/use-cms-query'
import { cmsHeadlessCollab } from '@/cms/api/cms-headless-collab-client'
import { craftTokens } from '@/constants/craft-tokens'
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
  return <ScreenShell title="Content Staging"><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{['draft', 'staging', 'production'].map((name) => <View key={name} style={{ padding: 18, backgroundColor: craftTokens.card, borderWidth: 1, borderColor: craftTokens.border }}><ThemedText>{name}</ThemedText><ThemedText>{latest(name)?.updatedAt ?? 'No snapshot'}</ThemedText><StudioBtn onPress={() => void capture(name)}><ThemedText>Capture snapshot</ThemedText></StudioBtn><StudioBtn onPress={() => void promote(name)}><ThemedText>Promote latest</ThemedText></StudioBtn></View>)}</View><ThemedText>Draft → staging → production diff</ThemedText><ThemedText>{JSON.stringify(diff.data ?? {})}</ThemedText><ThemedText>{feedback}</ThemedText></ScreenShell>
}
