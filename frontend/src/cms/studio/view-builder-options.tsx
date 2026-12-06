import { View } from 'react-native';
import { StudioBtn } from './studio-btn';
import { ThemedText } from '@/components/themed-text';
import { ChoiceRow } from './choice-row';
export function ViewBuilderOptions({ logic, setLogic, contextual, setContextual, mode, setMode, pageSize, setPageSize, page, setPage }: { logic: string; setLogic: (value: string) => void; contextual: string[]; setContextual: (value: string[]) => void; mode: string; setMode: (value: string) => void; pageSize: string; setPageSize: (value: string) => void; page: number; setPage: (value: number) => void }) {
  const toggle = (value: string) => setContextual(contextual.includes(value) ? contextual.filter((item) => item !== value) : [...contextual, value]);
  return <View style={{ gap: 8 }}><ChoiceRow options={['ET', 'OU']} selected={logic} onSelect={setLogic} /><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{['Exclure courant', 'Champ de route'].map((value) => <StudioBtn key={value} onPress={() => toggle(value)}><ThemedText>{contextual.includes(value) ? '✓ ' : ''}{value}</ThemedText></StudioBtn>)}</View><ChoiceRow options={['card', 'teaser', 'mini_card', 'row', 'slot_template']} selected={mode} onSelect={setMode} /><ChoiceRow options={['10', '20', '50']} selected={pageSize} onSelect={setPageSize} /><View style={{ flexDirection: 'row', gap: 8 }}><StudioBtn disabled={page === 0} onPress={() => setPage(Math.max(0, page - 1))}><ThemedText>Page précédente</ThemedText></StudioBtn><StudioBtn onPress={() => setPage(page + 1)}><ThemedText>Page suivante</ThemedText></StudioBtn></View></View>;
}
