import { useState } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../services/supabaseClient';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'signin' | 'signup';
}

export default function AuthModal({ isOpen, onClose }: Props) {
  const { isConfigured } = useAuth();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  if (!isOpen) return null;
  async function signIn() {
    setBusy(true);
    setMessage('');
    try {
      const result = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin + window.location.pathname },
      });
      if (result.error) throw result.error;
    } catch {
      setMessage('Account sign-in is unavailable. You can continue exploring as a guest.');
    } finally { setBusy(false); }
  }
  return <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
    <section role="dialog" aria-modal="true" aria-labelledby="guest-access-title" className="bg-slate-800 border border-slate-700 rounded-xl p-8 max-w-md w-full mx-4">
      <header className="flex items-center justify-between mb-4">
        <h2 id="guest-access-title" className="text-2xl font-bold text-white">{isConfigured ? 'Choose how to continue' : 'Explore as a guest'}</h2>
        <button type="button" onClick={onClose} aria-label="Close account dialog" className="text-slate-400"><X size={20}/></button>
      </header>
      <p className="text-slate-300">Explore city research and build your market entry brief as a guest.</p>
      <div className="answer-choices mt-5">
        <button type="button" onClick={onClose} className="rounded-lg bg-blue-600 px-4 py-3 text-white">Continue exploring</button>
        {isConfigured && <button type="button" disabled={busy} onClick={() => void signIn()} className="rounded-lg bg-slate-700 px-4 py-3 text-white">Continue with Google</button>}
      </div>
      {message && <p role="status">{message}</p>}
    </section>
  </div>;
}
