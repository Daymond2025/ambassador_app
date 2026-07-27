'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import BottomNav from '@/components/BottomNav';
import BottomSheet from '@/components/BottomSheet';
import Toast from '@/components/Toast';
import { auth } from '@/lib/auth';
import { AmbassadorOrder, DashboardCounts, DisplayStatus, PaymentMode, dashboardApi, ordersApi } from '@/lib/api';
import { FILTERS, PAYMENT_MODES, STATUS, formatFcfa, nextActions, paymentState, PAYSTATES } from '@/lib/orderStatus';
import { useToast } from '@/lib/useToast';

const PERIODS: [string, string][] = [
  ['today', "Aujourd'hui"],
  ['7', '7 jours'],
  ['30', '30 jours'],
];

export default function CommandesPage() {
  const router = useRouter();
  const { message, toast } = useToast();

  const [ready, setReady] = useState(false);
  const [period, setPeriod] = useState('7');
  const [periodMenuOpen, setPeriodMenuOpen] = useState(false);
  const [filter, setFilter] = useState<DisplayStatus | 'all'>('all');
  const [search, setSearch] = useState('');

  const [orders, setOrders] = useState<AmbassadorOrder[]>([]);
  const [counts, setCounts] = useState<DashboardCounts | null>(null);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [selected, setSelected] = useState<AmbassadorOrder | null>(null);
  const [statusSheetOpen, setStatusSheetOpen] = useState(false);
  const [paymentSheetOpen, setPaymentSheetOpen] = useState(false);
  const [blockSheetOpen, setBlockSheetOpen] = useState(false);
  const [callSheetOpen, setCallSheetOpen] = useState(false);

  const [paidInput, setPaidInput] = useState('0');
  const [modeInput, setModeInput] = useState<PaymentMode>('especes');
  const [blockReasonInput, setBlockReasonInput] = useState('');

  useEffect(() => {
    if (!auth.isLoggedIn()) {
      router.replace('/login');
      return;
    }
    setReady(true);
  }, [router]);

  const days = period === 'today' ? 1 : period === '7' ? 7 : 30;

  const load = useCallback(
    async (targetPage: number, append: boolean) => {
      setLoading(true);
      try {
        const [ordersRes, countsRes] = await Promise.all([
          ordersApi.list({ page: targetPage, days }),
          dashboardApi.get(days),
        ]);
        setOrders((prev) => (append ? [...prev, ...ordersRes.data.data] : ordersRes.data.data));
        setPage(ordersRes.data.meta.current_page);
        setLastPage(ordersRes.data.meta.last_page);
        setCounts(countsRes.data.data);
      } catch {
        toast('Erreur de chargement');
      } finally {
        setLoading(false);
      }
    },
    [days, toast]
  );

  useEffect(() => {
    if (ready) load(1, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, period]);

  if (!ready) return null;

  const q = search.trim().toLowerCase();
  const filtered = orders.filter((o) => {
    if (filter !== 'all' && o.display_status !== filter) return false;
    if (!q) return true;
    return (
      o.reference.toLowerCase().includes(q) ||
      (o.client.name || '').toLowerCase().includes(q) ||
      (o.client.phone_number || '').replace(/\s/g, '').includes(q.replace(/\s/g, ''))
    );
  });

  const nouvelleCount = counts?.counts.nouvelle ?? 0;
  const transitCount = counts?.counts.transit ?? 0;

  const openDetail = (order: AmbassadorOrder) => {
    setSelected(order);
    setPaidInput('0');
    setModeInput(order.payment_mode || 'especes');
  };

  const refreshSelected = async (id: number) => {
    const res = await ordersApi.get(id);
    setSelected(res.data.data);
    setOrders((prev) => prev.map((o) => (o.id === id ? res.data.data : o)));
    load(1, false);
  };

  const handleAction = async (key: string) => {
    if (!selected) return;
    try {
      if (key === 'avance') {
        setStatusSheetOpen(false);
        setPaymentSheetOpen(true);
        return;
      }
      if (key === 'attente') {
        setStatusSheetOpen(false);
        setBlockSheetOpen(true);
        return;
      }
      if (key === 'resume') {
        await ordersApi.blocked(selected.id, null);
        toast('Traitement repris');
      } else if (key === 'transit') {
        await ordersApi.updateStatus(selected.id, 'recieved');
        toast('Commande marquée en route');
      } else if (key === 'validee') {
        await ordersApi.updateStatus(selected.id, 'validated');
        toast('Commande validée');
      } else if (key === 'annulee') {
        await ordersApi.updateStatus(selected.id, 'canceled');
        toast('Commande annulée');
      }
      setStatusSheetOpen(false);
      await refreshSelected(selected.id);
    } catch (err: any) {
      toast(err?.response?.data?.message || 'Action impossible');
    }
  };

  const submitPayment = async () => {
    if (!selected) return;
    const amount = Math.max(0, parseInt(paidInput || '0', 10));
    if (!amount) {
      toast('Saisissez un montant');
      return;
    }
    try {
      await ordersApi.payment(selected.id, amount, modeInput);
      toast('Paiement enregistré');
      setPaymentSheetOpen(false);
      await refreshSelected(selected.id);
    } catch (err: any) {
      toast(err?.response?.data?.message || 'Erreur de paiement');
    }
  };

  const submitBlock = async () => {
    if (!selected) return;
    if (!blockReasonInput.trim()) {
      toast('Précisez la raison');
      return;
    }
    try {
      await ordersApi.blocked(selected.id, blockReasonInput.trim());
      toast('Commande mise en attente');
      setBlockSheetOpen(false);
      setBlockReasonInput('');
      await refreshSelected(selected.id);
    } catch {
      toast('Erreur');
    }
  };

  return (
    <>
      <div className="app-content">
        <div className="pagehead">
          <div>
            <h1>Commandes</h1>
            <p>Vos commandes au point relais</p>
          </div>
          <div className="headtools">
            <div className="period">
              <button className="period-btn" onClick={() => setPeriodMenuOpen((v) => !v)}>
                <span>{PERIODS.find(([k]) => k === period)?.[1]}</span>
                <svg viewBox="0 0 24 24" fill="none">
                  <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
              {periodMenuOpen && (
                <div className="period-menu">
                  {PERIODS.map(([k, l]) => (
                    <button
                      key={k}
                      className={period === k ? 'sel' : ''}
                      onClick={() => {
                        setPeriod(k);
                        setPeriodMenuOpen(false);
                      }}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className={`card hero${nouvelleCount > 0 ? ' hero-active' : ''}`}>
          {nouvelleCount > 0 ? (
            <>
              <div className="hl">
                <span className="pulse" style={{ animation: 'pulse-dot 1.6s infinite' }} />
                Nouvelle{nouvelleCount > 1 ? 's' : ''} commande{nouvelleCount > 1 ? 's' : ''}
              </div>
              <div className="big orange">{nouvelleCount}</div>
              <div className="sub">À traiter dès maintenant pour tenir vos délais</div>
              <div className="cta">
                <button className="btn primary" onClick={() => setFilter('nouvelle')}>
                  Traiter maintenant
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="hl">Commandes en route</div>
              <div className="big">{transitCount}</div>
              <div className="sub">Aucune nouvelle commande · tout est à jour</div>
              <div className="cta">
                <button className="btn ghost" onClick={() => setFilter('transit')}>
                  Voir les commandes en route
                </button>
              </div>
            </>
          )}
        </div>

        <div className="search">
          <svg viewBox="0 0 24 24" fill="none">
            <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
            <path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            placeholder="Client, téléphone ou N° commande…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="chips">
          {FILTERS.map(([k, l]) => {
            const n = k === 'all' ? orders.length : counts?.counts[k as DisplayStatus] ?? 0;
            return (
              <button key={k} className={filter === k ? 'active' : ''} onClick={() => setFilter(k)}>
                {l}
                <span className="n">{n}</span>
              </button>
            );
          })}
        </div>

        <div className="orders">
          {!loading && filtered.length === 0 && (
            <div className="card empty">
              <div className="eicon">📦</div>
              <b>Aucune commande</b>
              <span>Changez de filtre ou de période pour en voir davantage.</span>
            </div>
          )}
          {filtered.map((o) => {
            const st = STATUS[o.display_status];
            const firstItem = o.items[0];
            return (
              <div key={o.id} className="card order" onClick={() => openDetail(o)}>
                <div className="thumb">🛍️</div>
                <div className="body">
                  <div className="r1">
                    <span className="name">{firstItem?.product_name || o.reference}</span>
                    <span className={`badge ${st.cls}`}>
                      <span className="dot" />
                      {st.label}
                    </span>
                  </div>
                  <div className="r2">
                    <span className="sub">
                      {o.items.length > 1 ? `+${o.items.length - 1} autre(s) produit(s)` : o.reference}
                    </span>
                    <span className="amt">{formatFcfa(o.total)}</span>
                  </div>
                  <div className="r3">
                    <span className="who">
                      {o.client.name || 'Client'} · {o.delivery_city || '—'}
                    </span>
                    <span className="date">{o.created_at_fr}</span>
                  </div>
                </div>
              </div>
            );
          })}
          {!loading && page < lastPage && (
            <button className="btn ghost" onClick={() => load(page + 1, true)}>
              Voir plus
            </button>
          )}
        </div>
        <div style={{ height: 16 }} />
      </div>

      <BottomNav />
      <Toast message={message} />

      <BottomSheet open={!!selected && !statusSheetOpen && !paymentSheetOpen && !blockSheetOpen && !callSheetOpen} onClose={() => setSelected(null)} title={selected?.reference}>
        {selected && (
          <>
            <div style={{ padding: '10px 20px 0' }}>
              <span className={`badge ${STATUS[selected.display_status].cls}`}>
                <span className="dot" />
                {STATUS[selected.display_status].label}
              </span>
              <span style={{ fontSize: 12, color: 'var(--muted)', marginLeft: 6 }}>{selected.created_at_fr}</span>
            </div>

            <div className="card d-block">
              <div className="lbl">Produit{selected.items.length > 1 ? 's' : ''}</div>
              {selected.items.map((item) => (
                <div key={item.id} className="prodrow">
                  <div className="thumb">🛍️</div>
                  <div className="ti">
                    <b>{item.product_name || 'Produit'}</b>
                    <span>Qté {item.quantity}</span>
                  </div>
                  <div>{formatFcfa(item.price * item.quantity + item.fees)}</div>
                </div>
              ))}
              <div className="totline">
                <b>Montant total</b>
                <div className="tv">{formatFcfa(selected.total)}</div>
              </div>
            </div>

            <div className="card d-block">
              <div className="lbl">Client</div>
              <div className="clientrow">
                <div className="avatar">{(selected.client.name || '??').slice(0, 2).toUpperCase()}</div>
                <div className="ci">
                  <b>{selected.client.name || 'Client'}</b>
                  <span>{selected.client.phone_number || '—'}</span>
                </div>
                {selected.client.phone_number && (
                  <button className="callbtn" onClick={() => setCallSheetOpen(true)}>
                    <svg viewBox="0 0 24 24" fill="none">
                      <path
                        d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinejoin="round"
                      />
                    </svg>
                    Appeler
                  </button>
                )}
              </div>
              <div className="rowline">
                <span>Ville</span>
                <span>{selected.delivery_city || '—'}</span>
              </div>
              {selected.detail && (
                <div className="rowline">
                  <span>Adresse</span>
                  <span style={{ maxWidth: 210 }}>{selected.detail}</span>
                </div>
              )}
            </div>

            <div className="card d-block paycard-hl">
              <div className="payhead">
                <div className="lbl">Paiement</div>
                <span className={`badge ${PAYSTATES[paymentState(selected.paid_amount, selected.total)].cls}`}>
                  <span className="dot" />
                  {PAYSTATES[paymentState(selected.paid_amount, selected.total)].label}
                </span>
              </div>
              <div className="rowline">
                <span>Montant total</span>
                <span>{formatFcfa(selected.total)}</span>
              </div>
              <div className="rowline">
                <span>Payé</span>
                <span>{formatFcfa(selected.paid_amount)}</span>
              </div>
              <div className="rowline">
                <span>Reste à payer</span>
                <span>{formatFcfa(selected.remaining_amount)}</span>
              </div>
              {selected.payment_mode && (
                <div className="rowline">
                  <span>Mode</span>
                  <span>{PAYMENT_MODES.find((m) => m.value === selected.payment_mode)?.label}</span>
                </div>
              )}
              {selected.remaining_amount > 0 &&
                selected.display_status !== 'validee' &&
                selected.display_status !== 'annulee' && (
                  <button
                    className="btn primary"
                    style={{ padding: 12, fontSize: 14, marginTop: 4 }}
                    onClick={() => setPaymentSheetOpen(true)}
                  >
                    Enregistrer un paiement
                  </button>
                )}
            </div>

            {selected.blocked_reason && (
              <div className="card d-block">
                <div className="lbl">Raison du blocage</div>
                <div className="note">{selected.blocked_reason}</div>
              </div>
            )}

            <div className="d-actions">
              {nextActions(selected).length > 0 && (
                <button className="btn primary" onClick={() => setStatusSheetOpen(true)}>
                  Changer le statut
                </button>
              )}
              {selected.display_status === 'validee' && (
                <div style={{ textAlign: 'center', fontSize: 12.5, color: 'var(--muted)' }}>
                  Commande livrée et clôturée
                </div>
              )}
            </div>
          </>
        )}
      </BottomSheet>

      <BottomSheet open={statusSheetOpen} onClose={() => setStatusSheetOpen(false)} title="Changer le statut">
        <div style={{ padding: '14px 20px 0' }}>
          {selected &&
            nextActions(selected).map((opt) => (
              <button key={opt.key} className={`statopt ${opt.reco ? 'reco' : ''}`} onClick={() => handleAction(opt.key)}>
                <span className="sdot" style={{ background: opt.key === 'annulee' ? 'var(--grey)' : 'var(--orange)' }} />
                <span className="tx">
                  <b>{opt.label}</b>
                  <span>{opt.desc}</span>
                </span>
                {opt.reco && <span className="tag rec">Conseillé</span>}
              </button>
            ))}
        </div>
      </BottomSheet>

      <BottomSheet open={paymentSheetOpen} onClose={() => setPaymentSheetOpen(false)} title="Enregistrer le paiement">
        {selected && (
          <div className="card d-block">
            <div className="payform">
              <div className="field">
                <label>Reste à payer</label>
                <div className="lockwrap">
                  <input value={formatFcfa(selected.remaining_amount)} disabled />
                </div>
              </div>
              <div className="field">
                <label>Montant reçu maintenant</label>
                <input
                  type="number"
                  inputMode="numeric"
                  value={paidInput}
                  onChange={(e) => setPaidInput(e.target.value)}
                  placeholder="0"
                />
              </div>
              <div className="field">
                <label>Mode de paiement</label>
                <div className="selwrap">
                  <select value={modeInput} onChange={(e) => setModeInput(e.target.value as PaymentMode)}>
                    {PAYMENT_MODES.map((m) => (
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
              <button className="btn primary" style={{ padding: 12, fontSize: 14 }} onClick={submitPayment}>
                Enregistrer le paiement
              </button>
            </div>
          </div>
        )}
      </BottomSheet>

      <BottomSheet open={blockSheetOpen} onClose={() => setBlockSheetOpen(false)} title="Mettre en attente">
        <div className="card d-block">
          <div className="payform">
            <div className="field">
              <label>Raison</label>
              <textarea
                rows={3}
                placeholder="Client injoignable, report demandé…"
                value={blockReasonInput}
                onChange={(e) => setBlockReasonInput(e.target.value)}
              />
            </div>
            <button className="btn primary" style={{ padding: 12, fontSize: 14 }} onClick={submitBlock}>
              Mettre en attente
            </button>
          </div>
        </div>
      </BottomSheet>

      <BottomSheet open={callSheetOpen} onClose={() => setCallSheetOpen(false)} title={`Contacter ${selected?.client.name?.split(' ')[0] || ''}`}>
        <div className="d-actions" style={{ paddingTop: 14 }}>
          <button
            className="btn primary"
            onClick={() => {
              setCallSheetOpen(false);
              if (selected?.client.phone_number) window.location.href = `tel:${selected.client.phone_number}`;
            }}
          >
            Appeler · {selected?.client.phone_number}
          </button>
          <button
            className="btn ghost"
            onClick={() => {
              setCallSheetOpen(false);
              if (selected?.client.phone_number)
                window.open(`https://wa.me/${selected.client.phone_number.replace(/\D/g, '')}`, '_blank');
            }}
          >
            WhatsApp
          </button>
          <button className="btn ghost" onClick={() => setCallSheetOpen(false)}>
            Annuler
          </button>
        </div>
      </BottomSheet>
    </>
  );
}
