import { useCallback, useState } from 'react';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { View } from 'react-native';
import { cmsAdmin } from '../api/cms-admin-client';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { FormField } from './form-field';
import { GlassSurface } from '@/components/glass-surface';
import { ThemedText } from '@/components/themed-text';
type Role = { id: string; name: string; permissions?: string[] };
export function AdminRolePanel() {
  const [name, setName] = useState(''); const [permissions, setPermissions] = useState('schema:read, content:read'); const [editing, setEditing] = useState<Role | null>(null); const [error, setError] = useState('');
  const roles = useCmsQuery(useCallback((signal: AbortSignal) => cmsAdmin.listRoles(signal) as Promise<{ items: Role[] }>, []), 'admin:roles');
  const save = async () => { try { const body = { name, permissions: permissions.split(',').map((item) => item.trim()).filter(Boolean) }; if (editing) await cmsAdmin.patchRole(editing.id, body); else await cmsAdmin.createRole(body); setName(''); setEditing(null); setError(''); roles.reload(); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Rôle impossible à enregistrer.'); } };
  const remove = async (id: string) => { try { await cmsAdmin.deleteRole(id); setError(''); roles.reload(); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Suppression impossible.'); } };
  return <GlassSurface><ThemedText type="smallBold">Rôles administrateur</ThemedText><FormField label="Nom du rôle" value={name} onChangeText={setName} /><FormField label="Permissions (virgules)" value={permissions} onChangeText={setPermissions} /><StudioBtn variant="primary" disabled={!name.trim()} onPress={() => void save()}><ThemedText style={{ color: '#fff' }}>{editing ? 'Mettre à jour le rôle' : 'Créer le rôle'}</ThemedText></StudioBtn>{error ? <ThemedText accessibilityRole="alert">{error}</ThemedText> : null}{roles.error ? <ThemedText accessibilityRole="alert">{roles.error}</ThemedText> : null}{(roles.data?.items ?? []).map((role) => <View key={role.id}><ThemedText>{role.name} · {(role.permissions ?? []).join(', ')}</ThemedText><StudioBtn onPress={() => { setEditing(role); setName(role.name); setPermissions((role.permissions ?? []).join(', ')); }}><ThemedText>Modifier</ThemedText></StudioBtn><StudioBtn variant="danger" onPress={() => void remove(role.id)}><ThemedText>Supprimer</ThemedText></StudioBtn></View>)}</GlassSurface>;
}
