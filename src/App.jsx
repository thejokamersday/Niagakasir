import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Menu, X, ShoppingCart, Package, Users, BookOpen, BarChart3, Settings,
  Smartphone, Wallet, Share2, Store, HelpCircle, LogOut, Plus, Minus,
  Trash2, Search, Camera, CheckCircle2, AlertTriangle, Printer, MessageCircle,
  Edit3, RefreshCw, Download, FileText, CreditCard, Banknote, QrCode, Clock,
  Shield, Layers, History, Copy, Check, RotateCcw, Eye, Bluetooth, Wifi, WifiOff
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid
} from 'recharts';
import { supabase } from './supabaseClient';

// --- KONSTANTA & FORMATTER INDONESIA ---
const STORAGE_KEY = 'niagakasir_pos_v2_cache';

const formatRupiah = (angka) => {
  const num = Number(angka) || 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num);
};

const formatTanggal = (isoString, denganJam = true) => {
  if (!isoString) return '-';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '-';
  const opts = {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(denganJam ? { hour: '2-digit', minute: '2-digit' } : {}),
  };
  return new Intl.DateTimeFormat('id-ID', opts).format(date);
};

const todayISO = (offsetDays = 0, hour = 10) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  d.setHours(hour, 15, 0, 0);
  return d.toISOString();
};

// --- DATA CONTOH AWAL (SEED DATA) ---
const INITIAL_CATEGORIES = [
  { id: 'kat-1', name: 'Makanan & Minuman', color: '#1e3a8a' },
  { id: 'kat-2', name: 'Sembako & Bahan Pokok', color: '#0369a1' },
  { id: 'kat-3', name: 'Jasa & Layanan', color: '#0f766e' },
];

const INITIAL_PRODUCTS = [
  { id: 'prd-1', name: 'Kopi Susu Gula Aren', sku: 'MIN-001', price: 15000, cost: 8000, stock: 45, unit: 'cup', categoryId: 'kat-1', type: 'barang', photo: '' },
  { id: 'prd-2', name: 'Es Teh Manis Jumbo', sku: 'MIN-002', price: 5000, cost: 2000, stock: 80, unit: 'gelas', categoryId: 'kat-1', type: 'barang', photo: '' },
  { id: 'prd-3', name: 'Roti Bakar Cokelat Keju', sku: 'MAK-001', price: 18000, cost: 10000, stock: 20, unit: 'porsi', categoryId: 'kat-1', type: 'barang', photo: '' },
  { id: 'prd-4', name: 'Indomie Goreng Spesial', sku: 'MAK-002', price: 12000, cost: 6500, stock: 4, unit: 'porsi', categoryId: 'kat-1', type: 'barang', photo: '' },
  { id: 'prd-5', name: 'Beras Premium 5kg', sku: 'SMB-001', price: 72000, cost: 65000, stock: 18, unit: 'karung', categoryId: 'kat-2', type: 'barang', photo: '' },
  { id: 'prd-6', name: 'Minyak Goreng 1L', sku: 'SMB-002', price: 17500, cost: 15000, stock: 3, unit: 'botol', categoryId: 'kat-2', type: 'barang', photo: '' },
  { id: 'prd-7', name: 'Gula Pasir 1kg', sku: 'SMB-003', price: 16000, cost: 13500, stock: 25, unit: 'kg', categoryId: 'kat-2', type: 'barang', photo: '' },
  { id: 'prd-8', name: 'Telur Ayam 1kg', sku: 'SMB-004', price: 28000, cost: 24500, stock: 14, unit: 'kg', categoryId: 'kat-2', type: 'barang', photo: '' },
  { id: 'prd-9', name: 'Jasa Cetak / Fotokopi', sku: 'JAS-001', price: 1000, cost: 300, stock: 999, unit: 'lembar', categoryId: 'kat-3', type: 'jasa', photo: '' },
  { id: 'prd-10', name: 'Jasa Antar Kurir Lokal', sku: 'JAS-002', price: 10000, cost: 5000, stock: 999, unit: 'kali', categoryId: 'kat-3', type: 'jasa', photo: '' },
];

const INITIAL_CUSTOMERS = [
  { id: 'pel-1', name: 'Budi Santoso', phone: '081234567890', address: 'Jl. Merdeka No. 12', notes: 'Pelanggan tetap pagi' },
  { id: 'pel-2', name: 'Siti Aminah', phone: '085678901234', address: 'Perum Griya Asri Blok B4', notes: 'Sering belanja sembako' },
  { id: 'pel-3', name: 'Warung Mbak Yanti', phone: '089876543210', address: 'Pasar Baru Kios 7', notes: 'Ambil grosir & kasbon mingguan' },
];

const INITIAL_TRANSACTIONS = [
  {
    id: 'TRX-2026-001',
    date: todayISO(-2, 9),
    cashier: 'Pemilik Toko',
    customerId: 'pel-1',
    customerName: 'Budi Santoso',
    paymentMethod: 'tunai',
    cashReceived: 50000,
    change: 17000,
    total: 33000,
    totalCost: 18000,
    status: 'selesai',
    items: [
      { productId: 'prd-1', name: 'Kopi Susu Gula Aren', price: 15000, cost: 8000, qty: 1, note: 'Es sedang', type: 'barang' },
      { productId: 'prd-3', name: 'Roti Bakar Cokelat Keju', price: 18000, cost: 10000, qty: 1, note: '', type: 'barang' },
    ],
  },
  {
    id: 'TRX-2026-002',
    date: todayISO(-1, 14),
    cashier: 'Kasir Ani',
    customerId: 'pel-2',
    customerName: 'Siti Aminah',
    paymentMethod: 'qris',
    cashReceived: 105500,
    change: 0,
    total: 105500,
    totalCost: 93500,
    status: 'selesai',
    items: [
      { productId: 'prd-5', name: 'Beras Premium 5kg', price: 72000, cost: 65000, qty: 1, note: '', type: 'barang' },
      { productId: 'prd-6', name: 'Minyak Goreng 1L', price: 17500, cost: 15000, qty: 1, note: '', type: 'barang' },
      { productId: 'prd-7', name: 'Gula Pasir 1kg', price: 16000, cost: 13500, qty: 1, note: '', type: 'barang' },
    ],
  },
  {
    id: 'TRX-2026-003',
    date: todayISO(0, 11),
    cashier: 'Kasir Ani',
    customerId: 'pel-3',
    customerName: 'Warung Mbak Yanti',
    paymentMethod: 'kasbon',
    cashReceived: 0,
    change: 0,
    total: 56000,
    totalCost: 49000,
    status: 'selesai',
    items: [
      { productId: 'prd-8', name: 'Telur Ayam 1kg', price: 28000, cost: 24500, qty: 2, note: 'Pakai peti', type: 'barang' },
    ],
  },
];

const INITIAL_KASBON = [
  {
    id: 'KSB-001',
    customerId: 'pel-3',
    customerName: 'Warung Mbak Yanti',
    transactionId: 'TRX-2026-003',
    date: todayISO(0, 11),
    totalAmount: 56000,
    paidAmount: 20000,
    note: 'Belanja telur 2 kg, bayar DP 20rb',
    payments: [
      { id: 'PAY-1', date: todayISO(0, 13), amount: 20000, note: 'Cicilan pertama tunai' },
    ],
  },
];

const INITIAL_STOCK_HISTORY = [
  { id: 'STK-1', date: todayISO(-2, 8), productId: 'prd-1', productName: 'Kopi Susu Gula Aren', change: 50, type: 'masuk', note: 'Stok awal harian' },
  { id: 'STK-2', date: todayISO(-1, 14), productId: 'prd-5', productName: 'Beras Premium 5kg', change: -1, type: 'penjualan', note: 'Transaksi TRX-2026-002' },
  { id: 'STK-3', date: todayISO(0, 11), productId: 'prd-8', productName: 'Telur Ayam 1kg', change: -2, type: 'penjualan', note: 'Transaksi TRX-2026-003' },
];

const INITIAL_SETTINGS = {
  storeName: 'Toko Berkah Niaga',
  storeAddress: 'Jl. Pasar Baru No. 45, Bandung',
  storePhone: '0812-9000-1122',
  storeLogo: '',
  receiptHeader: 'Selamat Datang & Selamat Berbelanja',
  receiptFooter: 'Terima kasih! Barang yang sudah dibeli tidak dapat ditukar.',
  showCashierOnReceipt: true,
  showSkuOnReceipt: false,
  bankInfo: 'BCA 1234567890 a.n. Toko Berkah Niaga',
  paymentMethods: {
    tunai: true,
    transfer: true,
    qris: true,
    kasbon: true,
  },
  printerSize: '58mm',
  printerName: 'Belum terhubung',
};

// --- MAPPER DATABASE SUPABASE (snake_case <-> camelCase) ---
const fromDbProduct = (r) => ({
  id: r.id,
  name: r.name,
  sku: r.sku || '',
  price: Number(r.price) || 0,
  cost: Number(r.cost) || 0,
  stock: Number(r.stock) || 0,
  unit: r.unit || 'pcs',
  categoryId: r.category_id || '',
  type: r.type || 'barang',
  photo: r.photo || '',
});

const toDbProduct = (p) => ({
  id: p.id,
  name: p.name,
  sku: p.sku || '',
  price: Number(p.price) || 0,
  cost: Number(p.cost) || 0,
  stock: Number(p.stock) || 0,
  unit: p.unit || 'pcs',
  category_id: p.categoryId || null,
  type: p.type || 'barang',
  photo: p.photo || '',
});

const fromDbTx = (r) => ({
  id: r.id,
  date: r.date,
  cashier: r.cashier || '',
  customerId: r.customer_id || '',
  customerName: r.customer_name || 'Pelanggan Umum',
  paymentMethod: r.payment_method || 'tunai',
  cashReceived: Number(r.cash_received) || 0,
  change: Number(r.change_amount) || 0,
  total: Number(r.total) || 0,
  totalCost: Number(r.total_cost) || 0,
  status: r.status || 'selesai',
  items: Array.isArray(r.items) ? r.items : [],
});

const toDbTx = (t) => ({
  id: t.id,
  date: t.date,
  cashier: t.cashier || '',
  customer_id: t.customerId || '',
  customer_name: t.customerName || 'Pelanggan Umum',
  payment_method: t.paymentMethod || 'tunai',
  cash_received: Number(t.cashReceived) || 0,
  change_amount: Number(t.change) || 0,
  total: Number(t.total) || 0,
  total_cost: Number(t.totalCost) || 0,
  status: t.status || 'selesai',
  items: t.items || [],
});

const fromDbKasbon = (r) => ({
  id: r.id,
  customerId: r.customer_id || '',
  customerName: r.customer_name || '',
  transactionId: r.transaction_id || '',
  date: r.date,
  totalAmount: Number(r.total_amount) || 0,
  paidAmount: Number(r.paid_amount) || 0,
  note: r.note || '',
  payments: Array.isArray(r.payments) ? r.payments : [],
});

const toDbKasbon = (k) => ({
  id: k.id,
  customer_id: k.customerId || '',
  customer_name: k.customerName || '',
  transaction_id: k.transactionId || '',
  date: k.date,
  total_amount: Number(k.totalAmount) || 0,
  paid_amount: Number(k.paidAmount) || 0,
  note: k.note || '',
  payments: k.payments || [],
});

const fromDbStock = (r) => ({
  id: r.id,
  date: r.date,
  productId: r.product_id || '',
  productName: r.product_name || '',
  change: Number(r.change) || 0,
  type: r.type || 'masuk',
  note: r.note || '',
});

const toDbStock = (s) => ({
  id: s.id,
  date: s.date,
  product_id: s.productId || '',
  product_name: s.productName || '',
  change: Number(s.change) || 0,
  type: s.type || 'masuk',
  note: s.note || '',
});

// --- LOGO NIAGAKASIR ---
function BrandLogo({ size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className="shrink-0">
      <rect width="40" height="40" rx="10" fill="#1E3A8A" />
      <path d="M11 14C11 12.3431 12.3431 11 14 11H26C27.6569 11 29 12.3431 29 14V18H11V14Z" fill="#60A5FA" />
      <rect x="11" y="20" width="18" height="9" rx="2" fill="white" />
      <circle cx="15" cy="24.5" r="1.5" fill="#1E3A8A" />
      <rect x="19" y="23.5" width="7" height="2" rx="1" fill="#1E3A8A" />
    </svg>
  );
}

// --- KOMPONEN UTAMA ---
export default function App() {
  const loadSaved = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {
      // ignore storage errors
    }
    return null;
  };

  const saved = useMemo(() => loadSaved(), []);

  const [user, setUser] = useState(saved?.user || null);
  const [activePage, setActivePage] = useState('kasir');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [syncStatus, setSyncStatus] = useState('loading'); // 'loading' | 'online' | 'offline'

  const [categories, setCategories] = useState(saved?.categories || INITIAL_CATEGORIES);
  const [products, setProducts] = useState(saved?.products || INITIAL_PRODUCTS);
  const [customers, setCustomers] = useState(saved?.customers || INITIAL_CUSTOMERS);
  const [transactions, setTransactions] = useState(saved?.transactions || INITIAL_TRANSACTIONS);
  const [kasbons, setKasbons] = useState(saved?.kasbons || INITIAL_KASBON);
  const [stockHistory, setStockHistory] = useState(saved?.stockHistory || INITIAL_STOCK_HISTORY);
  const [settings, setSettings] = useState(saved?.settings || INITIAL_SETTINGS);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 2900 ? null : prev));
    }, 3000);
  }, []);

  // Simpan cache lokal sebagai cadangan
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          user,
          categories,
          products,
          customers,
          transactions,
          kasbons,
          stockHistory,
          settings,
        })
      );
    } catch (e) {
      // ignore storage quota errors
    }
  }, [user, categories, products, customers, transactions, kasbons, stockHistory, settings]);

  // Seed data contoh ke Supabase bila database masih kosong
  const seedSupabaseData = useCallback(async () => {
    await supabase.from('categories').upsert(INITIAL_CATEGORIES);
    await supabase.from('products').upsert(INITIAL_PRODUCTS.map(toDbProduct));
    await supabase.from('customers').upsert(INITIAL_CUSTOMERS);
    await supabase.from('transactions').upsert(INITIAL_TRANSACTIONS.map(toDbTx));
    await supabase.from('kasbons').upsert(INITIAL_KASBON.map(toDbKasbon));
    await supabase.from('stock_history').upsert(INITIAL_STOCK_HISTORY.map(toDbStock));
    await supabase.from('settings').upsert({ id: 1, data: INITIAL_SETTINGS });
  }, []);

  // Ambil seluruh data terbaru dari Supabase
  const fetchAllFromSupabase = useCallback(async (allowSeed = false) => {
    try {
      const [catRes, prdRes, custRes, txRes, ksbRes, stkRes, setRes] = await Promise.all([
        supabase.from('categories').select('*'),
        supabase.from('products').select('*'),
        supabase.from('customers').select('*'),
        supabase.from('transactions').select('*').order('date', { ascending: false }),
        supabase.from('kasbons').select('*').order('date', { ascending: false }),
        supabase.from('stock_history').select('*').order('date', { ascending: false }),
        supabase.from('settings').select('*').eq('id', 1).maybeSingle(),
      ]);

      const anyError =
        catRes.error || prdRes.error || custRes.error ||
        txRes.error || ksbRes.error || stkRes.error || setRes.error;

      if (anyError) {
        console.error('Supabase fetch error:', anyError);
        setSyncStatus('offline');
        return;
      }

      const isBrandNewDb =
        allowSeed &&
        (catRes.data?.length || 0) === 0 &&
        (prdRes.data?.length || 0) === 0 &&
        (custRes.data?.length || 0) === 0;

      if (isBrandNewDb) {
        await seedSupabaseData();
        setCategories(INITIAL_CATEGORIES);
        setProducts(INITIAL_PRODUCTS);
        setCustomers(INITIAL_CUSTOMERS);
        setTransactions(INITIAL_TRANSACTIONS);
        setKasbons(INITIAL_KASBON);
        setStockHistory(INITIAL_STOCK_HISTORY);
        setSettings(INITIAL_SETTINGS);
        setSyncStatus('online');
        return;
      }

      if (catRes.data) setCategories(catRes.data);
      if (prdRes.data) setProducts(prdRes.data.map(fromDbProduct));
      if (custRes.data) setCustomers(custRes.data);
      if (txRes.data) setTransactions(txRes.data.map(fromDbTx));
      if (ksbRes.data) setKasbons(ksbRes.data.map(fromDbKasbon));
      if (stkRes.data) setStockHistory(stkRes.data.map(fromDbStock));
      if (setRes.data?.data && Object.keys(setRes.data.data).length > 0) {
        setSettings({ ...INITIAL_SETTINGS, ...setRes.data.data });
      }
      setSyncStatus('online');
    } catch (err) {
      console.error('Supabase connection error:', err);
      setSyncStatus('offline');
    }
  }, [seedSupabaseData]);

  // Koneksi awal & Realtime Subscription antar HP
  useEffect(() => {
    fetchAllFromSupabase(true);

    const channel = supabase
      .channel('niagakasir-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'categories' }, () => fetchAllFromSupabase(false))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, () => fetchAllFromSupabase(false))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'customers' }, () => fetchAllFromSupabase(false))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, () => fetchAllFromSupabase(false))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'kasbons' }, () => fetchAllFromSupabase(false))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'stock_history' }, () => fetchAllFromSupabase(false))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'settings' }, () => fetchAllFromSupabase(false))
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchAllFromSupabase]);

  // --- HELPER SIMPAN KE SUPABASE ---
  const dbError = (err, label) => {
    if (err) {
      console.error(label, err);
      showToast(`Gagal sinkron ${label}. Cek koneksi internet.`, 'error');
      setSyncStatus('offline');
      return true;
    }
    setSyncStatus('online');
    return false;
  };

  const handleResetDemoData = async () => {
    setCategories(INITIAL_CATEGORIES);
    setProducts(INITIAL_PRODUCTS);
    setCustomers(INITIAL_CUSTOMERS);
    setTransactions(INITIAL_TRANSACTIONS);
    setKasbons(INITIAL_KASBON);
    setStockHistory(INITIAL_STOCK_HISTORY);
    setSettings(INITIAL_SETTINGS);
    try {
      await seedSupabaseData();
      showToast('Data contoh berhasil dikembalikan & disinkronkan ke Supabase.');
    } catch (e) {
      dbError(e, 'reset data');
    }
  };

  if (!user) {
    return (
      <LoginScreen
        syncStatus={syncStatus}
        onLogin={(loggedInUser) => {
          setUser(loggedInUser);
          setActivePage('kasir');
          showToast(`Selamat datang, ${loggedInUser.name}!`);
        }}
      />
    );
  }

  const menuGroups = [
    {
      label: 'Menu Utama (Tahap 1)',
      items: [
        { id: 'kasir', label: 'Transaksi Penjualan', icon: ShoppingCart },
        { id: 'manajemen', label: 'Manajemen', icon: Layers },
        { id: 'kasbon', label: 'Kasbon', icon: BookOpen },
        { id: 'laporan', label: 'Laporan', icon: BarChart3 },
        { id: 'pengaturan', label: 'Pengaturan', icon: Settings },
      ],
    },
    {
      label: 'Fitur Lanjutan (Tahap 2)',
      items: [
        { id: 'keuangan', label: 'Keuangan', icon: Wallet, stage: 'Tahap 2' },
        { id: 'staff', label: 'Manajemen Staff', icon: Shield, stage: 'Tahap 2' },
        { id: 'shift', label: 'Shift', icon: Clock, stage: 'Tahap 2' },
      ],
    },
    {
      label: 'Fitur Tambahan (Tahap 3)',
      items: [
        { id: 'ppob', label: 'PPOB', icon: Smartphone, stage: 'Tahap 3' },
        { id: 'ewallet', label: 'Integrasi E-Wallet', icon: QrCode, stage: 'Tahap 3' },
        { id: 'tokoonline', label: 'Toko Online Saya', icon: Store, stage: 'Tahap 3' },
        { id: 'referral', label: 'Referral', icon: Share2, stage: 'Tahap 3' },
        { id: 'bantuan', label: 'Kontak & Bantuan', icon: HelpCircle, stage: 'Tahap 3' },
      ],
    },
  ];

  const currentMenuTitle =
    menuGroups.flatMap((g) => g.items).find((i) => i.id === activePage)?.label || 'NiagaKasir';

  const lowStockCount = products.filter((p) => p.type === 'barang' && p.stock <= 5).length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col">
      {/* HEADER BAR */}
      <header className="sticky top-0 z-30 bg-blue-950 text-white shadow-md">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka Menu"
              className="p-2 rounded-lg hover:bg-blue-900 active:bg-blue-800 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
            >
              <Menu className="w-6 h-6" />
            </button>
            <div className="flex items-center gap-2.5 min-w-0">
              <BrandLogo size={32} />
              <div className="min-w-0">
                <h1 className="font-bold text-sm sm:text-base leading-tight truncate">
                  {currentMenuTitle}
                </h1>
                <p className="text-[11px] text-blue-200 truncate">{settings.storeName}</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => fetchAllFromSupabase(false)}
              title="Segarkan data dari Supabase"
              className={`flex items-center gap-1 text-[11px] px-2 py-1 rounded-full font-medium border ${
                syncStatus === 'online'
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                  : syncStatus === 'loading'
                  ? 'bg-blue-800 border-blue-700 text-blue-200'
                  : 'bg-amber-500/20 border-amber-400/40 text-amber-200'
              }`}
            >
              {syncStatus === 'online' ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
              <span className="hidden sm:inline">
                {syncStatus === 'online' ? 'Tersinkron' : syncStatus === 'loading' ? 'Memuat...' : 'Lokal'}
              </span>
            </button>
            {lowStockCount > 0 && (
              <button
                onClick={() => setActivePage('manajemen')}
                className="hidden md:flex items-center gap-1.5 bg-amber-500/20 border border-amber-400/40 text-amber-200 px-2.5 py-1 rounded-full text-xs font-medium hover:bg-amber-500/30"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>{lowStockCount} Menipis</span>
              </button>
            )}
            <span className="text-xs bg-blue-800 text-blue-100 px-2.5 py-1 rounded-full font-medium">
              {user.role === 'pemilik' ? 'Pemilik' : 'Kasir'}
            </span>
          </div>
        </div>
      </header>

      {/* DRAWER MENU SAMPING */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full shadow-2xl flex flex-col z-10">
            <div className="bg-blue-950 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <BrandLogo size={36} />
                <div>
                  <div className="font-bold text-base">NiagaKasir</div>
                  <div className="text-xs text-blue-200">
                    {user.name} ({user.role === 'pemilik' ? 'Pemilik' : 'Kasir'})
                  </div>
                </div>
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 rounded-lg hover:bg-blue-900"
                aria-label="Tutup Menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto p-3 space-y-4">
              {menuGroups.map((group) => (
                <div key={group.label}>
                  <div className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {group.label}
                  </div>
                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = activePage === item.id;
                      return (
                        <button
                          key={item.id}
                          onClick={() => {
                            setActivePage(item.id);
                            setDrawerOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                            isActive
                              ? 'bg-blue-900 text-white shadow-xs'
                              : 'text-slate-700 hover:bg-blue-50 hover:text-blue-900'
                          }`}
                        >
                          <span className="flex items-center gap-3">
                            <Icon className="w-4 h-4 shrink-0" />
                            <span>{item.label}</span>
                          </span>
                          {item.stage && (
                            <span
                              className={`text-[10px] px-1.5 py-0.5 rounded-md ${
                                isActive ? 'bg-blue-800 text-blue-100' : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {item.stage}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>

            <div className="p-3 border-t border-slate-200">
              <button
                onClick={async () => {
                  try { await supabase.auth.signOut(); } catch (e) {}
                  setUser(null);
                  setDrawerOpen(false);
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-50 text-red-700 hover:bg-red-100 font-medium text-sm transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar Akun</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* KONTEN HALAMAN */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-5 pb-24 sm:pb-8">
        {activePage === 'kasir' && (
          <KasirPage
            products={products}
            setProducts={setProducts}
            categories={categories}
            customers={customers}
            transactions={transactions}
            setTransactions={setTransactions}
            kasbons={kasbons}
            setKasbons={setKasbons}
            stockHistory={stockHistory}
            setStockHistory={setStockHistory}
            settings={settings}
            user={user}
            showToast={showToast}
            dbError={dbError}
          />
        )}

        {activePage === 'manajemen' && (
          <ManajemenPage
            products={products}
            setProducts={setProducts}
            categories={categories}
            setCategories={setCategories}
            customers={customers}
            setCustomers={setCustomers}
            transactions={transactions}
            kasbons={kasbons}
            setKasbons={setKasbons}
            stockHistory={stockHistory}
            setStockHistory={setStockHistory}
            showToast={showToast}
            dbError={dbError}
          />
        )}

        {activePage === 'kasbon' && (
          <KasbonPage
            kasbons={kasbons}
            setKasbons={setKasbons}
            customers={customers}
            showToast={showToast}
            dbError={dbError}
          />
        )}

        {activePage === 'laporan' && (
          <LaporanPage
            transactions={transactions}
            products={products}
            settings={settings}
            showToast={showToast}
          />
        )}

        {activePage === 'pengaturan' && (
          <PengaturanPage
            settings={settings}
            setSettings={setSettings}
            onResetDemo={handleResetDemoData}
            showToast={showToast}
            dbError={dbError}
          />
        )}

        {['keuangan', 'staff', 'shift', 'ppob', 'ewallet', 'tokoonline', 'referral', 'bantuan'].includes(activePage) && (
          <ComingSoonPage
            title={currentMenuTitle}
            onBackToKasir={() => setActivePage('kasir')}
          />
        )}
      </main>

      {/* TOAST NOTIFICATION */}
      {toast && (
        <div className="fixed bottom-20 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl shadow-lg bg-blue-950 text-white text-sm font-medium flex items-center gap-2 border border-blue-800 max-w-[90vw]">
          {toast.type === 'error' ? (
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 1. HALAMAN LOGIN (MENDUKUNG SUPABASE AUTH & AKUN CONTOH)
// ============================================================================
function LoginScreen({ onLogin, syncStatus }) {
  const [email, setEmail] = useState('pemilik@niagakasir.id');
  const [password, setPassword] = useState('pemilik123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const em = email.trim().toLowerCase();

    try {
      const { data, error: authErr } = await supabase.auth.signInWithPassword({
        email: em,
        password,
      });
      if (!authErr && data?.user) {
        onLogin({
          email: data.user.email,
          name: data.user.user_metadata?.name || em.split('@')[0],
          role: data.user.user_metadata?.role || (em.includes('kasir') ? 'kasir' : 'pemilik'),
        });
        setLoading(false);
        return;
      }
    } catch (err) {
      // fallback ke login akun contoh lokal bila belum ada user di Supabase Auth
    }

    if (em === 'pemilik@niagakasir.id' && password === 'pemilik123') {
      onLogin({ email: em, name: 'Pemilik Toko', role: 'pemilik' });
    } else if (em === 'kasir@niagakasir.id' && password === 'kasir123') {
      onLogin({ email: em, name: 'Kasir Ani', role: 'kasir' });
    } else if (em && password.length >= 4) {
      onLogin({
        email: em,
        name: em.split('@')[0],
        role: em.includes('kasir') ? 'kasir' : 'pemilik',
      });
    } else {
      setError('Masukkan email yang valid dan kata sandi minimal 4 karakter.');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-950 via-blue-900 to-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200">
        <div className="bg-blue-950 text-white p-6 text-center">
          <div className="flex justify-center mb-3">
            <BrandLogo size={52} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">NiagaKasir</h1>
          <p className="text-sm text-blue-200 mt-1">Aplikasi Kasir Mudah & Lengkap untuk UMKM</p>
          <div className="mt-2 inline-flex items-center gap-1.5 text-[11px] px-2.5 py-0.5 rounded-full bg-blue-900/80 text-blue-100">
            {syncStatus === 'online' ? (
              <>
                <Wifi className="w-3 h-3 text-emerald-400" />
                <span>Terhubung ke Supabase</span>
              </>
            ) : syncStatus === 'loading' ? (
              <span>Menghubungkan database...</span>
            ) : (
              <>
                <WifiOff className="w-3 h-3 text-amber-400" />
                <span>Mode Lokal (offline)</span>
              </>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="contoh@toko.id"
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Kata Sandi</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-blue-900 hover:bg-blue-800 disabled:bg-slate-400 text-white font-semibold text-sm transition-colors shadow-sm min-h-[44px]"
          >
            {loading ? 'Memproses...' : 'Masuk ke Kasir'}
          </button>

          <div className="pt-3 border-t border-slate-200">
            <p className="text-xs text-slate-500 text-center mb-2.5">
              Coba langsung dengan akun contoh:
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onLogin({ email: 'pemilik@niagakasir.id', name: 'Pemilik Toko', role: 'pemilik' })}
                className="px-3 py-2 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-900 text-xs font-semibold transition-colors"
              >
                Masuk sbg Pemilik
              </button>
              <button
                type="button"
                onClick={() => onLogin({ email: 'kasir@niagakasir.id', name: 'Kasir Ani', role: 'kasir' })}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-semibold transition-colors"
              >
                Masuk sbg Kasir
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// 2. HALAMAN TRANSAKSI PENJUALAN (KASIR)
// ============================================================================
function KasirPage({
  products, setProducts, categories, customers,
  transactions, setTransactions, kasbons, setKasbons,
  stockHistory, setStockHistory, settings, user, showToast, dbError,
}) {
  const [subTab, setSubTab] = useState('kasir');
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('semua');
  const [cart, setCart] = useState([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  const [scannerOpen, setScannerOpen] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [receiptModalTx, setReceiptModalTx] = useState(null);
  const [noteModalItem, setNoteModalItem] = useState(null);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = selectedCat === 'semua' || p.categoryId === selectedCat;
      const matchSearch =
        !q || p.name.toLowerCase().includes(q) || (p.sku && p.sku.toLowerCase().includes(q));
      return matchCat && matchSearch;
    });
  }, [products, search, selectedCat]);

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);

  const addToCart = (product) => {
    if (product.type === 'barang' && product.stock <= 0) {
      showToast(`Stok ${product.name} habis!`, 'error');
      return;
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        if (product.type === 'barang' && existing.qty + 1 > product.stock) {
          showToast(`Stok ${product.name} hanya tersisa ${product.stock}`, 'error');
          return prev;
        }
        return prev.map((i) => (i.productId === product.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          price: product.price,
          cost: product.cost,
          qty: 1,
          note: '',
          type: product.type,
        },
      ];
    });
  };

  const updateCartQty = (productId, delta) => {
    const prod = products.find((p) => p.id === productId);
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId !== productId) return item;
          const nextQty = item.qty + delta;
          if (nextQty <= 0) return null;
          if (prod && prod.type === 'barang' && nextQty > prod.stock) {
            showToast(`Maksimal stok ${prod.stock}`, 'error');
            return item;
          }
          return { ...item, qty: nextQty };
        })
        .filter(Boolean)
    );
  };

  const completeTransaction = async ({ paymentMethod, cashReceived, kasbonNote }) => {
    if (cart.length === 0) return;
    if (paymentMethod === 'kasbon' && !selectedCustomerId) {
      showToast('Pilih pelanggan terlebih dahulu untuk transaksi Kasbon!', 'error');
      return;
    }

    const cust = customers.find((c) => c.id === selectedCustomerId);
    const txId = `TRX-${new Date().getFullYear()}-${String(Date.now()).slice(-5)}`;
    const totalCost = cart.reduce((sum, i) => sum + (i.cost || 0) * i.qty, 0);
    const nowIso = new Date().toISOString();

    const newTx = {
      id: txId,
      date: nowIso,
      cashier: user.name,
      customerId: cust?.id || '',
      customerName: cust?.name || 'Pelanggan Umum',
      paymentMethod,
      cashReceived: paymentMethod === 'tunai' ? cashReceived : cartTotal,
      change: paymentMethod === 'tunai' ? Math.max(0, cashReceived - cartTotal) : 0,
      total: cartTotal,
      totalCost,
      status: 'selesai',
      items: cart,
    };

    const newStockLogs = [];
    const updatedProducts = [];
    const nextProducts = products.map((p) => {
      const sold = cart.find((c) => c.productId === p.id);
      if (!sold || p.type !== 'barang') return p;
      const updated = { ...p, stock: Math.max(0, p.stock - sold.qty) };
      updatedProducts.push(updated);
      newStockLogs.push({
        id: `STK-${Date.now()}-${p.id}`,
        date: nowIso,
        productId: p.id,
        productName: p.name,
        change: -sold.qty,
        type: 'penjualan',
        note: `Penjualan ${txId}`,
      });
      return updated;
    });

    setProducts(nextProducts);
    if (newStockLogs.length > 0) setStockHistory((prev) => [...newStockLogs, ...prev]);
    setTransactions((prev) => [newTx, ...prev]);

    let newKasbon = null;
    if (paymentMethod === 'kasbon' && cust) {
      newKasbon = {
        id: `KSB-${String(Date.now()).slice(-5)}`,
        customerId: cust.id,
        customerName: cust.name,
        transactionId: txId,
        date: nowIso,
        totalAmount: cartTotal,
        paidAmount: 0,
        note: kasbonNote || `Belanja kasbon ${txId}`,
        payments: [],
      };
      setKasbons((prev) => [newKasbon, ...prev]);
    }

    setCart([]);
    setSelectedCustomerId('');
    setPaymentModalOpen(false);
    setMobileCartOpen(false);
    setReceiptModalTx(newTx);

    // Simpan ke Supabase
    const { error: txErr } = await supabase.from('transactions').insert(toDbTx(newTx));
    dbError(txErr, 'transaksi');
    if (updatedProducts.length > 0) {
      await supabase.from('products').upsert(updatedProducts.map(toDbProduct));
    }
    if (newStockLogs.length > 0) {
      await supabase.from('stock_history').insert(newStockLogs.map(toDbStock));
    }
    if (newKasbon) {
      await supabase.from('kasbons').insert(toDbKasbon(newKasbon));
    }
    showToast('Transaksi tersimpan & disinkronkan!');
  };

  const handleRefundTransaction = async (txId) => {
    const tx = transactions.find((t) => t.id === txId);
    if (!tx || tx.status === 'batal') return;

    const nowIso = new Date().toISOString();
    const restoreLogs = [];
    const restoredProducts = [];

    setProducts((prev) =>
      prev.map((p) => {
        const item = tx.items.find((i) => i.productId === p.id);
        if (!item || p.type !== 'barang') return p;
        const updated = { ...p, stock: p.stock + item.qty };
        restoredProducts.push(updated);
        restoreLogs.push({
          id: `STK-REF-${Date.now()}-${p.id}`,
          date: nowIso,
          productId: p.id,
          productName: p.name,
          change: item.qty,
          type: 'masuk',
          note: `Batal/Refund ${tx.id}`,
        });
        return updated;
      })
    );
    if (restoreLogs.length > 0) setStockHistory((prev) => [...restoreLogs, ...prev]);
    setTransactions((prev) =>
      prev.map((t) => (t.id === txId ? { ...t, status: 'batal' } : t))
    );

    const { error } = await supabase.from('transactions').update({ status: 'batal' }).eq('id', txId);
    dbError(error, 'batal transaksi');
    if (restoredProducts.length > 0) {
      await supabase.from('products').upsert(restoredProducts.map(toDbProduct));
    }
    if (restoreLogs.length > 0) {
      await supabase.from('stock_history').insert(restoreLogs.map(toDbStock));
    }
    showToast(`Transaksi ${txId} dibatalkan & stok dikembalikan.`);
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2 bg-white p-1.5 rounded-xl border border-slate-200 w-full sm:w-fit">
        <button
          onClick={() => setSubTab('kasir')}
          className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
            subTab === 'kasir' ? 'bg-blue-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Layar Kasir
        </button>
        <button
          onClick={() => setSubTab('riwayat')}
          className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
            subTab === 'riwayat' ? 'bg-blue-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Riwayat Transaksi ({transactions.length})
        </button>
      </div>

      {subTab === 'kasir' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-7 xl:col-span-8 space-y-3">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama produk atau SKU..."
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <button
                onClick={() => setScannerOpen(true)}
                className="px-3.5 py-2.5 bg-blue-900 hover:bg-blue-800 text-white rounded-xl text-sm font-semibold flex items-center gap-2 shrink-0 min-h-[44px]"
              >
                <Camera className="w-4 h-4" />
                <span className="hidden sm:inline">Scan Barcode</span>
              </button>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">
              <button
                onClick={() => setSelectedCat('semua')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors ${
                  selectedCat === 'semua'
                    ? 'bg-blue-900 text-white border-blue-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Semua ({products.length})
              </button>
              {categories.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedCat(c.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors ${
                    selectedCat === c.id
                      ? 'bg-blue-900 text-white border-blue-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>

            {filteredProducts.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500 text-sm">
                Produk tidak ditemukan. Coba kata kunci lain.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-3">
                {filteredProducts.map((p) => {
                  const inCart = cart.find((i) => i.productId === p.id);
                  const isLow = p.type === 'barang' && p.stock <= 5;
                  const isOut = p.type === 'barang' && p.stock <= 0;
                  return (
                    <button
                      key={p.id}
                      onClick={() => addToCart(p)}
                      disabled={isOut}
                      className={`text-left bg-white rounded-2xl border p-3 transition-all flex flex-col justify-between relative ${
                        isOut
                          ? 'opacity-60 border-slate-200 cursor-not-allowed'
                          : inCart
                          ? 'border-blue-600 ring-2 ring-blue-100 shadow-sm'
                          : 'border-slate-200 hover:border-blue-400 hover:shadow-sm'
                      }`}
                    >
                      {inCart && (
                        <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-blue-900 text-white text-xs font-bold flex items-center justify-center shadow">
                          {inCart.qty}
                        </span>
                      )}
                      <div>
                        <div className="w-full h-20 rounded-xl bg-blue-50 flex items-center justify-center mb-2.5 overflow-hidden">
                          {p.photo ? (
                            <img src={p.photo} alt={p.name} className="w-full h-full object-cover" />
                          ) : (
                            <Package className="w-8 h-8 text-blue-800/60" />
                          )}
                        </div>
                        <div className="font-semibold text-sm text-slate-800 line-clamp-2 leading-snug">
                          {p.name}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{p.sku || '-'}</div>
                      </div>
                      <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between gap-1">
                        <span className="font-bold text-sm text-blue-900">{formatRupiah(p.price)}</span>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded-md font-medium ${
                            p.type === 'jasa'
                              ? 'bg-teal-50 text-teal-700'
                              : isOut
                              ? 'bg-red-100 text-red-700'
                              : isLow
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {p.type === 'jasa' ? 'Jasa' : isOut ? 'Habis' : `${p.stock} ${p.unit}`}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="hidden lg:block lg:col-span-5 xl:col-span-4 sticky top-20">
            <CartPanel
              cart={cart}
              customers={customers}
              selectedCustomerId={selectedCustomerId}
              setSelectedCustomerId={setSelectedCustomerId}
              updateCartQty={updateCartQty}
              removeFromCart={(id) => setCart((prev) => prev.filter((i) => i.productId !== id))}
              onClearCart={() => setCart([])}
              onEditNote={(item) => setNoteModalItem(item)}
              cartTotal={cartTotal}
              onCheckout={() => setPaymentModalOpen(true)}
            />
          </div>

          <div className="lg:hidden fixed bottom-0 left-0 right-0 z-20 bg-white border-t border-slate-200 p-3 shadow-lg">
            <button
              onClick={() => setMobileCartOpen(true)}
              className="w-full bg-blue-900 hover:bg-blue-800 text-white rounded-xl px-4 py-3 flex items-center justify-between font-semibold text-sm min-h-[48px]"
            >
              <span className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5" />
                <span>Keranjang ({cartCount} item)</span>
              </span>
              <span>{formatRupiah(cartTotal)}</span>
            </button>
          </div>

          {mobileCartOpen && (
            <div className="lg:hidden fixed inset-0 z-50 bg-slate-900/60 flex items-end">
              <div className="w-full bg-white rounded-t-2xl max-h-[88vh] flex flex-col overflow-hidden">
                <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-blue-950 text-white">
                  <span className="font-bold flex items-center gap-2">
                    <ShoppingCart className="w-5 h-5" /> Keranjang Belanja
                  </span>
                  <button onClick={() => setMobileCartOpen(false)} className="p-1">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="overflow-y-auto p-4">
                  <CartPanel
                    cart={cart}
                    customers={customers}
                    selectedCustomerId={selectedCustomerId}
                    setSelectedCustomerId={setSelectedCustomerId}
                    updateCartQty={updateCartQty}
                    removeFromCart={(id) => setCart((prev) => prev.filter((i) => i.productId !== id))}
                    onClearCart={() => setCart([])}
                    onEditNote={(item) => setNoteModalItem(item)}
                    cartTotal={cartTotal}
                    onCheckout={() => setPaymentModalOpen(true)}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-bold text-base text-slate-800">Riwayat Transaksi</h2>
            <span className="text-xs text-slate-500">Total {transactions.length} transaksi</span>
          </div>
          <div className="divide-y divide-slate-100">
            {transactions.map((tx) => (
              <div key={tx.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-sm text-blue-950">{tx.id}</span>
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${
                        tx.status === 'batal'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {tx.status === 'batal' ? 'Dibatalkan / Refund' : 'Selesai'}
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 font-medium uppercase">
                      {tx.paymentMethod}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {formatTanggal(tx.date)} • Pelanggan: {tx.customerName} • Kasir: {tx.cashier}
                  </div>
                  <div className="text-xs text-slate-600 mt-1">
                    {tx.items.map((i) => `${i.name} (${i.qty}x)`).join(', ')}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3">
                  <div className="font-bold text-base text-slate-900">{formatRupiah(tx.total)}</div>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => setReceiptModalTx(tx)}
                      className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-900 text-xs font-semibold flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" /> Struk
                    </button>
                    {tx.status !== 'batal' && (
                      <button
                        onClick={() => handleRefundTransaction(tx.id)}
                        className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold flex items-center gap-1"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Batal
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {noteModalItem && (
        <ModalWrapper title={`Catatan: ${noteModalItem.name}`} onClose={() => setNoteModalItem(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const val = e.target.note.value;
              setCart((prev) =>
                prev.map((i) => (i.productId === noteModalItem.productId ? { ...i, note: val } : i))
              );
              setNoteModalItem(null);
            }}
            className="space-y-4"
          >
            <input
              name="note"
              defaultValue={noteModalItem.note}
              placeholder="Contoh: Es sedikit, tanpa gula, bungkus terpisah..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNoteModalItem(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-blue-900 text-white text-sm font-semibold"
              >
                Simpan Catatan
              </button>
            </div>
          </form>
        </ModalWrapper>
      )}

      {scannerOpen && (
        <BarcodeScannerModal
          products={products}
          onDetected={(prod) => {
            addToCart(prod);
            setScannerOpen(false);
            showToast(`Produk ${prod.name} ditambahkan!`);
          }}
          onClose={() => setScannerOpen(false)}
        />
      )}

      {paymentModalOpen && (
        <PaymentModal
          total={cartTotal}
          settings={settings}
          selectedCustomer={customers.find((c) => c.id === selectedCustomerId)}
          onClose={() => setPaymentModalOpen(false)}
          onConfirm={completeTransaction}
        />
      )}

      {receiptModalTx && (
        <ReceiptModal
          tx={receiptModalTx}
          settings={settings}
          onClose={() => setReceiptModalTx(null)}
          showToast={showToast}
        />
      )}
    </div>
  );
}

function CartPanel({
  cart, customers, selectedCustomerId, setSelectedCustomerId,
  updateCartQty, removeFromCart, onClearCart, onEditNote, cartTotal, onCheckout,
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
      <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
        <span className="font-bold text-slate-800 flex items-center gap-2">
          <ShoppingCart className="w-4 h-4 text-blue-900" /> Keranjang
        </span>
        {cart.length > 0 && (
          <button
            onClick={onClearCart}
            className="text-xs text-red-600 hover:text-red-700 font-semibold"
          >
            Kosongkan
          </button>
        )}
      </div>

      <div className="p-3 border-b border-slate-100">
        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
          Pelanggan (Opsional, wajib jika Kasbon)
        </label>
        <select
          value={selectedCustomerId}
          onChange={(e) => setSelectedCustomerId(e.target.value)}
          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
        >
          <option value="">Pelanggan Umum</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.phone})
            </option>
          ))}
        </select>
      </div>

      <div className="divide-y divide-slate-100 max-h-[340px] overflow-y-auto">
        {cart.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-sm">
            Belum ada produk dipilih. Ketuk produk di sebelah kiri untuk menambahkan.
          </div>
        ) : (
          cart.map((item) => (
            <div key={item.productId} className="p-3 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-slate-800 truncate">{item.name}</div>
                  <div className="text-xs text-slate-500">{formatRupiah(item.price)}</div>
                  {item.note && (
                    <div className="text-[11px] text-blue-700 bg-blue-50 px-2 py-0.5 rounded mt-1 inline-block">
                      Catatan: {item.note}
                    </div>
                  )}
                </div>
                <div className="font-bold text-sm text-slate-900 shrink-0">
                  {formatRupiah(item.price * item.qty)}
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onEditNote(item)}
                    className="text-xs text-slate-500 hover:text-blue-700 underline"
                  >
                    {item.note ? 'Ubah catatan' : '+ Catatan'}
                  </button>
                  <button
                    onClick={() => removeFromCart(item.productId)}
                    className="text-xs text-red-500 hover:text-red-700"
                  >
                    Hapus
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => updateCartQty(item.productId, -1)}
                    className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-100"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-6 text-center text-sm font-bold">{item.qty}</span>
                  <button
                    onClick={() => updateCartQty(item.productId, 1)}
                    className="w-8 h-8 rounded-lg bg-blue-900 text-white flex items-center justify-center hover:bg-blue-800"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="p-4 bg-slate-50 border-t border-slate-200 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-600 font-medium">Total Tagihan</span>
          <span className="text-xl font-bold text-blue-950">{formatRupiah(cartTotal)}</span>
        </div>
        <button
          disabled={cart.length === 0}
          onClick={onCheckout}
          className="w-full py-3 rounded-xl bg-blue-900 hover:bg-blue-800 disabled:bg-slate-300 text-white font-bold text-sm transition-colors min-h-[46px]"
        >
          Bayar Sekarang
        </button>
      </div>
    </div>
  );
}

// --- MODAL SCAN BARCODE (KAMERA + MANUAL) ---
function BarcodeScannerModal({ products, onDetected, onClose }) {
  const videoRef = useRef(null);
  const [camError, setCamError] = useState('');
  const [manualSku, setManualSku] = useState('');

  useEffect(() => {
    let stream = null;
    const startCam = async () => {
      try {
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'environment' },
          });
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        } else {
          setCamError('Kamera tidak tersedia di perangkat/peramban ini.');
        }
      } catch (e) {
        setCamError('Izin kamera belum diberikan atau tidak tersedia. Gunakan input SKU di bawah.');
      }
    };
    startCam();
    return () => {
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const handleManualSubmit = (e) => {
    e.preventDefault();
    const q = manualSku.trim().toLowerCase();
    const found = products.find(
      (p) => (p.sku && p.sku.toLowerCase() === q) || p.name.toLowerCase().includes(q)
    );
    if (found) {
      onDetected(found);
    } else {
      setCamError(`SKU "${manualSku}" tidak ditemukan.`);
    }
  };

  return (
    <ModalWrapper title="Scan Barcode / SKU Produk" onClose={onClose}>
      <div className="space-y-4">
        <div className="relative bg-slate-900 rounded-xl overflow-hidden h-48 flex items-center justify-center text-white">
          {!camError ? (
            <>
              <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
              <div className="absolute inset-6 border-2 border-blue-400/80 rounded-lg pointer-events-none" />
            </>
          ) : (
            <div className="p-4 text-center text-xs text-slate-300 space-y-2">
              <Camera className="w-8 h-8 mx-auto text-slate-400" />
              <p>{camError}</p>
            </div>
          )}
        </div>

        <form onSubmit={handleManualSubmit} className="space-y-2">
          <label className="block text-xs font-semibold text-slate-600">
            Atau ketik / tempel kode SKU (contoh: MIN-001, SMB-001):
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={manualSku}
              onChange={(e) => setManualSku(e.target.value)}
              placeholder="Masukkan kode SKU..."
              className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-blue-900 text-white text-sm font-semibold"
            >
              Cari
            </button>
          </div>
        </form>
      </div>
    </ModalWrapper>
  );
}

// --- MODAL PEMBAYARAN ---
function PaymentModal({ total, settings, selectedCustomer, onClose, onConfirm }) {
  const activeMethods = [
    settings.paymentMethods.tunai && { id: 'tunai', label: 'Tunai', icon: Banknote },
    settings.paymentMethods.qris && { id: 'qris', label: 'QRIS / E-Wallet', icon: QrCode },
    settings.paymentMethods.transfer && { id: 'transfer', label: 'Transfer Bank', icon: CreditCard },
    settings.paymentMethods.kasbon && { id: 'kasbon', label: 'Kasbon (Utang)', icon: BookOpen },
  ].filter(Boolean);

  const [method, setMethod] = useState(activeMethods[0]?.id || 'tunai');
  const [cashReceived, setCashReceived] = useState(String(total));
  const [kasbonNote, setKasbonNote] = useState('');

  const cashNum = Number(cashReceived) || 0;
  const change = cashNum - total;

  const quickAmounts = [total, 10000, 20000, 50000, 100000].filter(
    (v, idx, arr) => v >= total && arr.indexOf(v) === idx
  );

  return (
    <ModalWrapper title="Pilih Metode Pembayaran" onClose={onClose}>
      <div className="space-y-4">
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-3.5 flex items-center justify-between">
          <span className="text-sm font-medium text-blue-900">Total Bayar</span>
          <span className="text-xl font-bold text-blue-950">{formatRupiah(total)}</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {activeMethods.map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMethod(m.id)}
                className={`p-3 rounded-xl border text-sm font-semibold flex items-center gap-2 transition-colors ${
                  method === m.id
                    ? 'bg-blue-900 text-white border-blue-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{m.label}</span>
              </button>
            );
          })}
        </div>

        {method === 'tunai' && (
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Uang Diterima (Rp)</label>
              <input
                type="number"
                value={cashReceived}
                onChange={(e) => setCashReceived(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-base font-bold focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {quickAmounts.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setCashReceived(String(amt))}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-100 text-slate-800 text-xs font-semibold"
                >
                  {amt === total ? 'Uang Pas' : formatRupiah(amt)}
                </button>
              ))}
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <span className="text-sm text-slate-600">Kembalian</span>
              <span className={`text-base font-bold ${change < 0 ? 'text-red-600' : 'text-emerald-700'}`}>
                {change < 0 ? `Kurang ${formatRupiah(Math.abs(change))}` : formatRupiah(change)}
              </span>
            </div>
          </div>
        )}

        {method === 'transfer' && (
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm space-y-1">
            <div className="font-semibold text-slate-800">Transfer ke Rekening Toko:</div>
            <div className="text-blue-900 font-bold">{settings.bankInfo}</div>
            <div className="text-xs text-slate-500">Pastikan dana sudah masuk sebelum konfirmasi.</div>
          </div>
        )}

        {method === 'qris' && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-2">
            <div className="w-28 h-28 mx-auto bg-white border-2 border-slate-300 rounded-xl flex items-center justify-center">
              <QrCode className="w-20 h-20 text-blue-950" />
            </div>
            <div className="text-xs text-slate-600">
              Minta pelanggan memindai QRIS toko Anda (mode manual), lalu tekan Konfirmasi.
            </div>
          </div>
        )}

        {method === 'kasbon' && (
          <div className="space-y-2">
            {!selectedCustomer ? (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                Pelanggan belum dipilih. Tutup jendela ini dan pilih pelanggan di keranjang terlebih dahulu.
              </div>
            ) : (
              <>
                <div className="p-3 rounded-xl bg-blue-50 text-xs text-blue-900">
                  Dicatat sebagai kasbon atas nama: <strong>{selectedCustomer.name}</strong>
                </div>
                <input
                  type="text"
                  value={kasbonNote}
                  onChange={(e) => setKasbonNote(e.target.value)}
                  placeholder="Catatan jatuh tempo / keterangan (opsional)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </>
            )}
          </div>
        )}

        <button
          type="button"
          disabled={(method === 'tunai' && change < 0) || (method === 'kasbon' && !selectedCustomer)}
          onClick={() => onConfirm({ paymentMethod: method, cashReceived: cashNum, kasbonNote })}
          className="w-full py-3 rounded-xl bg-blue-900 hover:bg-blue-800 disabled:bg-slate-300 text-white font-bold text-sm min-h-[46px]"
        >
          Konfirmasi & Cetak Struk
        </button>
      </div>
    </ModalWrapper>
  );
}

// --- MODAL STRUK DIGITAL ---
function ReceiptModal({ tx, settings, onClose, showToast }) {
  const [copied, setCopied] = useState(false);

  const buildReceiptText = () => {
    const lines = [
      `*${settings.storeName}*`,
      settings.storeAddress,
      `Telp: ${settings.storePhone}`,
      '--------------------------------',
      `No: ${tx.id}`,
      `Tgl: ${formatTanggal(tx.date)}`,
      ...(settings.showCashierOnReceipt ? [`Kasir: ${tx.cashier}`] : []),
      `Pelanggan: ${tx.customerName}`,
      '--------------------------------',
      ...tx.items.map(
        (i) => `${i.name}\n  ${i.qty} x ${formatRupiah(i.price)} = ${formatRupiah(i.qty * i.price)}`
      ),
      '--------------------------------',
      `*TOTAL: ${formatRupiah(tx.total)}*`,
      `Bayar (${tx.paymentMethod.toUpperCase()}): ${formatRupiah(tx.cashReceived)}`,
      ...(tx.paymentMethod === 'tunai' ? [`Kembali: ${formatRupiah(tx.change)}`] : []),
      '--------------------------------',
      settings.receiptFooter,
    ];
    return lines.join('\n');
  };

  const handleCopy = () => {
    const text = buildReceiptText();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } catch (e) {}
      document.body.removeChild(ta);
    }
    setCopied(true);
    showToast('Struk disalin ke papan klip!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleWhatsApp = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(buildReceiptText())}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <ModalWrapper title="Struk Digital" onClose={onClose}>
      <div className="space-y-4">
        <div className="bg-slate-50 border border-dashed border-slate-300 rounded-xl p-4 font-mono text-xs space-y-2 text-slate-800">
          <div className="text-center space-y-0.5">
            <div className="font-bold text-sm">{settings.storeName}</div>
            <div>{settings.storeAddress}</div>
            <div>{settings.storePhone}</div>
            {settings.receiptHeader && <div className="italic pt-1">{settings.receiptHeader}</div>}
          </div>
          <div className="border-t border-dashed border-slate-300 pt-2 space-y-0.5">
            <div>No: {tx.id}</div>
            <div>Tgl: {formatTanggal(tx.date)}</div>
            {settings.showCashierOnReceipt && <div>Kasir: {tx.cashier}</div>}
            <div>Pelanggan: {tx.customerName}</div>
          </div>
          <div className="border-t border-dashed border-slate-300 pt-2 space-y-1.5">
            {tx.items.map((i, idx) => (
              <div key={idx}>
                <div className="font-semibold">{i.name}</div>
                <div className="flex justify-between">
                  <span>
                    {i.qty} x {formatRupiah(i.price)}
                  </span>
                  <span>{formatRupiah(i.qty * i.price)}</span>
                </div>
                {i.note && <div className="text-[10px] text-slate-500">Cat: {i.note}</div>}
              </div>
            ))}
          </div>
          <div className="border-t border-dashed border-slate-300 pt-2 space-y-0.5">
            <div className="flex justify-between font-bold text-sm">
              <span>TOTAL</span>
              <span>{formatRupiah(tx.total)}</span>
            </div>
            <div className="flex justify-between">
              <span>Bayar ({tx.paymentMethod.toUpperCase()})</span>
              <span>{formatRupiah(tx.cashReceived)}</span>
            </div>
            {tx.paymentMethod === 'tunai' && (
              <div className="flex justify-between">
                <span>Kembalian</span>
                <span>{formatRupiah(tx.change)}</span>
              </div>
            )}
          </div>
          <div className="border-t border-dashed border-slate-300 pt-2 text-center text-[11px]">
            {settings.receiptFooter}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={handleWhatsApp}
            className="py-2.5 px-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <MessageCircle className="w-4 h-4" /> WhatsApp
          </button>
          <button
            onClick={handlePrint}
            className="py-2.5 px-2 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <Printer className="w-4 h-4" /> Cetak
          </button>
          <button
            onClick={handleCopy}
            className="py-2.5 px-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Disalin' : 'Salin'}
          </button>
        </div>
      </div>
    </ModalWrapper>
  );
}

// ============================================================================
// 3. HALAMAN MANAJEMEN (PRODUK, KATEGORI, STOK, PELANGGAN, KASBON)
// ============================================================================
function ManajemenPage({
  products, setProducts, categories, setCategories,
  customers, setCustomers, transactions, kasbons, setKasbons,
  stockHistory, setStockHistory, showToast, dbError,
}) {
  const [activeTab, setActiveTab] = useState('produk');

  const tabs = [
    { id: 'produk', label: 'Barang & Jasa', icon: Package },
    { id: 'kategori', label: 'Kategori', icon: Layers },
    { id: 'stok', label: 'Manajemen Stok', icon: History },
    { id: 'pelanggan', label: 'Pelanggan', icon: Users },
    { id: 'kasbon', label: 'Kasbon', icon: BookOpen },
  ];

  return (
    <div className="space-y-4">
      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 whitespace-nowrap border transition-colors ${
                activeTab === t.id
                  ? 'bg-blue-900 text-white border-blue-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-blue-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'produk' && (
        <ProdukManager
          products={products}
          setProducts={setProducts}
          categories={categories}
          showToast={showToast}
          dbError={dbError}
        />
      )}
      {activeTab === 'kategori' && (
        <KategoriManager
          categories={categories}
          setCategories={setCategories}
          products={products}
          showToast={showToast}
          dbError={dbError}
        />
      )}
      {activeTab === 'stok' && (
        <StokManager
          products={products}
          setProducts={setProducts}
          stockHistory={stockHistory}
          setStockHistory={setStockHistory}
          showToast={showToast}
          dbError={dbError}
        />
      )}
      {activeTab === 'pelanggan' && (
        <PelangganManager
          customers={customers}
          setCustomers={setCustomers}
          transactions={transactions}
          showToast={showToast}
          dbError={dbError}
        />
      )}
      {activeTab === 'kasbon' && (
        <KasbonPage
          kasbons={kasbons}
          setKasbons={setKasbons}
          customers={customers}
          showToast={showToast}
          dbError={dbError}
        />
      )}
    </div>
  );
}

// --- SUB-HALAMAN: BARANG & JASA ---
function ProdukManager({ products, setProducts, categories, showToast, dbError }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState('');

  const [form, setForm] = useState({
    name: '', sku: '', price: '', cost: '', stock: '', unit: 'pcs', categoryId: '', type: 'barang', photo: '',
  });

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '', sku: '', price: '', cost: '', stock: '10', unit: 'pcs',
      categoryId: categories[0]?.id || '', type: 'barang', photo: '',
    });
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      name: p.name, sku: p.sku, price: String(p.price), cost: String(p.cost),
      stock: String(p.stock), unit: p.unit, categoryId: p.categoryId, type: p.type, photo: p.photo || '',
    });
    setModalOpen(true);
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setForm((f) => ({ ...f, photo: String(reader.result || '') }));
    reader.readAsDataURL(file);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      id: editing ? editing.id : `prd-${Date.now()}`,
      name: form.name.trim(),
      sku: form.sku.trim() || `SKU-${Math.floor(100 + Math.random() * 900)}`,
      price: Number(form.price) || 0,
      cost: Number(form.cost) || 0,
      stock: form.type === 'jasa' ? 999 : Number(form.stock) || 0,
      unit: form.unit.trim() || 'pcs',
      categoryId: form.categoryId || categories[0]?.id || '',
      type: form.type,
      photo: form.photo,
    };

    if (editing) {
      setProducts((prev) => prev.map((p) => (p.id === editing.id ? payload : p)));
    } else {
      setProducts((prev) => [payload, ...prev]);
    }
    setModalOpen(false);

    const { error } = await supabase.from('products').upsert(toDbProduct(payload));
    if (!dbError(error, 'produk')) {
      showToast(editing ? 'Produk diperbarui & tersinkron!' : 'Produk ditambahkan & tersinkron!');
    }
  };

  const handleDelete = async (id, name) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (!dbError(error, 'hapus produk')) {
      showToast(`Produk "${name}" dihapus.`);
    }
  };

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.sku && p.sku.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari produk atau SKU..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>
        <button
          onClick={openAdd}
          className="px-4 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-sm font-semibold flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" /> Tambah Barang / Jasa
        </button>
      </div>

      <div className="divide-y divide-slate-100">
        {filtered.map((p) => {
          const catName = categories.find((c) => c.id === p.categoryId)?.name || 'Tanpa Kategori';
          return (
            <div key={p.id} className="p-3.5 sm:p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center shrink-0 overflow-hidden">
                  {p.photo ? (
                    <img src={p.photo} alt={p.name} className="w-full h-full object-cover" />
                  ) : (
                    <Package className="w-6 h-6 text-blue-800" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-slate-800 truncate">{p.name}</div>
                  <div className="text-xs text-slate-500">
                    {p.sku} • {catName} • {p.type === 'jasa' ? 'Jasa' : `Stok: ${p.stock} ${p.unit}`}
                  </div>
                  <div className="text-xs font-bold text-blue-900 mt-0.5">
                    Jual: {formatRupiah(p.price)}{' '}
                    <span className="text-slate-400 font-normal">| Modal: {formatRupiah(p.cost)}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => openEdit(p)}
                  className="p-2 rounded-lg bg-slate-100 hover:bg-blue-100 text-slate-700"
                  title="Ubah"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(p.id, p.name)}
                  className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600"
                  title="Hapus"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {modalOpen && (
        <ModalWrapper title={editing ? 'Ubah Produk' : 'Tambah Barang / Jasa'} onClose={() => setModalOpen(false)}>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, type: 'barang' }))}
                className={`py-2 rounded-xl border text-xs font-semibold ${
                  form.type === 'barang' ? 'bg-blue-900 text-white border-blue-900' : 'bg-white text-slate-700'
                }`}
              >
                Barang Fisik
              </button>
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, type: 'jasa' }))}
                className={`py-2 rounded-xl border text-xs font-semibold ${
                  form.type === 'jasa' ? 'bg-blue-900 text-white border-blue-900' : 'bg-white text-slate-700'
                }`}
              >
                Jasa / Layanan
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Nama Produk / Jasa *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">SKU / Barcode</label>
                <input
                  value={form.sku}
                  onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
                  placeholder="Otomatis jika kosong"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Kategori</label>
                <select
                  value={form.categoryId}
                  onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Harga Jual (Rp) *</label>
                <input
                  type="number"
                  required
                  value={form.price}
                  onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Harga Modal (Rp)</label>
                <input
                  type="number"
                  value={form.cost}
                  onChange={(e) => setForm((f) => ({ ...f, cost: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {form.type === 'barang' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Stok Awal</label>
                  <input
                    type="number"
                    value={form.stock}
                    onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Satuan</label>
                <input
                  value={form.unit}
                  onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
                  placeholder="pcs / kg / cup"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Foto Produk (Opsional)</label>
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="text-xs text-slate-500" />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-blue-900 text-white font-semibold text-sm"
            >
              Simpan Produk
            </button>
          </form>
        </ModalWrapper>
      )}
    </div>
  );
}

// --- SUB-HALAMAN: KATEGORI ---
function KategoriManager({ categories, setCategories, products, showToast, dbError }) {
  const [name, setName] = useState('');
  const [editingId, setEditingId] = useState(null);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    const cat = editingId
      ? { id: editingId, name: name.trim(), color: '#1e3a8a' }
      : { id: `kat-${Date.now()}`, name: name.trim(), color: '#1e3a8a' };

    if (editingId) {
      setCategories((prev) => prev.map((c) => (c.id === editingId ? cat : c)));
      setEditingId(null);
    } else {
      setCategories((prev) => [...prev, cat]);
    }
    setName('');

    const { error } = await supabase.from('categories').upsert(cat);
    if (!dbError(error, 'kategori')) {
      showToast('Kategori tersinkron!');
    }
  };

  const handleDelete = async (c) => {
    setCategories((prev) => prev.filter((item) => item.id !== c.id));
    const { error } = await supabase.from('categories').delete().eq('id', c.id);
    if (!dbError(error, 'hapus kategori')) {
      showToast(`Kategori "${c.name}" dihapus.`);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
      <form onSubmit={handleSave} className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nama kategori baru..."
          className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          required
        />
        <button type="submit" className="px-4 py-2.5 rounded-xl bg-blue-900 text-white text-sm font-semibold">
          {editingId ? 'Simpan' : 'Tambah'}
        </button>
      </form>

      <div className="divide-y divide-slate-100">
        {categories.map((c) => {
          const count = products.filter((p) => p.categoryId === c.id).length;
          return (
            <div key={c.id} className="py-3 flex items-center justify-between">
              <div>
                <div className="font-semibold text-sm text-slate-800">{c.name}</div>
                <div className="text-xs text-slate-500">{count} produk</div>
              </div>
              <div className="flex gap-1.5">
                <button
                  onClick={() => {
                    setEditingId(c.id);
                    setName(c.name);
                  }}
                  className="p-2 rounded-lg bg-slate-100 hover:bg-blue-100 text-slate-700"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(c)}
                  className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// --- SUB-HALAMAN: MANAJEMEN STOK ---
function StokManager({ products, setProducts, stockHistory, setStockHistory, showToast, dbError }) {
  const [adjustItem, setAdjustItem] = useState(null);
  const [adjustType, setAdjustType] = useState('masuk');
  const [qty, setQty] = useState('5');
  const [note, setNote] = useState('');

  const barangList = products.filter((p) => p.type === 'barang');
  const lowStock = barangList.filter((p) => p.stock <= 5);

  const handleAdjust = async (e) => {
    e.preventDefault();
    const num = Math.abs(Number(qty) || 0);
    if (num <= 0 || !adjustItem) return;
    const delta = adjustType === 'masuk' ? num : -num;
    const updatedProduct = { ...adjustItem, stock: Math.max(0, adjustItem.stock + delta) };
    const log = {
      id: `STK-${Date.now()}`,
      date: new Date().toISOString(),
      productId: adjustItem.id,
      productName: adjustItem.name,
      change: delta,
      type: adjustType,
      note: note.trim() || (adjustType === 'masuk' ? 'Penambahan stok manual' : 'Pengurangan stok manual'),
    };

    setProducts((prev) => prev.map((p) => (p.id === adjustItem.id ? updatedProduct : p)));
    setStockHistory((prev) => [log, ...prev]);
    setAdjustItem(null);
    setNote('');

    const { error } = await supabase.from('products').upsert(toDbProduct(updatedProduct));
    await supabase.from('stock_history').insert(toDbStock(log));
    if (!dbError(error, 'stok')) {
      showToast(`Stok ${adjustItem.name} disesuaikan & tersinkron!`);
    }
  };

  return (
    <div className="space-y-4">
      {lowStock.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-2">
          <div className="font-bold text-sm text-amber-900 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" /> Peringatan Stok Menipis ({lowStock.length} produk)
          </div>
          <div className="flex flex-wrap gap-2">
            {lowStock.map((p) => (
              <span key={p.id} className="text-xs bg-white border border-amber-300 text-amber-900 px-2.5 py-1 rounded-lg font-medium">
                {p.name}: sisa {p.stock} {p.unit}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 font-bold text-sm text-slate-800">
          Daftar Stok Barang
        </div>
        <div className="divide-y divide-slate-100">
          {barangList.map((p) => (
            <div key={p.id} className="p-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="font-semibold text-sm text-slate-800">{p.name}</div>
                <div className="text-xs text-slate-500">
                  Stok saat ini:{' '}
                  <strong className={p.stock <= 5 ? 'text-red-600' : 'text-blue-900'}>
                    {p.stock} {p.unit}
                  </strong>
                </div>
              </div>
              <button
                onClick={() => {
                  setAdjustItem(p);
                  setAdjustType('masuk');
                  setQty('10');
                }}
                className="px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-900 text-xs font-semibold"
              >
                + / - Stok
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 font-bold text-sm text-slate-800">
          Riwayat Pergerakan Stok
        </div>
        <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
          {stockHistory.map((h) => (
            <div key={h.id} className="p-3.5 flex items-center justify-between gap-2 text-xs">
              <div>
                <div className="font-semibold text-slate-800">{h.productName}</div>
                <div className="text-slate-500">{formatTanggal(h.date)} • {h.note}</div>
              </div>
              <span
                className={`font-bold px-2.5 py-1 rounded-full ${
                  h.change >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                }`}
              >
                {h.change >= 0 ? `+${h.change}` : h.change}
              </span>
            </div>
          ))}
        </div>
      </div>

      {adjustItem && (
        <ModalWrapper title={`Sesuaikan Stok: ${adjustItem.name}`} onClose={() => setAdjustItem(null)}>
          <form onSubmit={handleAdjust} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setAdjustType('masuk')}
                className={`py-2 rounded-xl border text-xs font-semibold ${
                  adjustType === 'masuk' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white'
                }`}
              >
                + Tambah Stok
              </button>
              <button
                type="button"
                onClick={() => setAdjustType('keluar')}
                className={`py-2 rounded-xl border text-xs font-semibold ${
                  adjustType === 'keluar' ? 'bg-red-600 text-white border-red-600' : 'bg-white'
                }`}
              >
                - Kurangi Stok
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Jumlah ({adjustItem.unit})</label>
              <input
                type="number"
                min="1"
                required
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Catatan</label>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Contoh: Belanja kulakan / barang rusak"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-900 text-white font-semibold text-sm">
              Simpan Perubahan Stok
            </button>
          </form>
        </ModalWrapper>
      )}
    </div>
  );
}

// --- SUB-HALAMAN: PELANGGAN ---
function PelangganManager({ customers, setCustomers, transactions, showToast, dbError }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [historyCust, setHistoryCust] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '', address: '', notes: '' });

  const handleAdd = async (e) => {
    e.preventDefault();
    const newCust = { id: `pel-${Date.now()}`, ...form };
    setCustomers((prev) => [newCust, ...prev]);
    setForm({ name: '', phone: '', address: '', notes: '' });
    setModalOpen(false);

    const { error } = await supabase.from('customers').insert(newCust);
    if (!dbError(error, 'pelanggan')) {
      showToast('Pelanggan baru ditambahkan & tersinkron!');
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div className="p-4 border-b border-slate-200 flex items-center justify-between">
        <h2 className="font-bold text-sm text-slate-800">Daftar Pelanggan ({customers.length})</h2>
        <button
          onClick={() => setModalOpen(true)}
          className="px-3.5 py-2 rounded-xl bg-blue-900 text-white text-xs font-semibold flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Tambah Pelanggan
        </button>
      </div>

      <div className="divide-y divide-slate-100">
        {customers.map((c) => {
          const custTx = transactions.filter((t) => t.customerId === c.id && t.status !== 'batal');
          const totalSpent = custTx.reduce((s, t) => s + t.total, 0);
          return (
            <div key={c.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="font-semibold text-sm text-slate-800">{c.name}</div>
                <div className="text-xs text-slate-500">{c.phone} • {c.address}</div>
                {c.notes && <div className="text-xs text-blue-700 mt-0.5">Catatan: {c.notes}</div>}
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="text-xs text-slate-500">{custTx.length} transaksi</div>
                  <div className="text-sm font-bold text-blue-900">{formatRupiah(totalSpent)}</div>
                </div>
                <button
                  onClick={() => setHistoryCust(c)}
                  className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-900 text-xs font-semibold"
                >
                  Riwayat
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {modalOpen && (
        <ModalWrapper title="Tambah Pelanggan" onClose={() => setModalOpen(false)}>
          <form onSubmit={handleAdd} className="space-y-3">
            <input
              required
              placeholder="Nama Pelanggan *"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              required
              placeholder="Nomor HP / WhatsApp *"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              placeholder="Alamat"
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              placeholder="Catatan (opsional)"
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-900 text-white text-sm font-semibold">
              Simpan Pelanggan
            </button>
          </form>
        </ModalWrapper>
      )}

      {historyCust && (
        <ModalWrapper title={`Riwayat Belanja: ${historyCust.name}`} onClose={() => setHistoryCust(null)}>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {transactions.filter((t) => t.customerId === historyCust.id).length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-4">Belum ada riwayat transaksi.</p>
            ) : (
              transactions
                .filter((t) => t.customerId === historyCust.id)
                .map((t) => (
                  <div key={t.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex justify-between">
                    <div>
                      <div className="font-bold text-blue-950">{t.id}</div>
                      <div className="text-slate-500">{formatTanggal(t.date)}</div>
                    </div>
                    <div className="font-bold text-slate-800">{formatRupiah(t.total)}</div>
                  </div>
                ))
            )}
          </div>
        </ModalWrapper>
      )}
    </div>
  );
}

// ============================================================================
// 4. HALAMAN KASBON (AKSES CEPAT & MANAJEMEN)
// ============================================================================
function KasbonPage({ kasbons, setKasbons, customers, showToast, dbError }) {
  const [payModal, setPayModal] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payNote, setPayNote] = useState('');
  const [addModal, setAddModal] = useState(false);
  const [newForm, setNewForm] = useState({ customerId: customers[0]?.id || '', amount: '', note: '' });

  const totalPiutang = kasbons.reduce((sum, k) => sum + Math.max(0, k.totalAmount - k.paidAmount), 0);
  const totalTerbayar = kasbons.reduce((sum, k) => sum + k.paidAmount, 0);
  const belumLunasCount = kasbons.filter((k) => k.totalAmount - k.paidAmount > 0).length;

  const handlePay = async (e) => {
    e.preventDefault();
    const amt = Number(payAmount) || 0;
    if (amt <= 0 || !payModal) return;
    const sisa = payModal.totalAmount - payModal.paidAmount;
    const actualPay = Math.min(amt, sisa);

    const updatedKasbon = {
      ...payModal,
      paidAmount: payModal.paidAmount + actualPay,
      payments: [
        ...payModal.payments,
        {
          id: `PAY-${Date.now()}`,
          date: new Date().toISOString(),
          amount: actualPay,
          note: payNote.trim() || 'Cicilan kasbon',
        },
      ],
    };

    setKasbons((prev) => prev.map((k) => (k.id === payModal.id ? updatedKasbon : k)));
    setPayModal(null);
    setPayAmount('');
    setPayNote('');

    const { error } = await supabase.from('kasbons').upsert(toDbKasbon(updatedKasbon));
    if (!dbError(error, 'pembayaran kasbon')) {
      showToast(`Pembayaran ${formatRupiah(actualPay)} tersinkron!`);
    }
  };

  const handleAddKasbon = async (e) => {
    e.preventDefault();
    const cust = customers.find((c) => c.id === newForm.customerId);
    if (!cust) return;
    const newK = {
      id: `KSB-${String(Date.now()).slice(-5)}`,
      customerId: cust.id,
      customerName: cust.name,
      transactionId: 'Manual',
      date: new Date().toISOString(),
      totalAmount: Number(newForm.amount) || 0,
      paidAmount: 0,
      note: newForm.note.trim() || 'Catatan kasbon manual',
      payments: [],
    };
    setKasbons((prev) => [newK, ...prev]);
    setAddModal(false);
    setNewForm({ customerId: customers[0]?.id || '', amount: '', note: '' });

    const { error } = await supabase.from('kasbons').insert(toDbKasbon(newK));
    if (!dbError(error, 'kasbon')) {
      showToast('Kasbon baru berhasil dicatat & tersinkron!');
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-blue-950 text-white rounded-2xl p-4">
          <div className="text-xs text-blue-200">Total Sisa Piutang</div>
          <div className="text-2xl font-bold mt-1">{formatRupiah(totalPiutang)}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">Pelanggan Belum Lunas</div>
          <div className="text-2xl font-bold text-amber-600 mt-1">{belumLunasCount} Catatan</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">Total Sudah Dibayar</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">{formatRupiah(totalTerbayar)}</div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-bold text-sm text-slate-800">Daftar Kasbon Pelanggan</h2>
          <button
            onClick={() => setAddModal(true)}
            className="px-3.5 py-2 rounded-xl bg-blue-900 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Catat Kasbon
          </button>
        </div>
        <div className="divide-y divide-slate-100">
          {kasbons.map((k) => {
            const sisa = Math.max(0, k.totalAmount - k.paidAmount);
            const lunas = sisa === 0;
            return (
              <div key={k.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-800">{k.customerName}</span>
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${
                        lunas ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {lunas ? 'Lunas' : 'Belum Lunas'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {formatTanggal(k.date)} • {k.note}
                  </div>
                  <div className="text-xs text-slate-600 mt-1">
                    Total: {formatRupiah(k.totalAmount)} • Dibayar: {formatRupiah(k.paidAmount)}
                  </div>
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-3">
                  <div className="text-right">
                    <div className="text-[11px] text-slate-500">Sisa Utang</div>
                    <div className={`font-bold text-base ${lunas ? 'text-emerald-700' : 'text-red-600'}`}>
                      {formatRupiah(sisa)}
                    </div>
                  </div>
                  {!lunas && (
                    <button
                      onClick={() => {
                        setPayModal(k);
                        setPayAmount(String(sisa));
                      }}
                      className="px-3.5 py-2 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold"
                    >
                      Bayar Cicilan
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {payModal && (
        <ModalWrapper title={`Bayar Kasbon: ${payModal.customerName}`} onClose={() => setPayModal(null)}>
          <form onSubmit={handlePay} className="space-y-3">
            <div className="p-3 rounded-xl bg-blue-50 text-xs text-blue-900">
              Sisa utang saat ini: <strong>{formatRupiah(payModal.totalAmount - payModal.paidAmount)}</strong>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Jumlah Bayar (Rp)</label>
              <input
                type="number"
                min="1"
                required
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold"
              />
            </div>
            <input
              placeholder="Catatan pembayaran (misal: Transfer / Tunai)"
              value={payNote}
              onChange={(e) => setPayNote(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-900 text-white text-sm font-semibold">
              Simpan Pembayaran
            </button>
          </form>
        </ModalWrapper>
      )}

      {addModal && (
        <ModalWrapper title="Catat Kasbon Manual" onClose={() => setAddModal(false)}>
          <form onSubmit={handleAddKasbon} className="space-y-3">
            <select
              value={newForm.customerId}
              onChange={(e) => setNewForm((f) => ({ ...f, customerId: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <input
              type="number"
              required
              placeholder="Nominal Utang (Rp)"
              value={newForm.amount}
              onChange={(e) => setNewForm((f) => ({ ...f, amount: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              placeholder="Keterangan"
              value={newForm.note}
              onChange={(e) => setNewForm((f) => ({ ...f, note: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-900 text-white text-sm font-semibold">
              Simpan Kasbon
            </button>
          </form>
        </ModalWrapper>
      )}
    </div>
  );
}

// ============================================================================
// 5. HALAMAN LAPORAN
// ============================================================================
function LaporanPage({ transactions, products, settings, showToast }) {
  const [period, setPeriod] = useState('semua');

  const validTx = useMemo(() => {
    const now = new Date();
    return transactions.filter((t) => {
      if (t.status === 'batal') return false;
      const d = new Date(t.date);
      if (period === 'hari') {
        return d.toDateString() === now.toDateString();
      }
      if (period === 'minggu') {
        const diff = (now - d) / (1000 * 60 * 60 * 24);
        return diff <= 7;
      }
      if (period === 'bulan') {
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      }
      return true;
    });
  }, [transactions, period]);

  const totalPenjualan = validTx.reduce((s, t) => s + t.total, 0);
  const totalModal = validTx.reduce((s, t) => s + (t.totalCost || 0), 0);
  const labaKotor = totalPenjualan - totalModal;
  const nilaiStok = products
    .filter((p) => p.type === 'barang')
    .reduce((s, p) => s + p.stock * p.cost, 0);

  const chartData = useMemo(() => {
    const map = {};
    validTx.forEach((t) => {
      const label = formatTanggal(t.date, false);
      map[label] = (map[label] || 0) + t.total;
    });
    return Object.entries(map).map(([tanggal, omzet]) => ({ tanggal, omzet }));
  }, [validTx]);

  const topProducts = useMemo(() => {
    const counts = {};
    validTx.forEach((t) => {
      t.items.forEach((i) => {
        if (!counts[i.name]) counts[i.name] = { name: i.name, qty: 0, revenue: 0 };
        counts[i.name].qty += i.qty;
        counts[i.name].revenue += i.qty * i.price;
      });
    });
    return Object.values(counts).sort((a, b) => b.qty - a.qty).slice(0, 5);
  }, [validTx]);

  const handleExportCSV = () => {
    const headers = ['No Transaksi', 'Tanggal', 'Pelanggan', 'Metode', 'Total', 'Laba Kotor'];
    const rows = validTx.map((t) => [
      t.id,
      formatTanggal(t.date),
      t.customerName,
      t.paymentMethod.toUpperCase(),
      t.total,
      t.total - (t.totalCost || 0),
    ]);
    const csv = [headers, ...rows].map((r) => r.map((v) => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Laporan_${settings.storeName.replace(/\s+/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Laporan Excel (CSV) berhasil diunduh!');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex gap-1.5 bg-white p-1 rounded-xl border border-slate-200 overflow-x-auto">
          {[
            { id: 'hari', label: 'Hari Ini' },
            { id: 'minggu', label: '7 Hari' },
            { id: 'bulan', label: 'Bulan Ini' },
            { id: 'semua', label: 'Semua' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setPeriod(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                period === f.id ? 'bg-blue-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleExportCSV}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" /> Ekspor Excel (CSV)
          </button>
          <button
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <FileText className="w-4 h-4" /> Cetak / PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-blue-950 text-white rounded-2xl p-4">
          <div className="text-xs text-blue-200">Total Penjualan</div>
          <div className="text-lg sm:text-xl font-bold mt-1">{formatRupiah(totalPenjualan)}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">Laba Kotor</div>
          <div className="text-lg sm:text-xl font-bold text-emerald-700 mt-1">{formatRupiah(labaKotor)}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">Jumlah Transaksi</div>
          <div className="text-lg sm:text-xl font-bold text-slate-800 mt-1">{validTx.length}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">Nilai Modal Stok</div>
          <div className="text-lg sm:text-xl font-bold text-blue-900 mt-1">{formatRupiah(nilaiStok)}</div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <h3 className="font-bold text-sm text-slate-800 mb-3">Grafik Omzet Penjualan</h3>
        <div className="relative h-64">
          {chartData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-slate-400">
              Belum ada data penjualan pada periode ini.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="tanggal" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val) => formatRupiah(val)} />
                <Bar dataKey="omzet" fill="#1e3a8a" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <h3 className="font-bold text-sm text-slate-800 mb-3">Produk Terlaris</h3>
        {topProducts.length === 0 ? (
          <p className="text-xs text-slate-500">Belum ada data produk terjual.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {topProducts.map((p, idx) => (
              <div key={p.name} className="py-2.5 flex items-center justify-between text-sm">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-900 text-xs font-bold flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <span className="font-medium text-slate-800">{p.name}</span>
                </div>
                <div className="text-right">
                  <div className="font-bold text-blue-900">{p.qty} terjual</div>
                  <div className="text-xs text-slate-500">{formatRupiah(p.revenue)}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 6. HALAMAN PENGATURAN
// ============================================================================
function PengaturanPage({ settings, setSettings, onResetDemo, showToast, dbError }) {
  const [form, setForm] = useState(settings);
  const [btStatus, setBtStatus] = useState(settings.printerName || 'Belum terhubung');

  useEffect(() => {
    setForm(settings);
    setBtStatus(settings.printerName || 'Belum terhubung');
  }, [settings]);

  const handleSave = async (e) => {
    e.preventDefault();
    const updated = { ...form, printerName: btStatus };
    setSettings(updated);
    const { error } = await supabase.from('settings').upsert({ id: 1, data: updated });
    if (!dbError(error, 'pengaturan')) {
      showToast('Pengaturan toko disimpan & tersinkron!');
    }
  };

  const handleConnectPrinter = async () => {
    try {
      if (navigator.bluetooth && navigator.bluetooth.requestDevice) {
        const device = await navigator.bluetooth.requestDevice({ acceptAllDevices: true });
        setBtStatus(device.name || 'Printer Bluetooth Terhubung');
        showToast(`Terhubung ke ${device.name || 'Printer Bluetooth'}`);
      } else {
        setBtStatus('Simulasi Printer 58mm (Siap)');
        showToast('Peramban tidak mendukung Web Bluetooth. Mode cetak standar aktif.');
      }
    } catch (e) {
      setBtStatus('Simulasi Printer 58mm (Siap)');
      showToast('Koneksi Bluetooth dibatalkan. Anda tetap bisa mencetak lewat tombol Cetak.');
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-4 max-w-3xl">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <h2 className="font-bold text-base text-blue-950">Profil Toko</h2>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Nama Toko</label>
          <input
            value={form.storeName}
            onChange={(e) => setForm((f) => ({ ...f, storeName: e.target.value }))}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Alamat Toko</label>
          <input
            value={form.storeAddress}
            onChange={(e) => setForm((f) => ({ ...f, storeAddress: e.target.value }))}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Nomor Telepon / WhatsApp</label>
          <input
            value={form.storePhone}
            onChange={(e) => setForm((f) => ({ ...f, storePhone: e.target.value }))}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <h2 className="font-bold text-base text-blue-950">Format Struk & Pembayaran</h2>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Pesan Atas Struk</label>
          <input
            value={form.receiptHeader}
            onChange={(e) => setForm((f) => ({ ...f, receiptHeader: e.target.value }))}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Pesan Bawah Struk</label>
          <input
            value={form.receiptFooter}
            onChange={(e) => setForm((f) => ({ ...f, receiptFooter: e.target.value }))}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Info Rekening Transfer</label>
          <input
            value={form.bankInfo}
            onChange={(e) => setForm((f) => ({ ...f, bankInfo: e.target.value }))}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-4 pt-1">
          {['tunai', 'qris', 'transfer', 'kasbon'].map((m) => (
            <label key={m} className="flex items-center gap-2 text-sm font-medium capitalize">
              <input
                type="checkbox"
                checked={form.paymentMethods[m]}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    paymentMethods: { ...f.paymentMethods, [m]: e.target.checked },
                  }))
                }
              />
              {m}
            </label>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <h2 className="font-bold text-base text-blue-950">Manajemen Printer</h2>
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-sm font-semibold text-slate-800">Status Printer Bluetooth</div>
            <div className="text-xs text-slate-500">{btStatus}</div>
          </div>
          <button
            type="button"
            onClick={handleConnectPrinter}
            className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-900 text-xs font-semibold flex items-center gap-1.5"
          >
            <Bluetooth className="w-4 h-4" /> Hubungkan Printer
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <button
          type="submit"
          className="flex-1 py-3 rounded-xl bg-blue-900 hover:bg-blue-800 text-white font-bold text-sm"
        >
          Simpan Pengaturan
        </button>
        <button
          type="button"
          onClick={onResetDemo}
          className="px-4 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-sm flex items-center justify-center gap-2"
        >
          <RefreshCw className="w-4 h-4" /> Reset Data Contoh
        </button>
      </div>
    </form>
  );
}

// ============================================================================
// 7. HALAMAN TAHAP 2 & TAHAP 3 (SIAP DIKEMBANGKAN)
// ============================================================================
function ComingSoonPage({ title, onBackToKasir }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center max-w-lg mx-auto my-6 space-y-4">
      <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-900 flex items-center justify-center mx-auto">
        <Layers className="w-7 h-7" />
      </div>
      <h2 className="text-xl font-bold text-blue-950">{title}</h2>
      <p className="text-sm text-slate-600 leading-relaxed">
        Menu <strong>{title}</strong> sudah disiapkan di navigasi dan akan diaktifkan penuh pada tahap pengembangan berikutnya. Semua fitur di NiagaKasir tersedia gratis tanpa batas.
      </p>
      <button
        onClick={onBackToKasir}
        className="px-5 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-sm font-semibold"
      >
        Kembali ke Layar Kasir
      </button>
    </div>
  );
}

// --- MODAL HELPER ---
function ModalWrapper({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between bg-blue-950 text-white">
          <h3 className="font-bold text-sm">{title}</h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-blue-900">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}