import { useState } from 'react';
import { View, Pressable, TextInput } from 'react-native';
import { MatrixBlockCard, type MatrixBlock } from './matrix-block-card';
import { SlideOutDrawer } from './slide-out-drawer';
import { ThemedText } from '@/components/themed-text';
import { MatrixCardGrid } from './matrix-card-grid';
const types: MatrixBlock['type'][] = ['heading_text', 'image_gallery', 'quote', 'kpi_grid', 'cta_banner', 'rich_embed'];
let blockSequence = 0;
const nextBlockId = () => `matrix-${++blockSequence}`;
export function MatrixFieldEditor({ value, onChange }: { value: unknown; onChange: (value: MatrixBlock[]) => void }) {
  const blocks = Array.isArray(value) ? value as MatrixBlock[] : [];
  const [editing, setEditing] = useState(''), [collapsed, setCollapsed] = useState(false),[mode,setMode]=useState<'Blocs'|'Cartes'|'Index'>('Blocs'),[search,setSearch]=useState('');
  const commit = (next: MatrixBlock[]) => onChange(next);
  const shift = (index: number, delta: number) => {
    const next = [...blocks], target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]]; commit(next);
  };
  const add = (type: MatrixBlock['type']) => commit([...blocks, { id: nextBlockId(), type, enabled: true }]);
  const selected = blocks.find(block => block.id === editing);
  const updateContent = (content: string) => commit(blocks.map(block => block.id === editing ? { ...block, content } : block));
  return <View>
    <View style={{flexDirection:'row',gap:8}}>{(['Blocs','Cartes','Index'] as const).map(item=><Pressable key={item} {...{ 'aria-pressed': mode === item }} accessibilityRole="button" accessibilityLabel={item} accessibilityState={{ selected: mode === item }} onPress={()=>setMode(item)}><ThemedText>{item===mode?'● ':''}{item}</ThemedText></Pressable>)}</View>
    {mode==='Cartes'?<MatrixCardGrid blocks={blocks} onOpen={setEditing}/>:null}
    {mode==='Index'?<View><TextInput placeholder="Search blocks" value={search} onChangeText={setSearch}/>{blocks.filter(block=>(block.content??block.type).toLowerCase().includes(search.toLowerCase())).map(block=><Pressable key={block.id} onPress={()=>setEditing(block.id)}><ThemedText>{block.type} · {block.content||'Untitled'}</ThemedText></Pressable>)}</View>:null}
    <Pressable accessibilityRole="button" onPress={() => setCollapsed(!collapsed)}><ThemedText>{collapsed ? 'Expand all' : 'Collapse all'}</ThemedText></Pressable>
    {mode==='Blocs'&&!collapsed && blocks.map((block, index) => <MatrixBlockCard key={block.id} block={block}
      onMove={delta => shift(index, delta)} onToggle={() => commit(blocks.map(item => item.id === block.id ? { ...item, enabled: !item.enabled } : item))}
      onDuplicate={() => commit([...blocks.slice(0, index + 1), { ...block, id: nextBlockId() }, ...blocks.slice(index + 1)])}
      onEdit={() => setEditing(block.id)} />)}
    {types.map(type => <Pressable accessibilityRole="button" key={type} onPress={() => add(type)}><ThemedText>+ {type}</ThemedText></Pressable>)}
    <SlideOutDrawer visible={Boolean(editing)} title="Linked item" onClose={() => setEditing('')}>
      <TextInput accessibilityLabel="Block content" value={selected?.content ?? ''} onChangeText={updateContent} />
    </SlideOutDrawer>
  </View>;
}
