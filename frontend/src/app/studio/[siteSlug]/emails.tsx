import { useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { Pressable, TextInput, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { GlassSurface } from '@/components/glass-surface';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { EmailCampaign, compileEmailBlocks, createEmailCampaign, listEmailCampaigns, sendEmailCampaign } from '@/cms/api/cms-emails-client';

type Block = { type: 'heading' | 'paragraph' | 'button'; text: string; url?: string };
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] ?? char));

export default function EmailsScreen() {
  const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>();
  const [items, setItems] = useState<EmailCampaign[]>([]); const [subject, setSubject] = useState(''); const [blockUrl, setBlockUrl] = useState('');
  const [to, setTo] = useState(''); const [digest, setDigest] = useState(false); const [workflow, setWorkflow] = useState('Nouvel abonné');
  const [blocks, setBlocks] = useState<Block[]>([]); const [blockText, setBlockText] = useState(''); const [blockType, setBlockType] = useState<Block['type']>('paragraph');
  const load = () => listEmailCampaigns(siteSlug).then((result) => setItems(result.items ?? [])).catch(() => {});
  useEffect(() => { void load(); }, [siteSlug]);
  const html = useMemo(() => blocks.map((block) => {const text=escapeHtml(block.text);if(block.type==='heading')return `<h2>${text}</h2>`;if(block.type==='button'){const href=/^https?:\/\//i.test(block.url??'')?escapeHtml(block.url!):'#';return `<p><a href="${href}">${text}</a></p>`;}return `<p>${text}</p>`;}).join('\n'), [blocks]);
  const create = async () => { const slug = subject.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); if (!slug || !blocks.length || (blocks.some(block=>block.type==='button'&&!/^https?:\/\//i.test(block.url??'')))) return;
    const compiled=await compileEmailBlocks(siteSlug,blocks.map(block=>block.type==='heading'?{type:'hero',title:block.text}:block.type==='button'?{type:'cta',label:block.text,href:block.url!}:{type:'text',text:block.text}));
    await createEmailCampaign(siteSlug, { slug, subject: subject.trim(), htmlBody: compiled.html, textBody: compiled.text }); setSubject(''); setBlocks([]); void load();
  };
  const addBlock = () => { if (!blockText.trim() || (blockType==='button'&&!/^https?:\/\//i.test(blockUrl))) return; setBlocks((current) => [...current, { type: blockType, text: blockText.trim(), ...(blockType==='button'?{url:blockUrl.trim()}: {}) }]); setBlockText(''); setBlockUrl(''); };
  return <ScreenShell title="Campagnes e-mail"><View style={{ width: '100%', gap: 12 }}>
    <GlassSurface style={{ gap: 8 }}><ThemedText type="subtitle">Workflows & digest</ThemedText><TextInput value={workflow} onChangeText={setWorkflow} placeholder="Déclencheur du workflow"/><StudioBtn onPress={() => setDigest(!digest)}><ThemedText>{digest ? 'Digest hebdomadaire activé' : 'Activer le digest hebdomadaire'}</ThemedText></StudioBtn><ThemedText>Workflow : {workflow || 'aucun déclencheur'}</ThemedText></GlassSurface>
    <GlassSurface style={{ gap: 8 }}><ThemedText type="subtitle">Visual Email Block Builder</ThemedText><TextInput value={subject} onChangeText={setSubject} placeholder="Objet de l’e-mail"/>
      <View style={{ flexDirection: 'row', gap: 8 }}>{(['heading', 'paragraph', 'button'] as const).map((type) => <Pressable key={type} accessibilityRole="button" onPress={() => setBlockType(type)}><ThemedText>{blockType === type ? '● ' : ''}{type}</ThemedText></Pressable>)}</View>
      <TextInput value={blockText} onChangeText={setBlockText} placeholder="Texte du bloc"/>{blockType==='button'?<TextInput value={blockUrl} onChangeText={setBlockUrl} placeholder="URL HTTPS du bouton"/>:null}<StudioBtn onPress={addBlock}><ThemedText>Ajouter le bloc</ThemedText></StudioBtn>
      {blocks.map((block, index) => <ThemedText key={`${block.type}-${index}`}>{index + 1}. {block.type}: {block.text}</ThemedText>)}
      <ThemedText type="subtitle">Safe HTML preview</ThemedText><TextInput accessibilityLabel="Safe HTML preview" editable={false} multiline value={html} style={{ minHeight: 100, padding: 10 }}/>
      <StudioBtn onPress={create}><ThemedText>Créer la campagne</ThemedText></StudioBtn>
    </GlassSurface>
    {items.map((campaign) => <GlassSurface key={campaign.id}><ThemedText>{campaign.subject}</ThemedText><TextInput value={to} onChangeText={setTo} placeholder="E-mail de test" keyboardType="email-address"/><StudioBtn onPress={() => { if (to.includes('@')) void sendEmailCampaign(siteSlug, campaign.id, to).then(load); }}><ThemedText>Envoyer un test</ThemedText></StudioBtn></GlassSurface>)}
  </View></ScreenShell>;
}
