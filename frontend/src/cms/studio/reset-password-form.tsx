import { useRef, useState } from 'react';
import { GlassSurface } from '@/components/glass-surface';
import { cmsAuth } from '@/cms/api/cms-auth-client';
import { ClientApiError } from '@/lib/api';
import { AuthFeedback, AuthLink, AuthSubmit } from './auth-form-controls';
import { FormField } from './form-field';

export function ResetPasswordForm({ token, onBack }: { token: string; onBack: () => void }) {
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submitting = useRef(false);
  const valid = Boolean(token) && password.length >= 8 && password.length <= 256 && password === confirmation;

  const submit = async () => {
    if (!valid || submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError(null);
    try {
      const result = await cmsAuth.resetPassword({ token, password });
      if (!result.reset) throw new Error('Reset rejected');
      setPassword('');
      setConfirmation('');
      setDone(true);
    } catch (e) {
      setError(e instanceof ClientApiError ? e.message : 'La réinitialisation a échoué. Réessayez.');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  return <GlassSurface>
    {done ? <AuthFeedback success="Votre mot de passe a été modifié. Vous pouvez vous connecter." /> : <>
      <FormField label="Nouveau mot de passe (8 caractères min.)" value={password} onChangeText={setPassword} secureTextEntry />
      <FormField label="Confirmer le mot de passe" value={confirmation} onChangeText={setConfirmation} secureTextEntry
        error={confirmation && password !== confirmation ? 'Les mots de passe diffèrent.' : null} onSubmitEditing={() => void submit()} />
      <AuthSubmit label="Réinitialiser le mot de passe" busy={busy} disabled={!valid} onPress={() => void submit()} />
    </>}
    <AuthFeedback error={error} />
    <AuthLink onPress={onBack}>Retour à la connexion</AuthLink>
  </GlassSurface>;
}
