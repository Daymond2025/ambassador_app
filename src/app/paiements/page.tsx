'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import BottomNav from '@/components/BottomNav';
import BottomSheet from '@/components/BottomSheet';
import { auth } from '@/lib/auth';
import { Transaction, WalletIndexResponse, walletApi } from '@/lib/api';
import { formatFcfa } from '@/lib/orderStatus';

const PERIODS: [string, string][] = [
  ['today', "Aujourd'hui"],
  ['7', '7 jours'],
  ['30', '30 jours'],
  ['30', 'Mois'],
];

const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  validated: { label: 'Payé', cls: 'validee' },
  pending: { label: 'En attente', cls: 'attente' },
  canceled: { label: 'Annulé', cls: 'annulee' },
};

export default function PaiementsPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [periodIndex, setPeriodIndex] = useState(1);
  const [wallet, setWallet] = useState<WalletIndexResponse | null>(null);
  const [history, setHistory] = useState<Transaction[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [selected, setSelected] = useState<Transaction | null>(null);

  useEffect(() => {
    if (!auth.isLoggedIn()) {
      router.replace('/login');
      return;
    }
    setReady(true);
  }, [router]);

  const days = periodIndex === 0 ? 1 : periodIndex === 1 ? 7 : 30;

  const load = useCallback(async () => {
    const [walletRes, txRes] = await Promise.all([
      walletApi.index(days),
      walletApi.transactions({ page: 1, days }),
    ]);
    setWallet(walletRes.data.data);
    setHistory(txRes.data.data);
    setPage(txRes.data.meta.current_page);
    setLastPage(txRes.data.meta.last_page);
  }, [days]);

  useEffect(() => {
    if (ready) load();
  }, [ready, load]);

  const loadMore = async () => {
    const res = await walletApi.transactions({ page: page + 1, days });
    setHistory((prev) => [...prev, ...res.data.data]);
    setPage(res.data.meta.current_page);
    setLastPage(res.data.meta.last_page);
  };

  if (!ready) return null;

  return (
    <>
      <div className="app-content">
        <div className="pagehead">
          <div>
            <h1>Paiements</h1>
            <p>Vos gains et commissions</p>
          </div>
        </div>

        <div className="chips">
          {PERIODS.map(([, l], i) => (
            <button key={i} className={periodIndex === i ? 'active' : ''} onClick={() => setPeriodIndex(i)}>
              {l}
            </button>
          ))}
        </div>

        <div className="payhero">
          <div className="hl">Gagné sur la période</div>
          <div className="amount">
            {formatFcfa(wallet?.amount_period ?? 0).replace(' F', '')} <small>F</small>
          </div>
          <div className="sub">Solde disponible : {formatFcfa(wallet?.wallet.amount ?? 0)}</div>
        </div>

        {wallet?.last_transaction && (
          <div className="paycards">
            <div className="card paycard">
              <div className="v">{formatFcfa(wallet.last_transaction.amount)}</div>
              <div className="l">Dernier paiement · {wallet.last_transaction.created_at_fr}</div>
            </div>
          </div>
        )}

        <div className="section-label">Historique</div>
        <div className="card hist">
          {history.length === 0 && (
            <div className="empty">
              <div className="eicon">💳</div>
              <b>Aucune transaction</b>
              <span>Rien à afficher pour cette période.</span>
            </div>
          )}
          {history.map((h) => {
            const st = STATUS_LABELS[h.status] || { label: h.status, cls: 'grey' };
            return (
              <div key={h.id} className="hline" onClick={() => setSelected(h)}>
                <div className="tx">
                  <b>Commission · {h.reference}</b>
                  <span>{h.created_at_fr}</span>
                </div>
                <div className="right">
                  <span className="v">{formatFcfa(h.amount)}</span>
                  <span className={`badge ${st.cls}`}>
                    <span className="dot" />
                    {st.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
        {page < lastPage && (
          <div style={{ margin: '10px 20px 0' }}>
            <button className="btn ghost" onClick={loadMore}>
              Voir plus
            </button>
          </div>
        )}
        <div style={{ height: 16 }} />
      </div>

      <BottomNav />

      <BottomSheet open={!!selected} onClose={() => setSelected(null)} title={selected?.reference}>
        {selected && (
          <div className="card d-block">
            <div className="lbl">Détail</div>
            <div className="rowline">
              <span>Date</span>
              <span>{selected.created_at_fr}</span>
            </div>
            <div className="rowline">
              <span>Catégorie</span>
              <span>{selected.category}</span>
            </div>
            <div className="rowline">
              <span>Statut</span>
              <span>
                <span className={`badge ${STATUS_LABELS[selected.status]?.cls || 'grey'}`}>
                  <span className="dot" />
                  {STATUS_LABELS[selected.status]?.label || selected.status}
                </span>
              </span>
            </div>
            <div className="totline">
              <b>Montant</b>
              <div className="tv">{formatFcfa(selected.amount)}</div>
            </div>
          </div>
        )}
      </BottomSheet>
    </>
  );
}
