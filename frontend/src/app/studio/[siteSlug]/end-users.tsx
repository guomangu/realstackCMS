import { useCallback, useState } from 'react';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { View } from 'react-native';
import { useStudioSiteSlug } from '@/cms/studio/use-studio-site-slug';
import { FormField } from '@/cms/studio/form-field';
import { ChoiceRow } from '@/cms/studio/choice-row';
import { AsyncSection } from '@/components/async-section';
import { ThemedText } from '@/components/themed-text';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { cmsEndUsers } from '@/cms/api/cms-end-users-client';
import { cmsAdmin } from '@/cms/api/cms-admin-client';
const quickRoles = ['member', 'contributor', 'moderator', 'editor'];
export default function EndUsersScreen() {
  const slug = useStudioSiteSlug(); const [tab, setTab] = useState('Comptes'); const [email, setEmail] = useState(''); const [name, setName] = useState(''); const [permissions, setPermissions] = useState('read:public'); const [entity, setEntity] = useState('');
  const users = useCmsQuery(useCallback((signal: AbortSignal) => cmsEndUsers.list(slug, signal), [slug]), `end-users:${slug}`);
  const roles = useCmsQuery(useCallback((signal: AbortSignal) => cmsEndUsers.listRoles(slug, signal), [slug]), `end-user-roles:${slug}`);
  const entities = useCmsQuery(useCallback((signal: AbortSignal) => cmsAdmin.listEntityTypes(slug, signal), [slug]), `entity-types:${slug}`);
  const saveUser = async () => { await cmsEndUsers.create(slug, { email, roleId: entity || undefined }); setEmail(''); users.reload(); };
  const saveRole = async () => { await cmsEndUsers.saveRole(slug, { name, permissions: permissions.split(',').map((item) => item.trim()).filter(Boolean) }); setName(''); roles.reload(); };
  const chooseEntity = (uid: string) => { setEntity(uid); setPermissions(permissions.includes(uid) ? permissions : `${permissions}, ${uid}:find, ${uid}:findOne`); };
  return <ScreenShell title="Utilisateurs finaux"><ChoiceRow options={['Comptes', 'Rôles']} selected={tab} onSelect={setTab} />
    {tab === 'Comptes' ? <><FormField label="Adresse e-mail" value={email} onChangeText={setEmail} keyboardType="email-address" /><ChoiceRow options={roles.data?.items.map((role) => role.name) ?? ['public', 'authenticated']} selected={entity} onSelect={setEntity} /><StudioBtn onPress={() => void saveUser()}><ThemedText>Créer un compte</ThemedText></StudioBtn><AsyncSection loading={users.loading} error={users.error} isEmpty={!users.data?.items.length} loadingLabel="Chargement…" emptyTitle="Aucun utilisateur" emptyDescription="Les comptes de vos visiteurs apparaîtront ici." onRetry={users.reload}>{(users.data?.items ?? []).map((user) => <View key={user.id} testID={`end-user-row-${user.id}`}><ThemedText>{user.email} · {user.status ?? 'actif'}</ThemedText><View style={{flexDirection:'row',flexWrap:'wrap'}}>{quickRoles.map((roleSlug)=><StudioBtn key={`${user.id}-${roleSlug}`} accessibilityState={{selected:(user as typeof user & {roleSlug?:string}).roleSlug===roleSlug}} onPress={()=>void cmsEndUsers.assignRole(slug,user.id,roleSlug).then(users.reload)}><ThemedText>{(user as typeof user & {roleSlug?:string}).roleSlug===roleSlug?'✓ ':''}{roleSlug}</ThemedText></StudioBtn>)}</View><StudioBtn onPress={() => void cmsEndUsers.patch(slug, user.id, { blocked: !user.blocked }).then(users.reload)}><ThemedText>{user.blocked ? 'Débloquer' : 'Bloquer'}</ThemedText></StudioBtn><StudioBtn onPress={() => void cmsEndUsers.patch(slug, user.id, { confirmed: true }).then(users.reload)}><ThemedText>Confirmer</ThemedText></StudioBtn><StudioBtn testID={`end-user-delete-${user.id}`} accessibilityLabel={`Supprimer ${user.email}`} onPress={() => void cmsEndUsers.delete(slug, user.id).then(users.reload)}><ThemedText>Supprimer</ThemedText></StudioBtn></View>)}</AsyncSection></> : <><FormField label="Nom du rôle personnalisé" value={name} onChangeText={setName} /><ChoiceRow options={(entities.data?.items ?? []).map((item) => item.uid)} selected={entity} onSelect={chooseEntity} /><FormField label="Permissions (virgules)" value={permissions} onChangeText={setPermissions} multiline /><StudioBtn onPress={() => void saveRole()}><ThemedText>Créer / enregistrer le rôle</ThemedText></StudioBtn>{(roles.data?.items ?? []).map((role) => <View key={role.id}><ThemedText>{role.name} · {role.permissions.join(', ')}</ThemedText><StudioBtn onPress={() => void cmsAdmin.deleteRole(role.id).then(roles.reload)}><ThemedText>Supprimer</ThemedText></StudioBtn></View>)}</>}
  </ScreenShell>;
}
