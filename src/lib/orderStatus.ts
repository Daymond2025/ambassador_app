import type { AmbassadorOrder, DisplayStatus } from './api';

export const STATUS: Record<DisplayStatus, { label: string; cls: string; color: string; desc: string }> = {
  nouvelle: { label: 'Nouvelle', cls: 'nouvelle', color: 'var(--orange)', desc: 'Commande reçue, à traiter' },
  avance: { label: 'Avance payée', cls: 'avance', color: 'var(--violet)', desc: 'Le client a versé une avance' },
  transit: { label: 'En route', cls: 'transit', color: 'var(--blue)', desc: 'Colis en route vers le client' },
  validee: { label: 'Validée', cls: 'validee', color: 'var(--green)', desc: 'Livrée au client et confirmée' },
  attente: { label: 'En attente', cls: 'attente', color: 'var(--amber)', desc: 'Bloquée : client injoignable, report...' },
  annulee: { label: 'Annulée', cls: 'annulee', color: 'var(--grey)', desc: 'Commande abandonnée' },
};

export const FILTERS: [DisplayStatus | 'all', string][] = [
  ['all', 'Toutes'],
  ['nouvelle', 'Nouvelles'],
  ['avance', 'Avance payée'],
  ['transit', 'En route'],
  ['validee', 'Validées'],
  ['attente', 'En attente'],
  ['annulee', 'Annulées'],
];

/**
 * Options de statut proposées dans le sheet "Changer le statut", en fonction du
 * statut affiché courant. "attente" est un flag orthogonal au statut réel : en
 * sortir ne fait que lever le blocage (le statut réel sous-jacent réapparaît).
 */
export function nextActions(order: AmbassadorOrder): { key: string; label: string; desc: string; reco?: boolean }[] {
  if (order.blocked_reason) {
    return [
      { key: 'resume', label: 'Reprendre le traitement', desc: 'Lever le blocage et continuer', reco: true },
      { key: 'annulee', label: STATUS.annulee.label, desc: STATUS.annulee.desc },
    ];
  }

  switch (order.display_status) {
    case 'nouvelle':
      return [
        { key: 'avance', label: STATUS.avance.label, desc: 'Enregistrer un acompte ou le paiement total', reco: true },
        { key: 'attente', label: STATUS.attente.label, desc: STATUS.attente.desc },
        { key: 'annulee', label: STATUS.annulee.label, desc: STATUS.annulee.desc },
      ];
    case 'avance':
      return [
        { key: 'transit', label: STATUS.transit.label, desc: 'Marquer la commande reçue au point relais', reco: true },
        { key: 'attente', label: STATUS.attente.label, desc: STATUS.attente.desc },
        { key: 'annulee', label: STATUS.annulee.label, desc: STATUS.annulee.desc },
      ];
    case 'transit':
      return [
        { key: 'validee', label: STATUS.validee.label, desc: 'Confirmer la livraison au client', reco: true },
        { key: 'attente', label: STATUS.attente.label, desc: STATUS.attente.desc },
        { key: 'annulee', label: STATUS.annulee.label, desc: STATUS.annulee.desc },
      ];
    default:
      return [];
  }
}

export function paymentState(paid: number, total: number): 'np' | 'pp' | 'tp' {
  if (paid <= 0) return 'np';
  if (paid >= total) return 'tp';
  return 'pp';
}

export const PAYSTATES: Record<'np' | 'pp' | 'tp', { label: string; cls: string }> = {
  np: { label: 'Non payé', cls: 'annulee' },
  pp: { label: 'Partiellement payé', cls: 'attente' },
  tp: { label: 'Totalement payé', cls: 'validee' },
};

export const PAYMENT_MODES: { value: 'especes' | 'wave' | 'orange_money' | 'mtn_money'; label: string }[] = [
  { value: 'especes', label: 'Espèces' },
  { value: 'orange_money', label: 'Orange Money' },
  { value: 'wave', label: 'Wave' },
  { value: 'mtn_money', label: 'MTN Money' },
];

export function formatFcfa(n: number): string {
  const digits = Math.max(0, Math.round(n)).toString();
  const withSeparators = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return withSeparators + ' F';
}
