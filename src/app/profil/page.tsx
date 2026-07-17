'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import BottomNav from '@/components/BottomNav';
import BottomSheet from '@/components/BottomSheet';
import Toast from '@/components/Toast';
import { auth } from '@/lib/auth';
import { FocalPoint, PaymentMode, ProfileResponse, profileApi } from '@/lib/api';
import { PAYMENT_MODES } from '@/lib/orderStatus';
import { useToast } from '@/lib/useToast';

type Sheet = 'company' | 'manager' | 'payout' | 'support' | 'logout' | null;

export default function ProfilPage() {
  const router = useRouter();
  const { message, toast } = useToast();
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [sheet, setSheet] = useState<Sheet>(null);

  const [companyForm, setCompanyForm] = useState({ name: '', address: '', activity_type: '', description: '' });
  const [managerForm, setManagerForm] = useState({ first_name: '', last_name: '', phone_number: '', email: '' });
  const [payoutForm, setPayoutForm] = useState({ payout_operator: 'wave' as PaymentMode, payout_phone_number: '', payout_beneficiary_name: '' });

  useEffect(() => {
    if (!auth.isLoggedIn()) {
      router.replace('/login');
      return;
    }
    setReady(true);
  }, [router]);

  useEffect(() => {
    if (!ready) return;
    profileApi.show().then((res) => {
      const p = res.data.data;
      setProfile(p);
      setCompanyForm({
        name: p.focal_point.name || '',
        address: p.focal_point.address || '',
        activity_type: p.focal_point.activity_type || '',
        description: p.focal_point.description || '',
      });
      setManagerForm({
        first_name: p.ambassador.first_name || '',
        last_name: p.ambassador.last_name || '',
        phone_number: p.user.phone_number || '',
        email: p.user.email || '',
      });
      setPayoutForm({
        payout_operator: (p.focal_point.payout_operator as PaymentMode) || 'wave',
        payout_phone_number: p.focal_point.payout_phone_number || '',
        payout_beneficiary_name: p.focal_point.payout_beneficiary_name || '',
      });
    });
  }, [ready]);

  if (!ready) return null;

  const saveCompany = async () => {
    try {
      const res = await profileApi.updateCompany(companyForm);
      setProfile((prev) => (prev ? { ...prev, focal_point: res.data.data as FocalPoint } : prev));
      toast('Entreprise mise à jour');
      setSheet(null);
    } catch (err: any) {
      toast(err?.response?.data?.message || 'Erreur');
    }
  };

  const saveManager = async () => {
    try {
      await profileApi.updateManager(managerForm);
      toast('Gérant mis à jour');
      setSheet(null);
      const res = await profileApi.show();
      setProfile(res.data.data);
    } catch (err: any) {
      toast(err?.response?.data?.message || 'Erreur');
    }
  };

  const savePayout = async () => {
    try {
      const res = await profileApi.updatePayoutAccount(payoutForm);
      setProfile((prev) => (prev ? { ...prev, focal_point: res.data.data as FocalPoint } : prev));
      toast('Compte de paiement mis à jour');
      setSheet(null);
    } catch (err: any) {
      toast(err?.response?.data?.message || 'Erreur');
    }
  };

  const logout = () => {
    auth.logout();
    router.replace('/login');
  };

  const initials = (profile?.focal_point.name || 'DP').slice(0, 2).toUpperCase();

  return (
    <>
      <div className="app-content">
        <div className="pagehead">
          <div>
            <h1>Profil</h1>
          </div>
        </div>

        <div className="section-label">Entreprise</div>
        <div className="card" style={{ margin: '0 20px' }}>
          <div className="prow" onClick={() => setSheet('company')}>
            <div className="logo">{initials}</div>
            <div className="tx">
              <b>{profile?.focal_point.name || '—'}</b>
              <span>
                {profile?.focal_point.activity_type || 'Point relais'} · {profile?.focal_point.city?.name || '—'}
              </span>
            </div>
            <svg className="arr" width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="m9 6 6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        <div className="section-label">Gérant</div>
        <div className="card" style={{ margin: '0 20px' }}>
          <div className="prow" onClick={() => setSheet('manager')}>
            <div className="avatar">
              {(profile?.ambassador.first_name || '?').slice(0, 1)}
              {(profile?.ambassador.last_name || '').slice(0, 1)}
            </div>
            <div className="tx">
              <b>
                {profile?.ambassador.first_name} {profile?.ambassador.last_name}
              </b>
              <span>
                {profile?.user.phone_number || '—'} · {profile?.user.email || '—'}
              </span>
            </div>
            <svg className="arr" width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="m9 6 6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        <div className="section-label">Paiement</div>
        <div className="card" style={{ margin: '0 20px' }}>
          <div className="prow" onClick={() => setSheet('payout')}>
            <div className="thumb">💰</div>
            <div className="tx">
              <b>
                {PAYMENT_MODES.find((m) => m.value === profile?.focal_point.payout_operator)?.label || 'Non configuré'}
                {profile?.focal_point.payout_phone_number ? ` · ${profile.focal_point.payout_phone_number}` : ''}
              </b>
              <span>Bénéficiaire : {profile?.focal_point.payout_beneficiary_name || '—'}</span>
            </div>
            <svg className="arr" width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="m9 6 6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        <div className="section-label">Assistance</div>
        <div className="card" style={{ margin: '0 20px 16px' }}>
          <div className="prow" onClick={() => setSheet('support')}>
            <div className="tx">
              <b>Support</b>
              <span>Assistance 7j/7</span>
            </div>
            <svg className="arr" width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="m9 6 6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
          <div className="prow danger" onClick={() => setSheet('logout')}>
            <div className="tx">
              <b>Déconnexion</b>
            </div>
          </div>
        </div>
      </div>

      <BottomNav />
      <Toast message={message} />

      <BottomSheet open={sheet === 'company'} onClose={() => setSheet(null)} title="Entreprise">
        <div className="card d-block">
          <div className="payform">
            <div className="field">
              <label>Nom</label>
              <input value={companyForm.name} onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })} />
            </div>
            <div className="field">
              <label>Adresse</label>
              <input value={companyForm.address} onChange={(e) => setCompanyForm({ ...companyForm, address: e.target.value })} />
            </div>
            <div className="field">
              <label>Type d&apos;activité</label>
              <input
                value={companyForm.activity_type}
                onChange={(e) => setCompanyForm({ ...companyForm, activity_type: e.target.value })}
                placeholder="Point relais / Boutique"
              />
            </div>
            <div className="field">
              <label>Description</label>
              <textarea
                rows={2}
                value={companyForm.description}
                onChange={(e) => setCompanyForm({ ...companyForm, description: e.target.value })}
              />
            </div>
          </div>
        </div>
        <div className="d-actions">
          <button className="btn primary" onClick={saveCompany}>
            Enregistrer
          </button>
        </div>
      </BottomSheet>

      <BottomSheet open={sheet === 'manager'} onClose={() => setSheet(null)} title="Gérant">
        <div className="card d-block">
          <div className="payform">
            <div className="field">
              <label>Prénom</label>
              <input
                value={managerForm.first_name}
                onChange={(e) => setManagerForm({ ...managerForm, first_name: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Nom</label>
              <input
                value={managerForm.last_name}
                onChange={(e) => setManagerForm({ ...managerForm, last_name: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Téléphone</label>
              <input
                type="tel"
                value={managerForm.phone_number}
                onChange={(e) => setManagerForm({ ...managerForm, phone_number: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Email</label>
              <input
                type="email"
                value={managerForm.email}
                onChange={(e) => setManagerForm({ ...managerForm, email: e.target.value })}
              />
            </div>
          </div>
        </div>
        <div className="d-actions">
          <button className="btn primary" onClick={saveManager}>
            Enregistrer
          </button>
        </div>
      </BottomSheet>

      <BottomSheet open={sheet === 'payout'} onClose={() => setSheet(null)} title="Compte de paiement">
        <div className="card d-block">
          <div className="payform">
            <div className="field">
              <label>Opérateur</label>
              <div className="selwrap">
                <select
                  value={payoutForm.payout_operator}
                  onChange={(e) => setPayoutForm({ ...payoutForm, payout_operator: e.target.value as PaymentMode })}
                >
                  {PAYMENT_MODES.filter((m) => m.value !== 'especes').map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
                <svg viewBox="0 0 24 24" fill="none">
                  <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </div>
            </div>
            <div className="field">
              <label>Numéro</label>
              <input
                type="tel"
                value={payoutForm.payout_phone_number}
                onChange={(e) => setPayoutForm({ ...payoutForm, payout_phone_number: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Nom du bénéficiaire</label>
              <input
                value={payoutForm.payout_beneficiary_name}
                onChange={(e) => setPayoutForm({ ...payoutForm, payout_beneficiary_name: e.target.value })}
              />
            </div>
          </div>
        </div>
        <div className="d-actions">
          <button className="btn primary" onClick={savePayout}>
            Enregistrer
          </button>
        </div>
      </BottomSheet>

      <BottomSheet open={sheet === 'support'} onClose={() => setSheet(null)} title="Support Daymond">
        <div className="d-actions" style={{ paddingTop: 14 }}>
          <button className="btn primary" onClick={() => (window.location.href = 'tel:+2250709000000')}>
            Appeler le support
          </button>
          <button className="btn ghost" onClick={() => window.open('https://wa.me/2250709000000', '_blank')}>
            WhatsApp Business
          </button>
          <button className="btn ghost" onClick={() => (window.location.href = 'mailto:support@daymond.ci')}>
            support@daymond.ci
          </button>
        </div>
      </BottomSheet>

      <BottomSheet open={sheet === 'logout'} onClose={() => setSheet(null)} title="Déconnexion">
        <div style={{ padding: '14px 20px 0', fontSize: 14, color: 'var(--muted)' }}>
          Vous devrez vous reconnecter avec votre email et votre mot de passe.
        </div>
        <div className="d-actions">
          <button className="btn danger" onClick={logout}>
            Se déconnecter
          </button>
          <button className="btn ghost" onClick={() => setSheet(null)}>
            Annuler
          </button>
        </div>
      </BottomSheet>
    </>
  );
}
