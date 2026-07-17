'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authApi } from '@/lib/api';
import { auth } from '@/lib/auth';

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await authApi.login(form);
      const { token, user, option } = res.data.data;
      auth.setToken(token);
      auth.setUser({ ...(user as object), option });
      router.replace('/commandes');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Connexion impossible. Vérifiez vos identifiants.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '32px 24px' }}>
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <div className="logo" style={{ margin: '0 auto 16px' }}>
          DP
        </div>
        <h1 style={{ fontFamily: 'Sora', fontSize: 24, fontWeight: 700 }}>Daymond Partner</h1>
        <p style={{ fontSize: 13.5, color: 'var(--muted)', marginTop: 4 }}>Espace ambassadeur</p>
      </div>

      <form onSubmit={handleSubmit} className="card d-block" style={{ margin: 0 }}>
        <div className="payform">
          <div className="field">
            <label>Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="vous@exemple.ci"
            />
          </div>
          <div className="field">
            <label>Mot de passe</label>
            <input
              type="password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="••••••••"
            />
          </div>
          {error && <p style={{ fontSize: 13, color: 'var(--red)' }}>{error}</p>}
          <button className="btn primary" type="submit" disabled={loading} style={{ marginTop: 6 }}>
            {loading ? 'Connexion…' : 'Se connecter'}
          </button>
        </div>
      </form>

      <p style={{ textAlign: 'center', fontSize: 13.5, color: 'var(--muted)', marginTop: 18 }}>
        Pas encore ambassadeur ?{' '}
        <Link href="/register" style={{ color: 'var(--orange)', fontWeight: 600 }}>
          S&apos;inscrire
        </Link>
      </p>
    </div>
  );
}
