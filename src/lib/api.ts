import axios from 'axios';

const API_BASE = 'https://v2.daymondboutique.com/api/v2/ambassador';
const PUBLIC_API_BASE = 'https://v2.daymondboutique.com/api/v2';

export const apiClient = axios.create({
  baseURL: API_BASE,
  headers: { Accept: 'application/json' },
});

// Client sans le préfixe /ambassador, pour les endpoints publics partagés (ex. liste des villes)
const publicClient = axios.create({
  baseURL: PUBLIC_API_BASE,
  headers: { Accept: 'application/json' },
});

apiClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('ambassador_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('ambassador_token');
      localStorage.removeItem('ambassador_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ─── Types ────────────────────────────────────────────────────────────────────

export type DisplayStatus = 'nouvelle' | 'avance' | 'transit' | 'validee' | 'attente' | 'annulee';
export type PaymentMode = 'especes' | 'wave' | 'orange_money' | 'mtn_money';

export interface OrderItem {
  id: number;
  product_id: number;
  product_name: string | null;
  price: number;
  quantity: number;
  fees: number;
}

export interface AmbassadorOrder {
  id: number;
  reference: string;
  display_status: DisplayStatus;
  status: string;
  items: OrderItem[];
  total: number;
  paid_amount: number;
  remaining_amount: number;
  payment_mode: PaymentMode | null;
  client: { name: string | null; phone_number: string | null };
  delivery_city: string | null;
  detail: string | null;
  correspondant_name: string | null;
  correspondant_phone: string | null;
  blocked_reason: string | null;
  blocked_at: string | null;
  created_at: string;
  created_at_fr: string;
}

export interface DashboardCounts {
  focal_point_id: number;
  counts: Record<DisplayStatus, number>;
  total: number;
}

export interface Wallet {
  id: number;
  amount: number;
  total_amount: number;
}

export interface Transaction {
  id: number;
  reference: string;
  amount: number;
  category: string;
  status: string;
  note: string | null;
  created_at: string;
  created_at_fr: string;
}

export interface WalletIndexResponse {
  wallet: Wallet;
  amount_today: number;
  amount_period: number;
  last_transaction: Transaction | null;
}

export interface Ambassador {
  id: number;
  user_id: number;
  focal_point_id: number;
  is_admin: boolean;
  first_name: string;
  last_name: string | null;
}

export interface FocalPoint {
  id: number;
  city: { id: number; name: string } | null;
  logo: string | null;
  name: string;
  email: string | null;
  phone_number: string | null;
  address: string | null;
  activity_type: string | null;
  description: string | null;
  payout_operator: PaymentMode | null;
  payout_phone_number: string | null;
  payout_beneficiary_name: string | null;
}

export interface ProfileResponse {
  ambassador: Ambassador;
  focal_point: FocalPoint;
  user: { phone_number: string | null; phone_number_2: string | null; email: string | null };
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface RegisterPayload {
  company_name: string;
  city_id: number;
  address: string;
  first_name: string;
  last_name?: string;
  phone_number: string;
  email: string;
  password: string;
  password_confirmation: string;
}

export const authApi = {
  login: (data: { email: string; password: string }) =>
    publicClient.post<{ data: { user: unknown; token: string; option: { role: string; is_admin: boolean } } }>(
      '/auth/ambassador/login',
      data
    ),

  register: (data: RegisterPayload) =>
    publicClient.post<{ data: { user: unknown; token: string; option: { role: string; is_admin: boolean } } }>(
      '/auth/ambassador/register',
      data
    ),
};

// ─── Villes (endpoint public, hors namespace ambassador) ───────────────────────

export const citiesApi = {
  list: () => publicClient.get<{ data: { id: number; name: string }[] }>('/params/data', { params: { option: 'city' } }),
};

// ─── Dashboard ────────────────────────────────────────────────────────────────

export const dashboardApi = {
  get: (days?: number) => apiClient.get<{ data: DashboardCounts }>('/dashboard', { params: { days } }),
};

// ─── Commandes ────────────────────────────────────────────────────────────────

export const ordersApi = {
  list: (params?: { page?: number; status?: string; person?: string; days?: number; from?: string; to?: string }) =>
    apiClient.get<{ data: AmbassadorOrder[]; meta: { current_page: number; last_page: number; total: number } }>(
      '/order',
      { params }
    ),

  get: (id: number) => apiClient.get<{ data: AmbassadorOrder }>(`/order/${id}`),

  updateStatus: (id: number, status: 'recieved' | 'validated' | 'canceled', reason?: string) =>
    apiClient.put<{ data: AmbassadorOrder }>(`/order/${id}`, { status, reason }),

  payment: (id: number, amount: number, mode: PaymentMode) =>
    apiClient.put<{ data: AmbassadorOrder }>(`/order/${id}/payment`, { amount, mode }),

  blocked: (id: number, reason: string | null) =>
    apiClient.put<{ data: AmbassadorOrder }>(`/order/${id}/blocked`, { reason }),
};

// ─── Wallet ───────────────────────────────────────────────────────────────────

export const walletApi = {
  index: (days?: number) => apiClient.get<{ data: WalletIndexResponse }>('/wallet', { params: { days } }),

  transactions: (params?: { page?: number; days?: number; from?: string; to?: string; category?: string }) =>
    apiClient.get<{ data: Transaction[]; meta: { current_page: number; last_page: number; total: number } }>(
      '/transactions',
      { params }
    ),
};

// ─── Profil ───────────────────────────────────────────────────────────────────

export const profileApi = {
  show: () => apiClient.get<{ data: ProfileResponse }>('/profile'),

  updateCompany: (data: { name: string; address?: string; city_id?: number; activity_type?: string; description?: string }) =>
    apiClient.put<{ data: FocalPoint }>('/profile/company', data),

  updateManager: (data: { first_name: string; last_name?: string; phone_number: string; phone_number_2?: string; email?: string }) =>
    apiClient.put<{ data: Ambassador }>('/profile/manager', data),

  updatePayoutAccount: (data: { payout_operator: PaymentMode; payout_phone_number: string; payout_beneficiary_name: string }) =>
    apiClient.put<{ data: FocalPoint }>('/profile/payout', data),
};
