import { LogOut, MapPin, Package, Plus, Trash2, User } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';

export function AccountPage() {
  const { t } = useLanguage();
  const {
    customer,
    customerToken,
    customerOrders,
    setCustomerSession,
    clearCustomerSession,
    refreshCustomerAccount,
    customerFetch,
  } = useAuth();

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'orders' | 'profile' | 'addresses'>('orders');

  // Profile form
  const [profName, setProfName] = useState('');
  const [profPhone, setProfPhone] = useState('');
  const [profSaved, setProfSaved] = useState(false);

  // Address form
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrCountry, setAddrCountry] = useState('United Arab Emirates');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrLine, setAddrLine] = useState('');
  const [addrPostal, setAddrPostal] = useState('');
  const [addrPhone, setAddrPhone] = useState('');

  useEffect(() => {
    if (customerToken) {
      void refreshCustomerAccount();
    }
  }, [customerToken]);

  useEffect(() => {
    if (customer) {
      setProfName(customer.name);
      setProfPhone(customer.phone);
    }
  }, [customer]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(
        authMode === 'login'
          ? { email, password }
          : { name, email, phone, password },
      ),
    });
    const json = await res.json();
    if (!res.ok) {
      setAuthError(json.error || 'Authentication failed.');
      return;
    }
    setCustomerSession(json.token, json.customer);
  };

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    setProfSaved(false);
    const res = await customerFetch('/api/account/profile', {
      method: 'PUT',
      body: JSON.stringify({ name: profName, phone: profPhone }),
    });
    if (res.ok) {
      await refreshCustomerAccount();
      setProfSaved(true);
    }
  };

  const handleAddAddress = async (e: FormEvent) => {
    e.preventDefault();
    const res = await customerFetch('/api/account/addresses', {
      method: 'POST',
      body: JSON.stringify({
        label: addrLabel,
        country: addrCountry,
        city: addrCity,
        state: addrState,
        address: addrLine,
        postalCode: addrPostal,
        phone: addrPhone,
      }),
    });
    if (res.ok) {
      setAddrCity('');
      setAddrState('');
      setAddrLine('');
      setAddrPostal('');
      setAddrPhone('');
      await refreshCustomerAccount();
    }
  };

  const handleDeleteAddress = async (id: string) => {
    await customerFetch(`/api/account/addresses/${id}`, { method: 'DELETE' });
    await refreshCustomerAccount();
  };

  if (!customer) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="border border-[#E8E5E0] bg-white p-8">
          <h1 className="font-editorial text-3xl font-medium text-[#171717]">
            {t.account.title}
          </h1>

          <div className="mt-6 grid grid-cols-2 border-b border-[#E8E5E0]">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setAuthError(null);
              }}
              className={`pb-3 text-xs font-semibold ${
                authMode === 'login'
                  ? 'border-b-2 border-[#171717] text-[#171717]'
                  : 'text-[#777777]'
              }`}
            >
              {t.account.signIn}
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setAuthError(null);
              }}
              className={`pb-3 text-xs font-semibold ${
                authMode === 'register'
                  ? 'border-b-2 border-[#171717] text-[#171717]'
                  : 'text-[#777777]'
              }`}
            >
              {t.account.register}
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
            {authMode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#444444] mb-1">
                    {t.checkout.fullName}
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full border border-[#E8E5E0] px-3 py-2.5 text-sm focus:border-[#171717] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#444444] mb-1">
                    {t.checkout.phone}
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full border border-[#E8E5E0] px-3 py-2.5 text-sm focus:border-[#171717] focus:outline-none"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-[#444444] mb-1">
                {t.checkout.email}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-[#E8E5E0] px-3 py-2.5 text-sm focus:border-[#171717] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#444444] mb-1">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-[#E8E5E0] px-3 py-2.5 text-sm focus:border-[#171717] focus:outline-none"
              />
            </div>

            {authError && (
              <p className="text-xs text-red-600">{authError}</p>
            )}

            <button
              type="submit"
              className="w-full bg-[#171717] py-3 text-xs font-semibold text-white hover:bg-[#2a2a2a]"
            >
              {authMode === 'login' ? t.account.signIn : t.account.register}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E8E5E0] pb-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-editorial text-4xl font-medium text-[#171717]">
            {customer.name}
          </h1>
          <p className="mt-1 text-xs text-[#777777]">{customer.email}</p>
        </div>
        <button
          type="button"
          onClick={clearCustomerSession}
          className="inline-flex items-center gap-2 border border-[#E8E5E0] bg-white px-4 py-2 text-xs font-medium text-[#171717] hover:border-[#171717]"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>{t.account.logout}</span>
        </button>
      </div>

      <div className="mt-8 flex gap-6 border-b border-[#E8E5E0]">
        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className={`flex items-center gap-2 pb-3 text-xs font-semibold ${
            activeTab === 'orders'
              ? 'border-b-2 border-[#171717] text-[#171717]'
              : 'text-[#777777]'
          }`}
        >
          <Package className="h-3.5 w-3.5" />
          <span>{t.account.orders}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('addresses')}
          className={`flex items-center gap-2 pb-3 text-xs font-semibold ${
            activeTab === 'addresses'
              ? 'border-b-2 border-[#171717] text-[#171717]'
              : 'text-[#777777]'
          }`}
        >
          <MapPin className="h-3.5 w-3.5" />
          <span>{t.account.addresses}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`flex items-center gap-2 pb-3 text-xs font-semibold ${
            activeTab === 'profile'
              ? 'border-b-2 border-[#171717] text-[#171717]'
              : 'text-[#777777]'
          }`}
        >
          <User className="h-3.5 w-3.5" />
          <span>{t.account.profile}</span>
        </button>
      </div>

      <div className="mt-8">
        {activeTab === 'orders' && (
          <div className="space-y-4">
            {customerOrders.length === 0 ? (
              <div className="border border-[#E8E5E0] bg-white p-10 text-center text-sm text-[#777777]">
                {t.account.noOrders}
              </div>
            ) : (
              customerOrders.map((o) => (
                <div
                  key={o.id}
                  className="flex flex-col justify-between gap-4 border border-[#E8E5E0] bg-white p-6 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="font-mono text-xs text-[#777777]">
                      {o.createdAt.slice(0, 10)}
                    </p>
                    <h3 className="mt-1 font-editorial text-xl font-medium text-[#171717]">
                      {o.orderNumber}
                    </h3>
                    <p className="mt-1 text-xs text-[#666666]">
                      {o.orderStatus} · {o.paymentStatus} · {o.city}, {o.country}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-semibold tabular-nums">
                      ${o.totalUsd.toFixed(2)} USD
                    </span>
                    <Link
                      to="/track-order"
                      className="border border-[#171717] px-4 py-2 text-xs font-medium text-[#171717] hover:bg-[#171717] hover:text-white"
                    >
                      {t.nav.trackOrder}
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'profile' && (
          <form
            onSubmit={handleProfileSave}
            className="max-w-md space-y-4 border border-[#E8E5E0] bg-white p-6"
          >
            <div>
              <label className="block text-xs font-medium text-[#444444] mb-1">
                {t.checkout.fullName}
              </label>
              <input
                type="text"
                required
                value={profName}
                onChange={(e) => setProfName(e.target.value)}
                className="w-full border border-[#E8E5E0] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#444444] mb-1">
                {t.checkout.phone}
              </label>
              <input
                type="text"
                value={profPhone}
                onChange={(e) => setProfPhone(e.target.value)}
                className="w-full border border-[#E8E5E0] px-3 py-2 text-sm"
              />
            </div>
            {profSaved && (
              <p className="text-xs text-[#16A34A]">Profile saved.</p>
            )}
            <button
              type="submit"
              className="bg-[#171717] px-6 py-2.5 text-xs font-semibold text-white"
            >
              {t.common.save}
            </button>
          </form>
        )}

        {activeTab === 'addresses' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <div className="space-y-4">
              {customer.addresses.map((a) => (
                <div
                  key={a.id}
                  className="flex items-start justify-between border border-[#E8E5E0] bg-white p-5"
                >
                  <div className="text-xs space-y-1">
                    <p className="font-semibold text-[#171717]">{a.label}</p>
                    <p className="text-[#555555]">{a.address}</p>
                    <p className="text-[#555555]">
                      {a.city}, {a.state} {a.postalCode}
                    </p>
                    <p className="text-[#555555]">{a.country} · {a.phone}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteAddress(a.id)}
                    className="text-[#777777] hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleAddAddress}
              className="space-y-3 border border-[#E8E5E0] bg-white p-6"
            >
              <h3 className="flex items-center gap-2 font-editorial text-xl font-medium">
                <Plus className="h-4 w-4" />
                <span>{t.account.addAddress}</span>
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value)}
                  placeholder="Label (Home / Office)"
                  className="border border-[#E8E5E0] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  required
                  value={addrCountry}
                  onChange={(e) => setAddrCountry(e.target.value)}
                  placeholder="Country"
                  className="border border-[#E8E5E0] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  required
                  value={addrCity}
                  onChange={(e) => setAddrCity(e.target.value)}
                  placeholder="City"
                  className="border border-[#E8E5E0] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  required
                  value={addrState}
                  onChange={(e) => setAddrState(e.target.value)}
                  placeholder="State / Emirate"
                  className="border border-[#E8E5E0] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  required
                  value={addrPostal}
                  onChange={(e) => setAddrPostal(e.target.value)}
                  placeholder="Postal Code"
                  className="border border-[#E8E5E0] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  required
                  value={addrPhone}
                  onChange={(e) => setAddrPhone(e.target.value)}
                  placeholder="Phone"
                  className="border border-[#E8E5E0] px-3 py-2 text-xs"
                />
              </div>
              <input
                type="text"
                required
                value={addrLine}
                onChange={(e) => setAddrLine(e.target.value)}
                placeholder="Street Address"
                className="w-full border border-[#E8E5E0] px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="bg-[#171717] px-5 py-2.5 text-xs font-semibold text-white"
              >
                {t.common.save}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
