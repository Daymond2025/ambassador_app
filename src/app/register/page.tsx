'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authApi, citiesApi } from '@/lib/api';
import { auth } from '@/lib/auth';

interface City {
  id: number;
  name: string;
}

export default function RegisterPage() {
  const router = useRouter();
  const [cities, setCities] = useState<City[]>([]);
  const [form, setForm] = useState({
    company_name: '',
    city_id: '',
    address: '',
    first_name: '',
    last_name: '',
    phone_number: '',
    email: '',
    password: '',
    password_confirmation: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    citiesApi.list().then((res) => setCities(res.data.data)).catch(() => {});
  }, []);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (form.password !== form.password_confirmation) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }
    if (!form.city_id) {
      setError('Veuillez choisir une ville.');
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.register({ ...form, city_id: Number(form.city_id) });
      const { token, user, option } = res.data.data;
      auth.setToken(token);
      auth.setUser({ ...(user as object), option });
      router.replace('/commandes');
    } catch (err: any) {
      setError(err?.response?.data?.message || "Inscription impossible. Vérifiez vos informations.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', padding: '32px 24px 48px' }}>
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <div className="logo" style={{ margin: '0 auto 16px' }}>
          DP
        </div>
        <h1 style={{ fontFamily: 'Sora', fontSize: 24, fontWeight: 700 }}>Devenir ambassadeur</h1>
        <p style={{ fontSize: 13.5, color: 'var(--muted)', marginTop: 4 }}>
          Créez votre point relais Daymond
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card d-block" style={{ margin: 0 }}>
        <div className="payform">
          <div className="lbl" style={{ marginBottom: -2 }}>
            Votre entreprise
          </div>
          <div className="field">
            <label>Nom de l&apos;entreprise / point relais</label>
            <input required value={form.company_name} onChange={set('company_name')} placeholder="Ex. Sali Distribution" />
          </div>
          <div className="field">
            <label>Ville</label>
            <div className="selwrap">
              <select required value={form.city_id} onChange={set('city_id')}>
                <option value="">Choisir une ville</option>
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <svg viewBox="0 0 24 24" fill="none">
                <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
          </div>
          <div className="field">
            <label>Adresse</label>
            <input required value={form.address} onChange={set('address')} placeholder="Quartier, avenue…" />
          </div>

          <div className="lbl" style={{ marginBottom: -2, marginTop: 8 }}>
            Vos informations
          </div>
          <div className="f2">
            <div className="field">
              <label>Prénom</label>
              <input required value={form.first_name} onChange={set('first_name')} />
            </div>
            <div className="field">
              <label>Nom</label>
              <input value={form.last_name} onChange={set('last_name')} />
            </div>
          </div>
          <div className="field">
            <label>Téléphone</label>
            <input required type="tel" value={form.phone_number} onChange={set('phone_number')} placeholder="07 00 00 00 00" />
          </div>
          <div className="field">
            <label>Email</label>
            <input required type="email" value={form.email} onChange={set('email')} placeholder="vous@exemple.ci" />
          </div>
          <div className="f2">
            <div className="field">
              <label>Mot de passe</label>
              <input required type="password" minLength={6} value={form.password} onChange={set('password')} />
            </div>
            <div className="field">
              <label>Confirmer</label>
              <input
                required
                type="password"
                minLength={6}
                value={form.password_confirmation}
                onChange={set('password_confirmation')}
              />
            </div>
          </div>

          {error && <p style={{ fontSize: 13, color: 'var(--red)' }}>{error}</p>}
          <button className="btn primary" type="submit" disabled={loading} style={{ marginTop: 6 }}>
            {loading ? 'Création du compte…' : 'Créer mon compte'}
          </button>
        </div>
      </form>

      <p style={{ textAlign: 'center', fontSize: 13.5, color: 'var(--muted)', marginTop: 18 }}>
        Déjà ambassadeur ?{' '}
        <Link href="/login" style={{ color: 'var(--orange)', fontWeight: 600 }}>
          Se connecter
        </Link>
      </p>
    </div>
  );
}
