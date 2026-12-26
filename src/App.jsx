import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Menu, X, ShoppingCart, Package, Users, BookOpen, BarChart3, Settings,
  Smartphone, Wallet, Share2, Store, HelpCircle, LogOut, Plus, Minus,
  Trash2, Search, Camera, CheckCircle2, AlertTriangle, Printer, MessageCircle,
  Edit3, RefreshCw, Download, FileText, CreditCard, Banknote, QrCode, Clock,
  Shield, Layers, History, Copy, Check, RotateCcw, Eye, Bluetooth, Wifi, WifiOff,
  Truck, ClipboardCheck, Tag, Megaphone, TrendingUp, TrendingDown, Percent
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid
} from 'recharts';
import { supabase } from './supabaseClient';

// --- KONSTANTA & FORMATTER INDONESIA ---
const STORAGE_KEY = 'niagakasir_pos_v3_cache';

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

const todayDateOnly = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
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
  { id: 'pel-1', name: 'Budi Santoso', phone: '081234567890', address: 'Jl. Merdeka No. 12', notes: 'Pelanggan tetap pagi', points: 15 },
  { id: 'pel-2', name: 'Siti Aminah', phone: '085678901234', address: 'Perum Griya Asri Blok B4', notes: 'Sering belanja sembako', points: 32 },
  { id: 'pel-3', name: 'Warung Mbak Yanti', phone: '089876543210', address: 'Pasar Baru Kios 7', notes: 'Ambil grosir & kasbon mingguan', points: 48 },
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
    subtotal: 33000,
    discount: 0,
    tax: 0,
    serviceFee: 0,
    promoCode: '',
    total: 33000,
    totalCost: 18000,
    status: 'selesai',
    items: [
      { productId: 'prd-1', name: 'Kopi Susu Gula Aren', price: 15000, cost: 8000, qty: 1, note: 'Es sedang', type: 'barang', itemDiscount: 0 },
      { productId: 'prd-3', name: 'Roti Bakar Cokelat Keju', price: 18000, cost: 10000, qty: 1, note: '', type: 'barang', itemDiscount: 0 },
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
    subtotal: 105500,
    discount: 0,
    tax: 0,
    serviceFee: 0,
    promoCode: '',
    total: 105500,
    totalCost: 93500,
    status: 'selesai',
    items: [
      { productId: 'prd-5', name: 'Beras Premium 5kg', price: 72000, cost: 65000, qty: 1, note: '', type: 'barang', itemDiscount: 0 },
      { productId: 'prd-6', name: 'Minyak Goreng 1L', price: 17500, cost: 15000, qty: 1, note: '', type: 'barang', itemDiscount: 0 },
      { productId: 'prd-7', name: 'Gula Pasir 1kg', price: 16000, cost: 13500, qty: 1, note: '', type: 'barang', itemDiscount: 0 },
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
    subtotal: 56000,
    discount: 0,
    tax: 0,
    serviceFee: 0,
    promoCode: '',
    total: 56000,
    totalCost: 49000,
    status: 'selesai',
    items: [
      { productId: 'prd-8', name: 'Telur Ayam 1kg', price: 28000, cost: 24500, qty: 2, note: 'Pakai peti', type: 'barang', itemDiscount: 0 },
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
  defaultTaxPercent: 0,
  defaultServiceFee: 0,
  pointsPerAmount: 10000,
  printerSize: '58mm',
  printerName: 'Belum terhubung',
};

// --- DATA CONTOH TAHAP 2 ---
const INITIAL_SUPPLIERS = [
  { id: 'sup-1', name: 'UD Sembako Jaya', phone: '081223344556', address: 'Pasar Induk Blok A1', notes: 'Pengiriman setiap Senin & Kamis' },
  { id: 'sup-2', name: 'Roastery Kopi Nusantara', phone: '081334455667', address: 'Jl. Sukajadi No. 88', notes: 'Kopi bubuk, susu, dan gula aren' },
];

const INITIAL_PURCHASES = [
  {
    id: 'PO-2026-001',
    date: todayISO(-3, 9),
    supplierId: 'sup-1',
    supplierName: 'UD Sembako Jaya',
    paymentType: 'tempo',
    total: 650000,
    note: 'Kulakan beras 10 karung',
    items: [{ productId: 'prd-5', name: 'Beras Premium 5kg', qty: 10, cost: 65000 }],
  },
];

const INITIAL_DEBTS = [
  {
    id: 'HTG-001',
    supplierId: 'sup-1',
    supplierName: 'UD Sembako Jaya',
    purchaseId: 'PO-2026-001',
    date: todayISO(-3, 9),
    dueDate: todayDateOnly(7),
    totalAmount: 650000,
    paidAmount: 250000,
    note: 'DP Rp250.000, sisa tempo 7 hari',
    payments: [{ id: 'DPAY-1', date: todayISO(-3, 10), amount: 250000, note: 'DP transfer BCA' }],
  },
];

const INITIAL_OPNAMES = [];

const INITIAL_PROMOS = [
  { id: 'prm-1', code: 'HEMAT10', type: 'percent', value: 10, minPurchase: 30000, active: true, description: 'Diskon 10% min. belanja Rp30.000' },
  { id: 'prm-2', code: 'POTONG5K', type: 'nominal', value: 5000, minPurchase: 25000, active: true, description: 'Potongan Rp5.000 min. belanja Rp25.000' },
];

const INITIAL_FINANCE = [
  { id: 'FIN-1', date: todayISO(-2, 17), type: 'pengeluaran', category: 'Operasional', amount: 45000, note: 'Beli es batu & plastik kresek' },
  { id: 'FIN-2', date: todayISO(-1, 10), type: 'pengeluaran', category: 'Listrik & Air', amount: 100000, note: 'Token listrik toko' },
];

const INITIAL_STAFF = [
  {
    id: 'stf-1',
    name: 'Pemilik Toko',
    email: 'pemilik@niagakasir.id',
    role: 'pemilik',
    active: true,
    permissions: { laporan: true, stok: true, refund: true, keuangan: true, pengaturan: true, staff: true },
  },
  {
    id: 'stf-2',
    name: 'Kasir Ani',
    email: 'kasir@niagakasir.id',
    role: 'kasir',
    active: true,
    permissions: { laporan: false, stok: true, refund: false, keuangan: false, pengaturan: false, staff: false },
  },
];

const INITIAL_SHIFTS = [];

// --- MAPPER DATABASE SUPABASE ---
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
  subtotal: Number(r.subtotal ?? r.total) || 0,
  discount: Number(r.discount) || 0,
  tax: Number(r.tax) || 0,
  serviceFee: Number(r.service_fee) || 0,
  promoCode: r.promo_code || '',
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

// Helper JSONB table (Stage 2 tables use `{ id, data, created_at }` schema or direct columns)
const toDoc = (row) => ({ id: row.id, data: row });
const fromDoc = (row) => (row?.data ? { ...row.data, id: row.id } : row);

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
    } catch (e) {}
    return null;
  };

  const saved = useMemo(() => loadSaved(), []);

  const [user, setUser] = useState(saved?.user || null);
  const [activePage, setActivePage] = useState('kasir');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [syncStatus, setSyncStatus] = useState('loading');

  // Tahap 1 states
  const [categories, setCategories] = useState(saved?.categories || INITIAL_CATEGORIES);
  const [products, setProducts] = useState(saved?.products || INITIAL_PRODUCTS);
  const [customers, setCustomers] = useState(saved?.customers || INITIAL_CUSTOMERS);
  const [transactions, setTransactions] = useState(saved?.transactions || INITIAL_TRANSACTIONS);
  const [kasbons, setKasbons] = useState(saved?.kasbons || INITIAL_KASBON);
  const [stockHistory, setStockHistory] = useState(saved?.stockHistory || INITIAL_STOCK_HISTORY);
  const [settings, setSettings] = useState(saved?.settings || INITIAL_SETTINGS);

  // Tahap 2 states
  const [suppliers, setSuppliers] = useState(saved?.suppliers || INITIAL_SUPPLIERS);
  const [purchases, setPurchases] = useState(saved?.purchases || INITIAL_PURCHASES);
  const [debts, setDebts] = useState(saved?.debts || INITIAL_DEBTS);
  const [opnames, setOpnames] = useState(saved?.opnames || INITIAL_OPNAMES);
  const [promos, setPromos] = useState(saved?.promos || INITIAL_PROMOS);
  const [financeEntries, setFinanceEntries] = useState(saved?.financeEntries || INITIAL_FINANCE);
  const [staffList, setStaffList] = useState(saved?.staffList || INITIAL_STAFF);
  const [shifts, setShifts] = useState(saved?.shifts || INITIAL_SHIFTS);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 2900 ? null : prev));
    }, 3000);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          user, categories, products, customers, transactions, kasbons, stockHistory, settings,
          suppliers, purchases, debts, opnames, promos, financeEntries, staffList, shifts,
        })
      );
    } catch (e) {}
  }, [user, categories, products, customers, transactions, kasbons, stockHistory, settings, suppliers, purchases, debts, opnames, promos, financeEntries, staffList, shifts]);

  const seedStage2Safe = useCallback(async () => {
    try {
      await Promise.all([
        supabase.from('suppliers').upsert(INITIAL_SUPPLIERS.map(toDoc)),
        supabase.from('purchases').upsert(INITIAL_PURCHASES.map(toDoc)),
        supabase.from('debts').upsert(INITIAL_DEBTS.map(toDoc)),
        supabase.from('promos').upsert(INITIAL_PROMOS.map(toDoc)),
        supabase.from('finance_entries').upsert(INITIAL_FINANCE.map(toDoc)),
        supabase.from('staff').upsert(INITIAL_STAFF.map(toDoc)),
      ]);
    } catch (e) {}
  }, []);

  const seedSupabaseData = useCallback(async () => {
    await supabase.from('categories').upsert(INITIAL_CATEGORIES);
    await supabase.from('products').upsert(INITIAL_PRODUCTS.map(toDbProduct));
    await supabase.from('customers').upsert(INITIAL_CUSTOMERS);
    await supabase.from('transactions').upsert(INITIAL_TRANSACTIONS.map(toDbTx));
    await supabase.from('kasbons').upsert(INITIAL_KASBON.map(toDbKasbon));
    await supabase.from('stock_history').upsert(INITIAL_STOCK_HISTORY.map(toDbStock));
    await supabase.from('settings').upsert({ id: 1, data: INITIAL_SETTINGS });
    await seedStage2Safe();
  }, [seedStage2Safe]);

  const fetchStage2Safe = useCallback(async () => {
    const tables = [
      ['suppliers', setSuppliers],
      ['purchases', setPurchases],
      ['debts', setDebts],
      ['stock_opnames', setOpnames],
      ['promos', setPromos],
      ['finance_entries', setFinanceEntries],
      ['staff', setStaffList],
      ['shifts', setShifts],
    ];
    await Promise.all(
      tables.map(async ([table, setter]) => {
        try {
          const { data, error } = await supabase.from(table).select('*');
          if (!error && Array.isArray(data) && data.length > 0) {
            setter(data.map(fromDoc));
          }
        } catch (e) {}
      })
    );
  }, []);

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
      await fetchStage2Safe();
      setSyncStatus('online');
    } catch (err) {
      console.error('Supabase connection error:', err);
      setSyncStatus('offline');
    }
  }, [seedSupabaseData, fetchStage2Safe]);

  useEffect(() => {
    fetchAllFromSupabase(true);

    const tables = [
      'categories', 'products', 'customers', 'transactions', 'kasbons', 'stock_history', 'settings',
      'suppliers', 'purchases', 'debts', 'stock_opnames', 'promos', 'finance_entries', 'staff', 'shifts',
    ];
    let channel = supabase.channel('niagakasir-realtime-v2');
    tables.forEach((tbl) => {
      channel = channel.on('postgres_changes', { event: '*', schema: 'public', table: tbl }, () => {
        fetchAllFromSupabase(false);
      });
    });
    channel.subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchAllFromSupabase]);

  const dbError = (err, label) => {
    if (err) {
      console.error(label, err);
      showToast(`Gagal sinkron ${label}. Cek koneksi/SQL Tahap 2.`, 'error');
      return true;
    }
    setSyncStatus('online');
    return false;
  };

  const upsertDoc = async (table, item, label) => {
    try {
      const { error } = await supabase.from(table).upsert(toDoc(item));
      if (error) console.warn(`${table} belum siap di Supabase:`, error.message);
      else setSyncStatus('online');
    } catch (e) {
      console.warn(label, e);
    }
  };

  const deleteDoc = async (table, id) => {
    try {
      await supabase.from(table).delete().eq('id', id);
    } catch (e) {}
  };

  const handleResetDemoData = async () => {
    setCategories(INITIAL_CATEGORIES);
    setProducts(INITIAL_PRODUCTS);
    setCustomers(INITIAL_CUSTOMERS);
    setTransactions(INITIAL_TRANSACTIONS);
    setKasbons(INITIAL_KASBON);
    setStockHistory(INITIAL_STOCK_HISTORY);
    setSettings(INITIAL_SETTINGS);
    setSuppliers(INITIAL_SUPPLIERS);
    setPurchases(INITIAL_PURCHASES);
    setDebts(INITIAL_DEBTS);
    setOpnames(INITIAL_OPNAMES);
    setPromos(INITIAL_PROMOS);
    setFinanceEntries(INITIAL_FINANCE);
    setStaffList(INITIAL_STAFF);
    setShifts(INITIAL_SHIFTS);
    try {
      await seedSupabaseData();
      showToast('Data contoh Tahap 1 & 2 dikembalikan & tersinkron!');
    } catch (e) {
      dbError(e, 'reset data');
    }
  };

  const activeStaffProfile = useMemo(() => {
    if (!user) return null;
    return (
      staffList.find((s) => s.email.toLowerCase() === (user.email || '').toLowerCase()) || {
        role: user.role,
        permissions:
          user.role === 'pemilik'
            ? { laporan: true, stok: true, refund: true, keuangan: true, pengaturan: true, staff: true }
            : { laporan: false, stok: true, refund: false, keuangan: false, pengaturan: false, staff: false },
      }
    );
  }, [user, staffList]);

  const activeShift = shifts.find((s) => s.status === 'buka') || null;

  if (!user) {
    return (
      <LoginScreen
        syncStatus={syncStatus}
        staffList={staffList}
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
        { id: 'pembelian', label: 'Pembelian & Pemasok', icon: Truck },
        { id: 'hutang', label: 'Hutang Pemasok', icon: CreditCard },
        { id: 'opname', label: 'Stok Opname', icon: ClipboardCheck },
        { id: 'pemasaran', label: 'Pemasaran & Promo', icon: Megaphone },
        { id: 'keuangan', label: 'Keuangan', icon: Wallet },
        { id: 'staff', label: 'Manajemen Staff', icon: Shield },
        { id: 'shift', label: 'Shift Kasir', icon: Clock },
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
      {/* HEADER */}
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
                <h1 className="font-bold text-sm sm:text-base leading-tight truncate">{currentMenuTitle}</h1>
                <p className="text-[11px] text-blue-200 truncate">
                  {settings.storeName} {activeShift ? `• Shift: ${activeShift.cashier}` : ''}
                </p>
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

      {/* DRAWER */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs" onClick={() => setDrawerOpen(false)} />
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
              <button onClick={() => setDrawerOpen(false)} className="p-1.5 rounded-lg hover:bg-blue-900" aria-label="Tutup Menu">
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
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-md ${isActive ? 'bg-blue-800 text-blue-100' : 'bg-slate-100 text-slate-500'}`}>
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

      {/* KONTEN */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-5 pb-24 sm:pb-8">
        {activePage === 'kasir' && (
          <KasirPage
            products={products}
            setProducts={setProducts}
            categories={categories}
            customers={customers}
            setCustomers={setCustomers}
            transactions={transactions}
            setTransactions={setTransactions}
            kasbons={kasbons}
            setKasbons={setKasbons}
            stockHistory={stockHistory}
            setStockHistory={setStockHistory}
            promos={promos}
            settings={settings}
            user={user}
            canRefund={activeStaffProfile?.permissions?.refund ?? true}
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
          <KasbonPage kasbons={kasbons} setKasbons={setKasbons} customers={customers} showToast={showToast} dbError={dbError} />
        )}

        {activePage === 'laporan' && (
          <LaporanPage transactions={transactions} products={products} settings={settings} showToast={showToast} />
        )}

        {activePage === 'pengaturan' && (
          <PengaturanPage settings={settings} setSettings={setSettings} onResetDemo={handleResetDemoData} showToast={showToast} dbError={dbError} />
        )}

        {/* --- HALAMAN TAHAP 2 --- */}
        {activePage === 'pembelian' && (
          <PembelianDanPemasokPage
            products={products}
            setProducts={setProducts}
            suppliers={suppliers}
            setSuppliers={setSuppliers}
            purchases={purchases}
            setPurchases={setPurchases}
            debts={debts}
            setDebts={setDebts}
            stockHistory={stockHistory}
            setStockHistory={setStockHistory}
            upsertDoc={upsertDoc}
            deleteDoc={deleteDoc}
            showToast={showToast}
          />
        )}

        {activePage === 'hutang' && (
          <HutangPage
            debts={debts}
            setDebts={setDebts}
            suppliers={suppliers}
            upsertDoc={upsertDoc}
            showToast={showToast}
          />
        )}

        {activePage === 'opname' && (
          <StokOpnamePage
            products={products}
            setProducts={setProducts}
            opnames={opnames}
            setOpnames={setOpnames}
            stockHistory={stockHistory}
            setStockHistory={setStockHistory}
            user={user}
            upsertDoc={upsertDoc}
            showToast={showToast}
          />
        )}

        {activePage === 'pemasaran' && (
          <PemasaranPage
            promos={promos}
            setPromos={setPromos}
            customers={customers}
            settings={settings}
            upsertDoc={upsertDoc}
            deleteDoc={deleteDoc}
            showToast={showToast}
          />
        )}

        {activePage === 'keuangan' && (
          <KeuanganPage
            transactions={transactions}
            purchases={purchases}
            financeEntries={financeEntries}
            setFinanceEntries={setFinanceEntries}
            upsertDoc={upsertDoc}
            deleteDoc={deleteDoc}
            showToast={showToast}
          />
        )}

        {activePage === 'staff' && (
          <StaffPage
            staffList={staffList}
            setStaffList={setStaffList}
            upsertDoc={upsertDoc}
            deleteDoc={deleteDoc}
            showToast={showToast}
          />
        )}

        {activePage === 'shift' && (
          <ShiftPage
            shifts={shifts}
            setShifts={setShifts}
            transactions={transactions}
            user={user}
            upsertDoc={upsertDoc}
            showToast={showToast}
          />
        )}

        {['ppob', 'ewallet', 'tokoonline', 'referral', 'bantuan'].includes(activePage) && (
          <ComingSoonPage title={currentMenuTitle} onBackToKasir={() => setActivePage('kasir')} />
        )}
      </main>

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
// 1. HALAMAN LOGIN
// ============================================================================
function LoginScreen({ onLogin, syncStatus, staffList }) {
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
      const { data, error: authErr } = await supabase.auth.signInWithPassword({ email: em, password });
      if (!authErr && data?.user) {
        onLogin({
          email: data.user.email,
          name: data.user.user_metadata?.name || em.split('@')[0],
          role: data.user.user_metadata?.role || (em.includes('kasir') ? 'kasir' : 'pemilik'),
        });
        setLoading(false);
        return;
      }
    } catch (err) {}

    const matchedStaff = staffList?.find((s) => s.email.toLowerCase() === em && s.active !== false);
    if (matchedStaff && password.length >= 4) {
      onLogin({ email: matchedStaff.email, name: matchedStaff.name, role: matchedStaff.role });
    } else if (em === 'pemilik@niagakasir.id' && password === 'pemilik123') {
      onLogin({ email: em, name: 'Pemilik Toko', role: 'pemilik' });
    } else if (em === 'kasir@niagakasir.id' && password === 'kasir123') {
      onLogin({ email: em, name: 'Kasir Ani', role: 'kasir' });
    } else if (em && password.length >= 4) {
      onLogin({ email: em, name: em.split('@')[0], role: em.includes('kasir') ? 'kasir' : 'pemilik' });
    } else {
      setError('Masukkan email yang valid dan kata sandi minimal 4 karakter.');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-950 via-blue-900 to-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200">
        <div className="bg-blue-950 text-white p-6 text-center">
          <div className="flex justify-center mb-3"><BrandLogo size={52} /></div>
          <h1 className="text-2xl font-bold tracking-tight">NiagaKasir</h1>
          <p className="text-sm text-blue-200 mt-1">Aplikasi Kasir Lengkap UMKM — Tahap 1 & 2</p>
          <div className="mt-2 inline-flex items-center gap-1.5 text-[11px] px-2.5 py-0.5 rounded-full bg-blue-900/80 text-blue-100">
            {syncStatus === 'online' ? (
              <><Wifi className="w-3 h-3 text-emerald-400" /><span>Terhubung ke Supabase</span></>
            ) : syncStatus === 'loading' ? (
              <span>Menghubungkan database...</span>
            ) : (
              <><WifiOff className="w-3 h-3 text-amber-400" /><span>Mode Lokal (offline)</span></>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" /><span>{error}</span>
            </div>
          )}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Kata Sandi</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 text-sm" />
          </div>
          <button type="submit" disabled={loading} className="w-full py-3 rounded-xl bg-blue-900 hover:bg-blue-800 disabled:bg-slate-400 text-white font-semibold text-sm min-h-[44px]">
            {loading ? 'Memproses...' : 'Masuk ke Kasir'}
          </button>
          <div className="pt-3 border-t border-slate-200">
            <p className="text-xs text-slate-500 text-center mb-2.5">Coba langsung dengan akun contoh:</p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => onLogin({ email: 'pemilik@niagakasir.id', name: 'Pemilik Toko', role: 'pemilik' })} className="px-3 py-2 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-900 text-xs font-semibold">
                Masuk sbg Pemilik
              </button>
              <button type="button" onClick={() => onLogin({ email: 'kasir@niagakasir.id', name: 'Kasir Ani', role: 'kasir' })} className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-semibold">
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
// 2. HALAMAN KASIR (DENGAN DISKON, PROMO, PAJAK & BIAYA LAYANAN)
// ============================================================================
function KasirPage({
  products, setProducts, categories, customers, setCustomers,
  transactions, setTransactions, kasbons, setKasbons,
  stockHistory, setStockHistory, promos, settings, user, canRefund, showToast, dbError,
}) {
  const [subTab, setSubTab] = useState('kasir');
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('semua');
  const [cart, setCart] = useState([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  // Diskon, Promo, Pajak, Biaya Layanan
  const [txDiscount, setTxDiscount] = useState(0);
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [taxPercent, setTaxPercent] = useState(Number(settings.defaultTaxPercent) || 0);
  const [serviceFee, setServiceFee] = useState(Number(settings.defaultServiceFee) || 0);

  const [scannerOpen, setScannerOpen] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [receiptModalTx, setReceiptModalTx] = useState(null);
  const [noteModalItem, setNoteModalItem] = useState(null);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = selectedCat === 'semua' || p.categoryId === selectedCat;
      const matchSearch = !q || p.name.toLowerCase().includes(q) || (p.sku && p.sku.toLowerCase().includes(q));
      return matchCat && matchSearch;
    });
  }, [products, search, selectedCat]);

  const subtotal = cart.reduce((sum, item) => sum + Math.max(0, item.price - (item.itemDiscount || 0)) * item.qty, 0);
  const promoDiscount = useMemo(() => {
    if (!appliedPromo || subtotal < (appliedPromo.minPurchase || 0)) return 0;
    return appliedPromo.type === 'percent'
      ? Math.round((subtotal * appliedPromo.value) / 100)
      : Math.min(appliedPromo.value, subtotal);
  }, [appliedPromo, subtotal]);
  const totalDiscount = Math.min(subtotal, (Number(txDiscount) || 0) + promoDiscount);
  const afterDiscount = Math.max(0, subtotal - totalDiscount);
  const taxAmount = Math.round((afterDiscount * (Number(taxPercent) || 0)) / 100);
  const feeAmount = cart.length > 0 ? Number(serviceFee) || 0 : 0;
  const cartTotal = afterDiscount + taxAmount + feeAmount;
  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);

  const applyPromoCode = () => {
    const code = promoCodeInput.trim().toUpperCase();
    const found = promos.find((p) => p.active && p.code.toUpperCase() === code);
    if (!found) {
      showToast('Kode promo tidak ditemukan atau tidak aktif.', 'error');
      setAppliedPromo(null);
      return;
    }
    if (subtotal < (found.minPurchase || 0)) {
      showToast(`Min. belanja ${formatRupiah(found.minPurchase)} untuk kode ${found.code}`, 'error');
      return;
    }
    setAppliedPromo(found);
    showToast(`Promo ${found.code} berhasil dipakai!`);
  };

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
        { productId: product.id, name: product.name, price: product.price, cost: product.cost, qty: 1, note: '', type: product.type, itemDiscount: 0 },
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
      subtotal,
      discount: totalDiscount,
      tax: taxAmount,
      serviceFee: feeAmount,
      promoCode: appliedPromo?.code || '',
      total: cartTotal,
      totalCost,
      status: 'selesai',
      items: cart,
    };

    const newStockLogs = [];
    const updatedProducts = [];
    setProducts((prev) =>
      prev.map((p) => {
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
      })
    );
    if (newStockLogs.length > 0) setStockHistory((prev) => [...newStockLogs, ...prev]);
    setTransactions((prev) => [newTx, ...prev]);

    // Tambah poin loyalitas pelanggan
    if (cust && settings.pointsPerAmount > 0) {
      const earned = Math.floor(cartTotal / settings.pointsPerAmount);
      if (earned > 0) {
        const updatedCust = { ...cust, points: (cust.points || 0) + earned };
        setCustomers((prev) => prev.map((c) => (c.id === cust.id ? updatedCust : c)));
      }
    }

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
    setTxDiscount(0);
    setAppliedPromo(null);
    setPromoCodeInput('');
    setPaymentModalOpen(false);
    setMobileCartOpen(false);
    setReceiptModalTx(newTx);

    const { error: txErr } = await supabase.from('transactions').insert(toDbTx(newTx));
    dbError(txErr, 'transaksi');
    if (updatedProducts.length > 0) await supabase.from('products').upsert(updatedProducts.map(toDbProduct));
    if (newStockLogs.length > 0) await supabase.from('stock_history').insert(newStockLogs.map(toDbStock));
    if (newKasbon) await supabase.from('kasbons').insert(toDbKasbon(newKasbon));
    showToast('Transaksi tersimpan & disinkronkan!');
  };

  const handleRefundTransaction = async (txId) => {
    if (!canRefund) {
      showToast('Anda tidak memiliki hak akses untuk batal/refund transaksi.', 'error');
      return;
    }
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
    setTransactions((prev) => prev.map((t) => (t.id === txId ? { ...t, status: 'batal' } : t)));

    const { error } = await supabase.from('transactions').update({ status: 'batal' }).eq('id', txId);
    dbError(error, 'batal transaksi');
    if (restoredProducts.length > 0) await supabase.from('products').upsert(restoredProducts.map(toDbProduct));
    if (restoreLogs.length > 0) await supabase.from('stock_history').insert(restoreLogs.map(toDbStock));
    showToast(`Transaksi ${txId} dibatalkan & stok dikembalikan.`);
  };

  const cartPanelProps = {
    cart, customers, selectedCustomerId, setSelectedCustomerId,
    updateCartQty,
    removeFromCart: (id) => setCart((prev) => prev.filter((i) => i.productId !== id)),
    onClearCart: () => { setCart([]); setTxDiscount(0); setAppliedPromo(null); },
    onEditNote: (item) => setNoteModalItem(item),
    subtotal, txDiscount, setTxDiscount, promoCodeInput, setPromoCodeInput,
    appliedPromo, applyPromoCode, removePromo: () => setAppliedPromo(null),
    totalDiscount, taxPercent, setTaxPercent, taxAmount, serviceFee, setServiceFee, feeAmount,
    cartTotal,
    onCheckout: () => setPaymentModalOpen(true),
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2 bg-white p-1.5 rounded-xl border border-slate-200 w-full sm:w-fit">
        <button onClick={() => setSubTab('kasir')} className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-sm font-semibold ${subTab === 'kasir' ? 'bg-blue-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
          Layar Kasir
        </button>
        <button onClick={() => setSubTab('riwayat')} className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-sm font-semibold ${subTab === 'riwayat' ? 'bg-blue-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
          Riwayat Transaksi ({transactions.length})
        </button>
      </div>

      {subTab === 'kasir' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-7 xl:col-span-8 space-y-3">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama produk atau SKU..." className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600" />
              </div>
              <button onClick={() => setScannerOpen(true)} className="px-3.5 py-2.5 bg-blue-900 hover:bg-blue-800 text-white rounded-xl text-sm font-semibold flex items-center gap-2 shrink-0 min-h-[44px]">
                <Camera className="w-4 h-4" /><span className="hidden sm:inline">Scan Barcode</span>
              </button>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">
              <button onClick={() => setSelectedCat('semua')} className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border ${selectedCat === 'semua' ? 'bg-blue-900 text-white border-blue-900' : 'bg-white text-slate-600 border-slate-200'}`}>
                Semua ({products.length})
              </button>
              {categories.map((c) => (
                <button key={c.id} onClick={() => setSelectedCat(c.id)} className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border ${selectedCat === c.id ? 'bg-blue-900 text-white border-blue-900' : 'bg-white text-slate-600 border-slate-200'}`}>
                  {c.name}
                </button>
              ))}
            </div>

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
                      isOut ? 'opacity-60 border-slate-200 cursor-not-allowed' : inCart ? 'border-blue-600 ring-2 ring-blue-100 shadow-sm' : 'border-slate-200 hover:border-blue-400 hover:shadow-sm'
                    }`}
                  >
                    {inCart && (
                      <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-blue-900 text-white text-xs font-bold flex items-center justify-center shadow">{inCart.qty}</span>
                    )}
                    <div>
                      <div className="w-full h-20 rounded-xl bg-blue-50 flex items-center justify-center mb-2.5 overflow-hidden">
                        {p.photo ? <img src={p.photo} alt={p.name} className="w-full h-full object-cover" /> : <Package className="w-8 h-8 text-blue-800/60" />}
                      </div>
                      <div className="font-semibold text-sm text-slate-800 line-clamp-2 leading-snug">{p.name}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{p.sku || '-'}</div>
                    </div>
                    <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between gap-1">
                      <span className="font-bold text-sm text-blue-900">{formatRupiah(p.price)}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-medium ${p.type === 'jasa' ? 'bg-teal-50 text-teal-700' : isOut ? 'bg-red-100 text-red-700' : isLow ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'}`}>
                        {p.type === 'jasa' ? 'Jasa' : isOut ? 'Habis' : `${p.stock} ${p.unit}`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="hidden lg:block lg:col-span-5 xl:col-span-4 sticky top-20">
            <CartPanel {...cartPanelProps} />
          </div>

          <div className="lg:hidden fixed bottom-0 left-0 right-0 z-20 bg-white border-t border-slate-200 p-3 shadow-lg">
            <button onClick={() => setMobileCartOpen(true)} className="w-full bg-blue-900 hover:bg-blue-800 text-white rounded-xl px-4 py-3 flex items-center justify-between font-semibold text-sm min-h-[48px]">
              <span className="flex items-center gap-2"><ShoppingCart className="w-5 h-5" /><span>Keranjang ({cartCount} item)</span></span>
              <span>{formatRupiah(cartTotal)}</span>
            </button>
          </div>

          {mobileCartOpen && (
            <div className="lg:hidden fixed inset-0 z-50 bg-slate-900/60 flex items-end">
              <div className="w-full bg-white rounded-t-2xl max-h-[88vh] flex flex-col overflow-hidden">
                <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-blue-950 text-white">
                  <span className="font-bold flex items-center gap-2"><ShoppingCart className="w-5 h-5" /> Keranjang Belanja</span>
                  <button onClick={() => setMobileCartOpen(false)} className="p-1"><X className="w-5 h-5" /></button>
                </div>
                <div className="overflow-y-auto p-4"><CartPanel {...cartPanelProps} /></div>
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
                    <span className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${tx.status === 'batal' ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                      {tx.status === 'batal' ? 'Dibatalkan / Refund' : 'Selesai'}
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 font-medium uppercase">{tx.paymentMethod}</span>
                    {tx.promoCode && <span className="text-[11px] px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 font-medium">Promo: {tx.promoCode}</span>}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">{formatTanggal(tx.date)} • Pelanggan: {tx.customerName} • Kasir: {tx.cashier}</div>
                  <div className="text-xs text-slate-600 mt-1">{tx.items.map((i) => `${i.name} (${i.qty}x)`).join(', ')}</div>
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-3">
                  <div className="font-bold text-base text-slate-900">{formatRupiah(tx.total)}</div>
                  <div className="flex gap-1.5">
                    <button onClick={() => setReceiptModalTx(tx)} className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-900 text-xs font-semibold flex items-center gap-1"><Eye className="w-3.5 h-3.5" /> Struk</button>
                    {tx.status !== 'batal' && (
                      <button onClick={() => handleRefundTransaction(tx.id)} className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold flex items-center gap-1"><RotateCcw className="w-3.5 h-3.5" /> Batal</button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {noteModalItem && (
        <ModalWrapper title={`Catatan & Diskon: ${noteModalItem.name}`} onClose={() => setNoteModalItem(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const noteVal = e.target.note.value;
              const discVal = Math.max(0, Number(e.target.itemDiscount.value) || 0);
              setCart((prev) => prev.map((i) => (i.productId === noteModalItem.productId ? { ...i, note: noteVal, itemDiscount: discVal } : i)));
              setNoteModalItem(null);
            }}
            className="space-y-3"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Catatan Item</label>
              <input name="note" defaultValue={noteModalItem.note} placeholder="Contoh: Es sedikit, tanpa gula..." className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Diskon per Item (Rp)</label>
              <input name="itemDiscount" type="number" min="0" defaultValue={noteModalItem.itemDiscount || 0} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setNoteModalItem(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium">Batal</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-blue-900 text-white text-sm font-semibold">Simpan</button>
            </div>
          </form>
        </ModalWrapper>
      )}

      {scannerOpen && (
        <BarcodeScannerModal products={products} onDetected={(prod) => { addToCart(prod); setScannerOpen(false); showToast(`Produk ${prod.name} ditambahkan!`); }} onClose={() => setScannerOpen(false)} />
      )}
      {paymentModalOpen && (
        <PaymentModal total={cartTotal} settings={settings} selectedCustomer={customers.find((c) => c.id === selectedCustomerId)} onClose={() => setPaymentModalOpen(false)} onConfirm={completeTransaction} />
      )}
      {receiptModalTx && (
        <ReceiptModal tx={receiptModalTx} settings={settings} onClose={() => setReceiptModalTx(null)} showToast={showToast} />
      )}
    </div>
  );
}

function CartPanel({
  cart, customers, selectedCustomerId, setSelectedCustomerId,
  updateCartQty, removeFromCart, onClearCart, onEditNote,
  subtotal, txDiscount, setTxDiscount, promoCodeInput, setPromoCodeInput,
  appliedPromo, applyPromoCode, removePromo, totalDiscount,
  taxPercent, setTaxPercent, taxAmount, serviceFee, setServiceFee, feeAmount,
  cartTotal, onCheckout,
}) {
  const [showExtras, setShowExtras] = useState(false);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
      <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
        <span className="font-bold text-slate-800 flex items-center gap-2"><ShoppingCart className="w-4 h-4 text-blue-900" /> Keranjang</span>
        {cart.length > 0 && <button onClick={onClearCart} className="text-xs text-red-600 font-semibold">Kosongkan</button>}
      </div>

      <div className="p-3 border-b border-slate-100">
        <label className="block text-[11px] font-semibold text-slate-500 mb-1">Pelanggan (Opsional, wajib jika Kasbon)</label>
        <select value={selectedCustomerId} onChange={(e) => setSelectedCustomerId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
          <option value="">Pelanggan Umum</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>{c.name} ({c.points || 0} poin)</option>
          ))}
        </select>
      </div>

      <div className="divide-y divide-slate-100 max-h-[260px] overflow-y-auto">
        {cart.length === 0 ? (
          <div className="p-6 text-center text-slate-400 text-sm">Belum ada produk dipilih.</div>
        ) : (
          cart.map((item) => {
            const effPrice = Math.max(0, item.price - (item.itemDiscount || 0));
            return (
              <div key={item.productId} className="p-3 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-slate-800 truncate">{item.name}</div>
                    <div className="text-xs text-slate-500">
                      {formatRupiah(effPrice)}
                      {item.itemDiscount > 0 && <span className="text-emerald-700 ml-1">(disk. {formatRupiah(item.itemDiscount)})</span>}
                    </div>
                    {item.note && <div className="text-[11px] text-blue-700 bg-blue-50 px-2 py-0.5 rounded mt-0.5 inline-block">{item.note}</div>}
                  </div>
                  <div className="font-bold text-sm text-slate-900 shrink-0">{formatRupiah(effPrice * item.qty)}</div>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button onClick={() => onEditNote(item)} className="text-xs text-slate-500 hover:text-blue-700 underline">Catatan/Diskon</button>
                    <button onClick={() => removeFromCart(item.productId)} className="text-xs text-red-500">Hapus</button>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => updateCartQty(item.productId, -1)} className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center"><Minus className="w-3 h-3" /></button>
                    <span className="w-5 text-center text-sm font-bold">{item.qty}</span>
                    <button onClick={() => updateCartQty(item.productId, 1)} className="w-7 h-7 rounded-lg bg-blue-900 text-white flex items-center justify-center"><Plus className="w-3 h-3" /></button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Promo, Diskon, Pajak & Biaya */}
      {cart.length > 0 && (
        <div className="p-3 border-t border-slate-100 space-y-2 bg-slate-50/60">
          <div className="flex gap-1.5">
            <input value={promoCodeInput} onChange={(e) => setPromoCodeInput(e.target.value)} placeholder="Kode promo (mis: HEMAT10)" className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs uppercase bg-white" />
            <button type="button" onClick={applyPromoCode} className="px-3 py-1.5 rounded-lg bg-blue-100 hover:bg-blue-200 text-blue-900 text-xs font-semibold">Pakai</button>
          </div>
          {appliedPromo && (
            <div className="flex items-center justify-between text-[11px] bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded-lg">
              <span>Promo <strong>{appliedPromo.code}</strong> aktif</span>
              <button onClick={removePromo} className="text-red-600 font-bold">×</button>
            </div>
          )}
          <button type="button" onClick={() => setShowExtras((v) => !v)} className="text-xs text-blue-800 font-semibold flex items-center gap-1">
            <Percent className="w-3.5 h-3.5" /> {showExtras ? 'Sembunyikan' : 'Atur'} Diskon / Pajak / Biaya Layanan
          </button>
          {showExtras && (
            <div className="grid grid-cols-3 gap-1.5 pt-1">
              <div>
                <label className="text-[10px] text-slate-500">Diskon (Rp)</label>
                <input type="number" min="0" value={txDiscount} onChange={(e) => setTxDiscount(e.target.value)} className="w-full px-2 py-1 rounded-lg border border-slate-200 text-xs bg-white" />
              </div>
              <div>
                <label className="text-[10px] text-slate-500">Pajak (%)</label>
                <input type="number" min="0" max="100" value={taxPercent} onChange={(e) => setTaxPercent(e.target.value)} className="w-full px-2 py-1 rounded-lg border border-slate-200 text-xs bg-white" />
              </div>
              <div>
                <label className="text-[10px] text-slate-500">Biaya (Rp)</label>
                <input type="number" min="0" value={serviceFee} onChange={(e) => setServiceFee(e.target.value)} className="w-full px-2 py-1 rounded-lg border border-slate-200 text-xs bg-white" />
              </div>
            </div>
          )}
        </div>
      )}

      <div className="p-4 bg-slate-50 border-t border-slate-200 space-y-1.5">
        {cart.length > 0 && (totalDiscount > 0 || taxAmount > 0 || feeAmount > 0) && (
          <div className="text-xs text-slate-600 space-y-0.5 pb-1">
            <div className="flex justify-between"><span>Subtotal</span><span>{formatRupiah(subtotal)}</span></div>
            {totalDiscount > 0 && <div className="flex justify-between text-emerald-700"><span>Diskon</span><span>-{formatRupiah(totalDiscount)}</span></div>}
            {taxAmount > 0 && <div className="flex justify-between"><span>Pajak ({taxPercent}%)</span><span>{formatRupiah(taxAmount)}</span></div>}
            {feeAmount > 0 && <div className="flex justify-between"><span>Biaya Layanan</span><span>{formatRupiah(feeAmount)}</span></div>}
          </div>
        )}
        <div className="flex items-center justify-between pt-1">
          <span className="text-sm text-slate-600 font-medium">Total Tagihan</span>
          <span className="text-xl font-bold text-blue-950">{formatRupiah(cartTotal)}</span>
        </div>
        <button disabled={cart.length === 0} onClick={onCheckout} className="w-full py-3 rounded-xl bg-blue-900 hover:bg-blue-800 disabled:bg-slate-300 text-white font-bold text-sm min-h-[46px] mt-2">
          Bayar Sekarang
        </button>
      </div>
    </div>
  );
}

// --- MODAL SCAN, BAYAR, STRUK ---
function BarcodeScannerModal({ products, onDetected, onClose }) {
  const videoRef = useRef(null);
  const [camError, setCamError] = useState('');
  const [manualSku, setManualSku] = useState('');

  useEffect(() => {
    let stream = null;
    const startCam = async () => {
      try {
        if (navigator.mediaDevices?.getUserMedia) {
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
          if (videoRef.current) videoRef.current.srcObject = stream;
        } else {
          setCamError('Kamera tidak tersedia di perangkat ini.');
        }
      } catch (e) {
        setCamError('Izin kamera belum diberikan. Gunakan input SKU di bawah.');
      }
    };
    startCam();
    return () => { if (stream) stream.getTracks().forEach((t) => t.stop()); };
  }, []);

  const handleManualSubmit = (e) => {
    e.preventDefault();
    const q = manualSku.trim().toLowerCase();
    const found = products.find((p) => (p.sku && p.sku.toLowerCase() === q) || p.name.toLowerCase().includes(q));
    if (found) onDetected(found);
    else setCamError(`SKU "${manualSku}" tidak ditemukan.`);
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
            <div className="p-4 text-center text-xs text-slate-300 space-y-2"><Camera className="w-8 h-8 mx-auto text-slate-400" /><p>{camError}</p></div>
          )}
        </div>
        <form onSubmit={handleManualSubmit} className="space-y-2">
          <label className="block text-xs font-semibold text-slate-600">Atau ketik kode SKU (contoh: MIN-001):</label>
          <div className="flex gap-2">
            <input value={manualSku} onChange={(e) => setManualSku(e.target.value)} placeholder="Masukkan kode SKU..." className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-900 text-white text-sm font-semibold">Cari</button>
          </div>
        </form>
      </div>
    </ModalWrapper>
  );
}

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
  const quickAmounts = [total, 10000, 20000, 50000, 100000].filter((v, idx, arr) => v >= total && arr.indexOf(v) === idx);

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
              <button key={m.id} type="button" onClick={() => setMethod(m.id)} className={`p-3 rounded-xl border text-sm font-semibold flex items-center gap-2 ${method === m.id ? 'bg-blue-900 text-white border-blue-900' : 'bg-white text-slate-700 border-slate-200'}`}>
                <Icon className="w-4 h-4 shrink-0" /><span className="truncate">{m.label}</span>
              </button>
            );
          })}
        </div>
        {method === 'tunai' && (
          <div className="space-y-3">
            <input type="number" value={cashReceived} onChange={(e) => setCashReceived(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-base font-bold" />
            <div className="flex flex-wrap gap-1.5">
              {quickAmounts.map((amt) => (
                <button key={amt} type="button" onClick={() => setCashReceived(String(amt))} className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-100 text-slate-800 text-xs font-semibold">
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
          </div>
        )}
        {method === 'qris' && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-2">
            <div className="w-28 h-28 mx-auto bg-white border-2 border-slate-300 rounded-xl flex items-center justify-center"><QrCode className="w-20 h-20 text-blue-950" /></div>
            <div className="text-xs text-slate-600">Pindai QRIS toko (mode manual), lalu konfirmasi.</div>
          </div>
        )}
        {method === 'kasbon' && (
          <div className="space-y-2">
            {!selectedCustomer ? (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">Pilih pelanggan di keranjang terlebih dahulu untuk Kasbon.</div>
            ) : (
              <>
                <div className="p-3 rounded-xl bg-blue-50 text-xs text-blue-900">Kasbon atas nama: <strong>{selectedCustomer.name}</strong></div>
                <input value={kasbonNote} onChange={(e) => setKasbonNote(e.target.value)} placeholder="Catatan jatuh tempo (opsional)" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              </>
            )}
          </div>
        )}
        <button type="button" disabled={(method === 'tunai' && change < 0) || (method === 'kasbon' && !selectedCustomer)} onClick={() => onConfirm({ paymentMethod: method, cashReceived: cashNum, kasbonNote })} className="w-full py-3 rounded-xl bg-blue-900 hover:bg-blue-800 disabled:bg-slate-300 text-white font-bold text-sm min-h-[46px]">
          Konfirmasi & Cetak Struk
        </button>
      </div>
    </ModalWrapper>
  );
}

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
      ...tx.items.map((i) => `${i.name}\n  ${i.qty} x ${formatRupiah(i.price - (i.itemDiscount || 0))} = ${formatRupiah(i.qty * Math.max(0, i.price - (i.itemDiscount || 0)))}`),
      '--------------------------------',
      ...(tx.discount > 0 ? [`Diskon: -${formatRupiah(tx.discount)}`] : []),
      ...(tx.tax > 0 ? [`Pajak: ${formatRupiah(tx.tax)}`] : []),
      ...(tx.serviceFee > 0 ? [`Biaya Layanan: ${formatRupiah(tx.serviceFee)}`] : []),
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
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).catch(() => {});
    else {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
    }
    setCopied(true);
    showToast('Struk disalin!');
    setTimeout(() => setCopied(false), 2000);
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
                  <span>{i.qty} x {formatRupiah(Math.max(0, i.price - (i.itemDiscount || 0)))}</span>
                  <span>{formatRupiah(i.qty * Math.max(0, i.price - (i.itemDiscount || 0)))}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="border-t border-dashed border-slate-300 pt-2 space-y-0.5">
            {tx.discount > 0 && <div className="flex justify-between"><span>Diskon</span><span>-{formatRupiah(tx.discount)}</span></div>}
            {tx.tax > 0 && <div className="flex justify-between"><span>Pajak</span><span>{formatRupiah(tx.tax)}</span></div>}
            {tx.serviceFee > 0 && <div className="flex justify-between"><span>Biaya Layanan</span><span>{formatRupiah(tx.serviceFee)}</span></div>}
            <div className="flex justify-between font-bold text-sm"><span>TOTAL</span><span>{formatRupiah(tx.total)}</span></div>
            <div className="flex justify-between"><span>Bayar ({tx.paymentMethod.toUpperCase()})</span><span>{formatRupiah(tx.cashReceived)}</span></div>
            {tx.paymentMethod === 'tunai' && <div className="flex justify-between"><span>Kembalian</span><span>{formatRupiah(tx.change)}</span></div>}
          </div>
          <div className="border-t border-dashed border-slate-300 pt-2 text-center text-[11px]">{settings.receiptFooter}</div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <button onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(buildReceiptText())}`, '_blank', 'noopener,noreferrer')} className="py-2.5 px-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5"><MessageCircle className="w-4 h-4" /> WhatsApp</button>
          <button onClick={() => window.print()} className="py-2.5 px-2 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5"><Printer className="w-4 h-4" /> Cetak</button>
          <button onClick={handleCopy} className="py-2.5 px-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5">{copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}{copied ? 'Disalin' : 'Salin'}</button>
        </div>
      </div>
    </ModalWrapper>
  );
}

// ============================================================================
// 3. HALAMAN MANAJEMEN (TAHAP 1)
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
            <button key={t.id} onClick={() => setActiveTab(t.id)} className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 whitespace-nowrap border ${activeTab === t.id ? 'bg-blue-900 text-white border-blue-900' : 'bg-white text-slate-700 border-slate-200 hover:bg-blue-50'}`}>
              <Icon className="w-4 h-4" /><span>{t.label}</span>
            </button>
          );
        })}
      </div>
      {activeTab === 'produk' && <ProdukManager products={products} setProducts={setProducts} categories={categories} showToast={showToast} dbError={dbError} />}
      {activeTab === 'kategori' && <KategoriManager categories={categories} setCategories={setCategories} products={products} showToast={showToast} dbError={dbError} />}
      {activeTab === 'stok' && <StokManager products={products} setProducts={setProducts} stockHistory={stockHistory} setStockHistory={setStockHistory} showToast={showToast} dbError={dbError} />}
      {activeTab === 'pelanggan' && <PelangganManager customers={customers} setCustomers={setCustomers} transactions={transactions} showToast={showToast} dbError={dbError} />}
      {activeTab === 'kasbon' && <KasbonPage kasbons={kasbons} setKasbons={setKasbons} customers={customers} showToast={showToast} dbError={dbError} />}
    </div>
  );
}

function ProdukManager({ products, setProducts, categories, showToast, dbError }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ name: '', sku: '', price: '', cost: '', stock: '', unit: 'pcs', categoryId: '', type: 'barang', photo: '' });

  const openAdd = () => {
    setEditing(null);
    setForm({ name: '', sku: '', price: '', cost: '', stock: '10', unit: 'pcs', categoryId: categories[0]?.id || '', type: 'barang', photo: '' });
    setModalOpen(true);
  };
  const openEdit = (p) => {
    setEditing(p);
    setForm({ name: p.name, sku: p.sku, price: String(p.price), cost: String(p.cost), stock: String(p.stock), unit: p.unit, categoryId: p.categoryId, type: p.type, photo: p.photo || '' });
    setModalOpen(true);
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
    if (editing) setProducts((prev) => prev.map((p) => (p.id === editing.id ? payload : p)));
    else setProducts((prev) => [payload, ...prev]);
    setModalOpen(false);
    const { error } = await supabase.from('products').upsert(toDbProduct(payload));
    if (!dbError(error, 'produk')) showToast(editing ? 'Produk diperbarui!' : 'Produk ditambahkan!');
  };
  const handleDelete = async (id, name) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (!dbError(error, 'hapus produk')) showToast(`Produk "${name}" dihapus.`);
  };
  const filtered = products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()) || (p.sku && p.sku.toLowerCase().includes(search.toLowerCase())));

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari produk atau SKU..." className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm" />
        </div>
        <button onClick={openAdd} className="px-4 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-sm font-semibold flex items-center justify-center gap-2"><Plus className="w-4 h-4" /> Tambah Barang / Jasa</button>
      </div>
      <div className="divide-y divide-slate-100">
        {filtered.map((p) => (
          <div key={p.id} className="p-3.5 sm:p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center shrink-0 overflow-hidden">
                {p.photo ? <img src={p.photo} alt={p.name} className="w-full h-full object-cover" /> : <Package className="w-6 h-6 text-blue-800" />}
              </div>
              <div className="min-w-0">
                <div className="font-semibold text-sm text-slate-800 truncate">{p.name}</div>
                <div className="text-xs text-slate-500">{p.sku} • {categories.find((c) => c.id === p.categoryId)?.name || '-'} • {p.type === 'jasa' ? 'Jasa' : `Stok: ${p.stock} ${p.unit}`}</div>
                <div className="text-xs font-bold text-blue-900 mt-0.5">Jual: {formatRupiah(p.price)} <span className="text-slate-400 font-normal">| Modal: {formatRupiah(p.cost)}</span></div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button onClick={() => openEdit(p)} className="p-2 rounded-lg bg-slate-100 hover:bg-blue-100 text-slate-700"><Edit3 className="w-4 h-4" /></button>
              <button onClick={() => handleDelete(p.id, p.name)} className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
      </div>
      {modalOpen && (
        <ModalWrapper title={editing ? 'Ubah Produk' : 'Tambah Barang / Jasa'} onClose={() => setModalOpen(false)}>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setForm((f) => ({ ...f, type: 'barang' }))} className={`py-2 rounded-xl border text-xs font-semibold ${form.type === 'barang' ? 'bg-blue-900 text-white border-blue-900' : 'bg-white'}`}>Barang Fisik</button>
              <button type="button" onClick={() => setForm((f) => ({ ...f, type: 'jasa' }))} className={`py-2 rounded-xl border text-xs font-semibold ${form.type === 'jasa' ? 'bg-blue-900 text-white border-blue-900' : 'bg-white'}`}>Jasa / Layanan</button>
            </div>
            <input required placeholder="Nama Produk / Jasa *" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            <div className="grid grid-cols-2 gap-2">
              <input value={form.sku} onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))} placeholder="SKU / Barcode" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              <select value={form.categoryId} onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" required placeholder="Harga Jual (Rp) *" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              <input type="number" placeholder="Harga Modal (Rp)" value={form.cost} onChange={(e) => setForm((f) => ({ ...f, cost: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              {form.type === 'barang' && <input type="number" placeholder="Stok" value={form.stock} onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />}
              <input placeholder="Satuan (pcs/kg/cup)" value={form.unit} onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-900 text-white font-semibold text-sm">Simpan Produk</button>
          </form>
        </ModalWrapper>
      )}
    </div>
  );
}

function KategoriManager({ categories, setCategories, products, showToast, dbError }) {
  const [name, setName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    const cat = editingId ? { id: editingId, name: name.trim(), color: '#1e3a8a' } : { id: `kat-${Date.now()}`, name: name.trim(), color: '#1e3a8a' };
    if (editingId) { setCategories((prev) => prev.map((c) => (c.id === editingId ? cat : c))); setEditingId(null); }
    else setCategories((prev) => [...prev, cat]);
    setName('');
    const { error } = await supabase.from('categories').upsert(cat);
    if (!dbError(error, 'kategori')) showToast('Kategori tersinkron!');
  };
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
      <form onSubmit={handleSave} className="flex gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama kategori baru..." className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" required />
        <button type="submit" className="px-4 py-2.5 rounded-xl bg-blue-900 text-white text-sm font-semibold">{editingId ? 'Simpan' : 'Tambah'}</button>
      </form>
      <div className="divide-y divide-slate-100">
        {categories.map((c) => (
          <div key={c.id} className="py-3 flex items-center justify-between">
            <div><div className="font-semibold text-sm text-slate-800">{c.name}</div><div className="text-xs text-slate-500">{products.filter((p) => p.categoryId === c.id).length} produk</div></div>
            <div className="flex gap-1.5">
              <button onClick={() => { setEditingId(c.id); setName(c.name); }} className="p-2 rounded-lg bg-slate-100 text-slate-700"><Edit3 className="w-4 h-4" /></button>
              <button onClick={async () => { setCategories((prev) => prev.filter((item) => item.id !== c.id)); await supabase.from('categories').delete().eq('id', c.id); showToast('Kategori dihapus.'); }} className="p-2 rounded-lg bg-red-50 text-red-600"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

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
    const log = { id: `STK-${Date.now()}`, date: new Date().toISOString(), productId: adjustItem.id, productName: adjustItem.name, change: delta, type: adjustType, note: note.trim() || 'Penyesuaian stok manual' };
    setProducts((prev) => prev.map((p) => (p.id === adjustItem.id ? updatedProduct : p)));
    setStockHistory((prev) => [log, ...prev]);
    setAdjustItem(null);
    setNote('');
    const { error } = await supabase.from('products').upsert(toDbProduct(updatedProduct));
    await supabase.from('stock_history').insert(toDbStock(log));
    if (!dbError(error, 'stok')) showToast(`Stok ${adjustItem.name} disesuaikan!`);
  };

  return (
    <div className="space-y-4">
      {lowStock.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-2">
          <div className="font-bold text-sm text-amber-900 flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> Peringatan Stok Menipis ({lowStock.length})</div>
          <div className="flex flex-wrap gap-2">
            {lowStock.map((p) => <span key={p.id} className="text-xs bg-white border border-amber-300 text-amber-900 px-2.5 py-1 rounded-lg font-medium">{p.name}: sisa {p.stock} {p.unit}</span>)}
          </div>
        </div>
      )}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 font-bold text-sm">Daftar Stok Barang</div>
        <div className="divide-y divide-slate-100">
          {barangList.map((p) => (
            <div key={p.id} className="p-3.5 flex items-center justify-between gap-3">
              <div><div className="font-semibold text-sm">{p.name}</div><div className="text-xs text-slate-500">Stok: <strong className={p.stock <= 5 ? 'text-red-600' : 'text-blue-900'}>{p.stock} {p.unit}</strong></div></div>
              <button onClick={() => { setAdjustItem(p); setAdjustType('masuk'); setQty('10'); }} className="px-3 py-2 rounded-xl bg-blue-50 text-blue-900 text-xs font-semibold">+ / - Stok</button>
            </div>
          ))}
        </div>
      </div>
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 font-bold text-sm">Riwayat Pergerakan Stok</div>
        <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
          {stockHistory.map((h) => (
            <div key={h.id} className="p-3.5 flex items-center justify-between gap-2 text-xs">
              <div><div className="font-semibold">{h.productName}</div><div className="text-slate-500">{formatTanggal(h.date)} • {h.note}</div></div>
              <span className={`font-bold px-2.5 py-1 rounded-full ${h.change >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{h.change >= 0 ? `+${h.change}` : h.change}</span>
            </div>
          ))}
        </div>
      </div>
      {adjustItem && (
        <ModalWrapper title={`Sesuaikan Stok: ${adjustItem.name}`} onClose={() => setAdjustItem(null)}>
          <form onSubmit={handleAdjust} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setAdjustType('masuk')} className={`py-2 rounded-xl border text-xs font-semibold ${adjustType === 'masuk' ? 'bg-emerald-600 text-white' : 'bg-white'}`}>+ Tambah</button>
              <button type="button" onClick={() => setAdjustType('keluar')} className={`py-2 rounded-xl border text-xs font-semibold ${adjustType === 'keluar' ? 'bg-red-600 text-white' : 'bg-white'}`}>- Kurangi</button>
            </div>
            <input type="number" min="1" required value={qty} onChange={(e) => setQty(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Catatan" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-900 text-white font-semibold text-sm">Simpan</button>
          </form>
        </ModalWrapper>
      )}
    </div>
  );
}

function PelangganManager({ customers, setCustomers, transactions, showToast, dbError }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [historyCust, setHistoryCust] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '', address: '', notes: '' });
  const handleAdd = async (e) => {
    e.preventDefault();
    const newCust = { id: `pel-${Date.now()}`, ...form, points: 0 };
    setCustomers((prev) => [newCust, ...prev]);
    setForm({ name: '', phone: '', address: '', notes: '' });
    setModalOpen(false);
    const { error } = await supabase.from('customers').insert({ id: newCust.id, name: newCust.name, phone: newCust.phone, address: newCust.address, notes: newCust.notes });
    if (!dbError(error, 'pelanggan')) showToast('Pelanggan baru ditambahkan!');
  };
  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div className="p-4 border-b border-slate-200 flex items-center justify-between">
        <h2 className="font-bold text-sm">Daftar Pelanggan ({customers.length})</h2>
        <button onClick={() => setModalOpen(true)} className="px-3.5 py-2 rounded-xl bg-blue-900 text-white text-xs font-semibold flex items-center gap-1.5"><Plus className="w-4 h-4" /> Tambah</button>
      </div>
      <div className="divide-y divide-slate-100">
        {customers.map((c) => {
          const custTx = transactions.filter((t) => t.customerId === c.id && t.status !== 'batal');
          return (
            <div key={c.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="font-semibold text-sm flex items-center gap-2">
                  <span>{c.name}</span>
                  <span className="text-[11px] bg-blue-50 text-blue-800 px-2 py-0.5 rounded-full font-semibold">{c.points || 0} Poin</span>
                </div>
                <div className="text-xs text-slate-500">{c.phone} • {c.address}</div>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right"><div className="text-xs text-slate-500">{custTx.length} trx</div><div className="text-sm font-bold text-blue-900">{formatRupiah(custTx.reduce((s, t) => s + t.total, 0))}</div></div>
                <button onClick={() => setHistoryCust(c)} className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-900 text-xs font-semibold">Riwayat</button>
              </div>
            </div>
          );
        })}
      </div>
      {modalOpen && (
        <ModalWrapper title="Tambah Pelanggan" onClose={() => setModalOpen(false)}>
          <form onSubmit={handleAdd} className="space-y-3">
            <input required placeholder="Nama Pelanggan *" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            <input required placeholder="No HP / WA *" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            <input placeholder="Alamat" value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            <input placeholder="Catatan" value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-900 text-white text-sm font-semibold">Simpan</button>
          </form>
        </ModalWrapper>
      )}
      {historyCust && (
        <ModalWrapper title={`Riwayat: ${historyCust.name}`} onClose={() => setHistoryCust(null)}>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {transactions.filter((t) => t.customerId === historyCust.id).map((t) => (
              <div key={t.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex justify-between">
                <div><div className="font-bold text-blue-950">{t.id}</div><div className="text-slate-500">{formatTanggal(t.date)}</div></div>
                <div className="font-bold">{formatRupiah(t.total)}</div>
              </div>
            ))}
          </div>
        </ModalWrapper>
      )}
    </div>
  );
}

// ============================================================================
// 4. HALAMAN KASBON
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
      payments: [...payModal.payments, { id: `PAY-${Date.now()}`, date: new Date().toISOString(), amount: actualPay, note: payNote.trim() || 'Cicilan kasbon' }],
    };
    setKasbons((prev) => prev.map((k) => (k.id === payModal.id ? updatedKasbon : k)));
    setPayModal(null); setPayAmount(''); setPayNote('');
    const { error } = await supabase.from('kasbons').upsert(toDbKasbon(updatedKasbon));
    if (!dbError(error, 'kasbon')) showToast(`Pembayaran ${formatRupiah(actualPay)} tersinkron!`);
  };

  const handleAddKasbon = async (e) => {
    e.preventDefault();
    const cust = customers.find((c) => c.id === newForm.customerId);
    if (!cust) return;
    const newK = { id: `KSB-${String(Date.now()).slice(-5)}`, customerId: cust.id, customerName: cust.name, transactionId: 'Manual', date: new Date().toISOString(), totalAmount: Number(newForm.amount) || 0, paidAmount: 0, note: newForm.note.trim() || 'Kasbon manual', payments: [] };
    setKasbons((prev) => [newK, ...prev]);
    setAddModal(false);
    const { error } = await supabase.from('kasbons').insert(toDbKasbon(newK));
    if (!dbError(error, 'kasbon')) showToast('Kasbon dicatat!');
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-blue-950 text-white rounded-2xl p-4"><div className="text-xs text-blue-200">Total Sisa Piutang</div><div className="text-2xl font-bold mt-1">{formatRupiah(totalPiutang)}</div></div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4"><div className="text-xs text-slate-500">Belum Lunas</div><div className="text-2xl font-bold text-amber-600 mt-1">{belumLunasCount} Catatan</div></div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4"><div className="text-xs text-slate-500">Sudah Dibayar</div><div className="text-2xl font-bold text-emerald-700 mt-1">{formatRupiah(totalTerbayar)}</div></div>
      </div>
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-bold text-sm">Daftar Kasbon Pelanggan</h2>
          <button onClick={() => setAddModal(true)} className="px-3.5 py-2 rounded-xl bg-blue-900 text-white text-xs font-semibold flex items-center gap-1.5"><Plus className="w-4 h-4" /> Catat Kasbon</button>
        </div>
        <div className="divide-y divide-slate-100">
          {kasbons.map((k) => {
            const sisa = Math.max(0, k.totalAmount - k.paidAmount);
            const lunas = sisa === 0;
            return (
              <div key={k.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2"><span className="font-bold text-sm">{k.customerName}</span><span className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${lunas ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>{lunas ? 'Lunas' : 'Belum Lunas'}</span></div>
                  <div className="text-xs text-slate-500 mt-0.5">{formatTanggal(k.date)} • {k.note}</div>
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-3">
                  <div className="text-right"><div className="text-[11px] text-slate-500">Sisa</div><div className={`font-bold text-base ${lunas ? 'text-emerald-700' : 'text-red-600'}`}>{formatRupiah(sisa)}</div></div>
                  {!lunas && <button onClick={() => { setPayModal(k); setPayAmount(String(sisa)); }} className="px-3.5 py-2 rounded-xl bg-blue-900 text-white text-xs font-semibold">Bayar</button>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {payModal && (
        <ModalWrapper title={`Bayar Kasbon: ${payModal.customerName}`} onClose={() => setPayModal(null)}>
          <form onSubmit={handlePay} className="space-y-3">
            <input type="number" min="1" required value={payAmount} onChange={(e) => setPayAmount(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold" />
            <input placeholder="Catatan pembayaran" value={payNote} onChange={(e) => setPayNote(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-900 text-white text-sm font-semibold">Simpan Pembayaran</button>
          </form>
        </ModalWrapper>
      )}
      {addModal && (
        <ModalWrapper title="Catat Kasbon Manual" onClose={() => setAddModal(false)}>
          <form onSubmit={handleAddKasbon} className="space-y-3">
            <select value={newForm.customerId} onChange={(e) => setNewForm((f) => ({ ...f, customerId: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input type="number" required placeholder="Nominal Utang (Rp)" value={newForm.amount} onChange={(e) => setNewForm((f) => ({ ...f, amount: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            <input placeholder="Keterangan" value={newForm.note} onChange={(e) => setNewForm((f) => ({ ...f, note: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-900 text-white text-sm font-semibold">Simpan</button>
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
      if (period === 'hari') return d.toDateString() === now.toDateString();
      if (period === 'minggu') return (now - d) / (1000 * 60 * 60 * 24) <= 7;
      if (period === 'bulan') return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      return true;
    });
  }, [transactions, period]);

  const totalPenjualan = validTx.reduce((s, t) => s + t.total, 0);
  const labaKotor = validTx.reduce((s, t) => s + (t.total - (t.totalCost || 0)), 0);
  const nilaiStok = products.filter((p) => p.type === 'barang').reduce((s, p) => s + p.stock * p.cost, 0);
  const chartData = useMemo(() => {
    const map = {};
    validTx.forEach((t) => { const lbl = formatTanggal(t.date, false); map[lbl] = (map[lbl] || 0) + t.total; });
    return Object.entries(map).map(([tanggal, omzet]) => ({ tanggal, omzet }));
  }, [validTx]);

  const handleExportCSV = () => {
    const headers = ['No Transaksi', 'Tanggal', 'Pelanggan', 'Metode', 'Total', 'Laba Kotor'];
    const rows = validTx.map((t) => [t.id, formatTanggal(t.date), t.customerName, t.paymentMethod.toUpperCase(), t.total, t.total - (t.totalCost || 0)]);
    const csv = [headers, ...rows].map((r) => r.map((v) => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `Laporan_${settings.storeName.replace(/\s+/g, '_')}.csv`; a.click(); URL.revokeObjectURL(url);
    showToast('Laporan Excel (CSV) diunduh!');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex gap-1.5 bg-white p-1 rounded-xl border border-slate-200 overflow-x-auto">
          {[{ id: 'hari', label: 'Hari Ini' }, { id: 'minggu', label: '7 Hari' }, { id: 'bulan', label: 'Bulan Ini' }, { id: 'semua', label: 'Semua' }].map((f) => (
            <button key={f.id} onClick={() => setPeriod(f.id)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${period === f.id ? 'bg-blue-900 text-white' : 'text-slate-600'}`}>{f.label}</button>
          ))}
        </div>
        <div className="flex gap-2">
          <button onClick={handleExportCSV} className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5"><Download className="w-4 h-4" /> Ekspor CSV</button>
          <button onClick={() => window.print()} className="px-3.5 py-2 rounded-xl bg-blue-900 text-white text-xs font-semibold flex items-center gap-1.5"><FileText className="w-4 h-4" /> Cetak / PDF</button>
        </div>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-blue-950 text-white rounded-2xl p-4"><div className="text-xs text-blue-200">Total Penjualan</div><div className="text-lg sm:text-xl font-bold mt-1">{formatRupiah(totalPenjualan)}</div></div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4"><div className="text-xs text-slate-500">Laba Kotor</div><div className="text-lg sm:text-xl font-bold text-emerald-700 mt-1">{formatRupiah(labaKotor)}</div></div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4"><div className="text-xs text-slate-500">Transaksi</div><div className="text-lg sm:text-xl font-bold mt-1">{validTx.length}</div></div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4"><div className="text-xs text-slate-500">Nilai Modal Stok</div><div className="text-lg sm:text-xl font-bold text-blue-900 mt-1">{formatRupiah(nilaiStok)}</div></div>
      </div>
      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <h3 className="font-bold text-sm mb-3">Grafik Omzet Penjualan</h3>
        <div className="relative h-64">
          {chartData.length === 0 ? <div className="h-full flex items-center justify-center text-sm text-slate-400">Belum ada data.</div> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="tanggal" tick={{ fontSize: 12 }} /><YAxis tick={{ fontSize: 11 }} /><Tooltip formatter={(val) => formatRupiah(val)} /><Bar dataKey="omzet" fill="#1e3a8a" radius={[6, 6, 0, 0]} /></BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 6. PENGATURAN
// ============================================================================
function PengaturanPage({ settings, setSettings, onResetDemo, showToast, dbError }) {
  const [form, setForm] = useState(settings);
  useEffect(() => { setForm(settings); }, [settings]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSettings(form);
    const { error } = await supabase.from('settings').upsert({ id: 1, data: form });
    if (!dbError(error, 'pengaturan')) showToast('Pengaturan disimpan & tersinkron!');
  };

  return (
    <form onSubmit={handleSave} className="space-y-4 max-w-3xl">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <h2 className="font-bold text-base text-blue-950">Profil Toko</h2>
        <input value={form.storeName} onChange={(e) => setForm((f) => ({ ...f, storeName: e.target.value }))} placeholder="Nama Toko" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        <input value={form.storeAddress} onChange={(e) => setForm((f) => ({ ...f, storeAddress: e.target.value }))} placeholder="Alamat Toko" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        <input value={form.storePhone} onChange={(e) => setForm((f) => ({ ...f, storePhone: e.target.value }))} placeholder="Nomor HP / WA" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
      </div>
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <h2 className="font-bold text-base text-blue-950">Pajak, Biaya Layanan & Poin</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div><label className="text-xs text-slate-500">Pajak Default (%)</label><input type="number" min="0" value={form.defaultTaxPercent || 0} onChange={(e) => setForm((f) => ({ ...f, defaultTaxPercent: Number(e.target.value) || 0 }))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" /></div>
          <div><label className="text-xs text-slate-500">Biaya Layanan Default (Rp)</label><input type="number" min="0" value={form.defaultServiceFee || 0} onChange={(e) => setForm((f) => ({ ...f, defaultServiceFee: Number(e.target.value) || 0 }))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" /></div>
          <div><label className="text-xs text-slate-500">1 Poin tiap Belanja (Rp)</label><input type="number" min="1000" value={form.pointsPerAmount || 10000} onChange={(e) => setForm((f) => ({ ...f, pointsPerAmount: Number(e.target.value) || 10000 }))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" /></div>
        </div>
      </div>
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <h2 className="font-bold text-base text-blue-950">Struk & Pembayaran</h2>
        <input value={form.receiptFooter} onChange={(e) => setForm((f) => ({ ...f, receiptFooter: e.target.value }))} placeholder="Pesan Bawah Struk" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        <input value={form.bankInfo} onChange={(e) => setForm((f) => ({ ...f, bankInfo: e.target.value }))} placeholder="Info Rekening Bank" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
      </div>
      <div className="flex flex-col sm:flex-row gap-3">
        <button type="submit" className="flex-1 py-3 rounded-xl bg-blue-900 text-white font-bold text-sm">Simpan Pengaturan</button>
        <button type="button" onClick={onResetDemo} className="px-4 py-3 rounded-xl border border-slate-300 bg-white font-semibold text-sm flex items-center justify-center gap-2"><RefreshCw className="w-4 h-4" /> Reset Data Contoh</button>
      </div>
    </form>
  );
}

// ============================================================================
// TAHAP 2 — 1. PEMBELIAN BARANG & PEMASOK
// ============================================================================
function PembelianDanPemasokPage({
  products, setProducts, suppliers, setSuppliers,
  purchases, setPurchases, debts, setDebts,
  stockHistory, setStockHistory, upsertDoc, deleteDoc, showToast,
}) {
  const [tab, setTab] = useState('pembelian');
  const [supModal, setSupModal] = useState(false);
  const [supForm, setSupForm] = useState({ name: '', phone: '', address: '', notes: '' });
  const [poModal, setPoModal] = useState(false);
  const [poSupplierId, setPoSupplierId] = useState(suppliers[0]?.id || '');
  const [poProductId, setPoProductId] = useState(products.find((p) => p.type === 'barang')?.id || '');
  const [poQty, setPoQty] = useState('10');
  const [poCost, setPoCost] = useState('');
  const [poPaymentType, setPoPaymentType] = useState('tunai');
  const [poDueDate, setPoDueDate] = useState(todayDateOnly(7));
  const [poNote, setPoNote] = useState('');

  const handleSaveSupplier = async (e) => {
    e.preventDefault();
    const s = { id: `sup-${Date.now()}`, ...supForm };
    setSuppliers((prev) => [s, ...prev]);
    setSupForm({ name: '', phone: '', address: '', notes: '' });
    setSupModal(false);
    await upsertDoc('suppliers', s, 'pemasok');
    showToast('Pemasok baru ditambahkan!');
  };

  const handleSavePurchase = async (e) => {
    e.preventDefault();
    const sup = suppliers.find((s) => s.id === poSupplierId);
    const prod = products.find((p) => p.id === poProductId);
    if (!sup || !prod) return;
    const qty = Math.max(1, Number(poQty) || 1);
    const cost = Math.max(0, Number(poCost) || prod.cost || 0);
    const total = qty * cost;
    const nowIso = new Date().toISOString();
    const po = {
      id: `PO-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`,
      date: nowIso,
      supplierId: sup.id,
      supplierName: sup.name,
      paymentType: poPaymentType,
      total,
      note: poNote.trim() || `Pembelian ${prod.name}`,
      items: [{ productId: prod.id, name: prod.name, qty, cost }],
    };

    const updatedProd = { ...prod, stock: prod.stock + qty, cost };
    const log = { id: `STK-PO-${Date.now()}`, date: nowIso, productId: prod.id, productName: prod.name, change: qty, type: 'masuk', note: `Pembelian ${po.id} (${sup.name})` };

    setPurchases((prev) => [po, ...prev]);
    setProducts((prev) => prev.map((p) => (p.id === prod.id ? updatedProd : p)));
    setStockHistory((prev) => [log, ...prev]);

    await upsertDoc('purchases', po, 'pembelian');
    await supabase.from('products').upsert(toDbProduct(updatedProd));
    await supabase.from('stock_history').insert(toDbStock(log));

    if (poPaymentType === 'tempo') {
      const debt = {
        id: `HTG-${String(Date.now()).slice(-4)}`,
        supplierId: sup.id,
        supplierName: sup.name,
        purchaseId: po.id,
        date: nowIso,
        dueDate: poDueDate,
        totalAmount: total,
        paidAmount: 0,
        note: `Tempo dari ${po.id}`,
        payments: [],
      };
      setDebts((prev) => [debt, ...prev]);
      await upsertDoc('debts', debt, 'hutang');
    }

    setPoModal(false);
    setPoNote('');
    showToast(`Pembelian disimpan! Stok ${prod.name} +${qty}.`);
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2 bg-white p-1.5 rounded-xl border border-slate-200 w-fit">
        <button onClick={() => setTab('pembelian')} className={`px-4 py-2 rounded-lg text-sm font-semibold ${tab === 'pembelian' ? 'bg-blue-900 text-white' : 'text-slate-600'}`}>Pembelian Barang</button>
        <button onClick={() => setTab('pemasok')} className={`px-4 py-2 rounded-lg text-sm font-semibold ${tab === 'pemasok' ? 'bg-blue-900 text-white' : 'text-slate-600'}`}>Data Pemasok ({suppliers.length})</button>
      </div>

      {tab === 'pembelian' ? (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-bold text-sm">Riwayat Pembelian Stok</h2>
            <button onClick={() => { setPoSupplierId(suppliers[0]?.id || ''); const fp = products.find((p) => p.type === 'barang'); setPoProductId(fp?.id || ''); setPoCost(String(fp?.cost || 0)); setPoModal(true); }} className="px-3.5 py-2 rounded-xl bg-blue-900 text-white text-xs font-semibold flex items-center gap-1.5"><Plus className="w-4 h-4" /> Catat Pembelian</button>
          </div>
          <div className="divide-y divide-slate-100">
            {purchases.map((po) => (
              <div key={po.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2"><span className="font-bold text-sm text-blue-950">{po.id}</span><span className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${po.paymentType === 'tempo' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700'}`}>{po.paymentType === 'tempo' ? 'Tempo (Hutang)' : 'Tunai / Lunas'}</span></div>
                  <div className="text-xs text-slate-500 mt-0.5">{formatTanggal(po.date)} • Pemasok: {po.supplierName}</div>
                  <div className="text-xs text-slate-600 mt-0.5">{po.items.map((i) => `${i.name} (${i.qty} x ${formatRupiah(i.cost)})`).join(', ')}</div>
                </div>
                <div className="font-bold text-base text-blue-900">{formatRupiah(po.total)}</div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-bold text-sm">Daftar Pemasok (Supplier)</h2>
            <button onClick={() => setSupModal(true)} className="px-3.5 py-2 rounded-xl bg-blue-900 text-white text-xs font-semibold flex items-center gap-1.5"><Plus className="w-4 h-4" /> Tambah Pemasok</button>
          </div>
          <div className="divide-y divide-slate-100">
            {suppliers.map((s) => {
              const totalPo = purchases.filter((p) => p.supplierId === s.id).reduce((acc, p) => acc + p.total, 0);
              return (
                <div key={s.id} className="p-4 flex items-center justify-between gap-2">
                  <div><div className="font-semibold text-sm">{s.name}</div><div className="text-xs text-slate-500">{s.phone} • {s.address}</div><div className="text-xs text-blue-700">{s.notes}</div></div>
                  <div className="flex items-center gap-2">
                    <div className="text-right"><div className="text-[11px] text-slate-500">Total Belanja</div><div className="text-sm font-bold text-blue-900">{formatRupiah(totalPo)}</div></div>
                    <button onClick={async () => { setSuppliers((p) => p.filter((x) => x.id !== s.id)); await deleteDoc('suppliers', s.id); showToast('Pemasok dihapus.'); }} className="p-2 rounded-lg bg-red-50 text-red-600"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {supModal && (
        <ModalWrapper title="Tambah Pemasok" onClose={() => setSupModal(false)}>
          <form onSubmit={handleSaveSupplier} className="space-y-3">
            <input required placeholder="Nama Pemasok *" value={supForm.name} onChange={(e) => setSupForm((f) => ({ ...f, name: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            <input required placeholder="No HP / WA *" value={supForm.phone} onChange={(e) => setSupForm((f) => ({ ...f, phone: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            <input placeholder="Alamat" value={supForm.address} onChange={(e) => setSupForm((f) => ({ ...f, address: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            <input placeholder="Catatan" value={supForm.notes} onChange={(e) => setSupForm((f) => ({ ...f, notes: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-900 text-white text-sm font-semibold">Simpan Pemasok</button>
          </form>
        </ModalWrapper>
      )}

      {poModal && (
        <ModalWrapper title="Catat Pembelian Stok" onClose={() => setPoModal(false)}>
          <form onSubmit={handleSavePurchase} className="space-y-3">
            <select value={poSupplierId} onChange={(e) => setPoSupplierId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <select value={poProductId} onChange={(e) => { setPoProductId(e.target.value); const p = products.find((x) => x.id === e.target.value); if (p) setPoCost(String(p.cost)); }} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
              {products.filter((p) => p.type === 'barang').map((p) => <option key={p.id} value={p.id}>{p.name} (Stok: {p.stock})</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" min="1" required placeholder="Jumlah" value={poQty} onChange={(e) => setPoQty(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              <input type="number" min="0" required placeholder="Harga Beli / pcs" value={poCost} onChange={(e) => setPoCost(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setPoPaymentType('tunai')} className={`py-2 rounded-xl border text-xs font-semibold ${poPaymentType === 'tunai' ? 'bg-blue-900 text-white' : 'bg-white'}`}>Tunai / Lunas</button>
              <button type="button" onClick={() => setPoPaymentType('tempo')} className={`py-2 rounded-xl border text-xs font-semibold ${poPaymentType === 'tempo' ? 'bg-amber-600 text-white' : 'bg-white'}`}>Tempo (Hutang)</button>
            </div>
            {poPaymentType === 'tempo' && (
              <div><label className="text-xs text-slate-500">Jatuh Tempo</label><input type="date" value={poDueDate} onChange={(e) => setPoDueDate(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" /></div>
            )}
            <input value={poNote} onChange={(e) => setPoNote(e.target.value)} placeholder="Catatan pembelian" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            <div className="p-3 bg-blue-50 rounded-xl flex justify-between text-sm font-bold text-blue-950"><span>Total Pembelian</span><span>{formatRupiah((Number(poQty) || 0) * (Number(poCost) || 0))}</span></div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-900 text-white text-sm font-semibold">Simpan & Tambah Stok</button>
          </form>
        </ModalWrapper>
      )}
    </div>
  );
}

// ============================================================================
// TAHAP 2 — 2. HUTANG KE PEMASOK
// ============================================================================
function HutangPage({ debts, setDebts, suppliers, upsertDoc, showToast }) {
  const [payModal, setPayModal] = useState(null);
  const [payAmt, setPayAmt] = useState('');
  const [addModal, setAddModal] = useState(false);
  const [form, setForm] = useState({ supplierId: suppliers[0]?.id || '', amount: '', dueDate: todayDateOnly(7), note: '' });

  const totalHutang = debts.reduce((s, d) => s + Math.max(0, d.totalAmount - d.paidAmount), 0);

  const handlePay = async (e) => {
    e.preventDefault();
    const amt = Math.min(Number(payAmt) || 0, payModal.totalAmount - payModal.paidAmount);
    if (amt <= 0) return;
    const updated = { ...payModal, paidAmount: payModal.paidAmount + amt, payments: [...(payModal.payments || []), { id: `DPAY-${Date.now()}`, date: new Date().toISOString(), amount: amt, note: 'Pembayaran cicilan' }] };
    setDebts((prev) => prev.map((d) => (d.id === payModal.id ? updated : d)));
    setPayModal(null);
    await upsertDoc('debts', updated, 'hutang');
    showToast(`Pembayaran hutang ${formatRupiah(amt)} dicatat!`);
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const sup = suppliers.find((s) => s.id === form.supplierId);
    if (!sup) return;
    const d = { id: `HTG-${Date.now()}`, supplierId: sup.id, supplierName: sup.name, purchaseId: 'Manual', date: new Date().toISOString(), dueDate: form.dueDate, totalAmount: Number(form.amount) || 0, paidAmount: 0, note: form.note, payments: [] };
    setDebts((prev) => [d, ...prev]);
    setAddModal(false);
    await upsertDoc('debts', d, 'hutang');
    showToast('Hutang pemasok dicatat!');
  };

  return (
    <div className="space-y-4">
      <div className="bg-blue-950 text-white rounded-2xl p-4 flex items-center justify-between">
        <div><div className="text-xs text-blue-200">Total Sisa Hutang ke Pemasok</div><div className="text-2xl font-bold mt-1">{formatRupiah(totalHutang)}</div></div>
        <button onClick={() => setAddModal(true)} className="px-3.5 py-2 rounded-xl bg-white text-blue-950 text-xs font-bold">+ Catat Hutang</button>
      </div>
      <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
        {debts.map((d) => {
          const sisa = Math.max(0, d.totalAmount - d.paidAmount);
          const lunas = sisa === 0;
          return (
            <div key={d.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2"><span className="font-bold text-sm">{d.supplierName}</span><span className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${lunas ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>{lunas ? 'Lunas' : 'Belum Lunas'}</span></div>
                <div className="text-xs text-slate-500 mt-0.5">Jatuh tempo: <strong>{d.dueDate}</strong> • {d.note}</div>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right"><div className="text-[11px] text-slate-500">Sisa</div><div className={`font-bold text-base ${lunas ? 'text-emerald-700' : 'text-red-600'}`}>{formatRupiah(sisa)}</div></div>
                {!lunas && <button onClick={() => { setPayModal(d); setPayAmt(String(sisa)); }} className="px-3.5 py-2 rounded-xl bg-blue-900 text-white text-xs font-semibold">Bayar</button>}
              </div>
            </div>
          );
        })}
      </div>
      {payModal && (
        <ModalWrapper title={`Bayar Hutang: ${payModal.supplierName}`} onClose={() => setPayModal(null)}>
          <form onSubmit={handlePay} className="space-y-3">
            <input type="number" min="1" required value={payAmt} onChange={(e) => setPayAmt(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-900 text-white text-sm font-semibold">Simpan Pembayaran</button>
          </form>
        </ModalWrapper>
      )}
      {addModal && (
        <ModalWrapper title="Catat Hutang Pemasok" onClose={() => setAddModal(false)}>
          <form onSubmit={handleAdd} className="space-y-3">
            <select value={form.supplierId} onChange={(e) => setForm((f) => ({ ...f, supplierId: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <input type="number" required placeholder="Nominal Hutang (Rp)" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            <input type="date" value={form.dueDate} onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            <input placeholder="Catatan" value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-900 text-white text-sm font-semibold">Simpan</button>
          </form>
        </ModalWrapper>
      )}
    </div>
  );
}

// ============================================================================
// TAHAP 2 — 3. STOK OPNAME
// ============================================================================
function StokOpnamePage({ products, setProducts, opnames, setOpnames, stockHistory, setStockHistory, user, upsertDoc, showToast }) {
  const barangList = products.filter((p) => p.type === 'barang');
  const [physical, setPhysical] = useState({});

  const handleApplyOpname = async () => {
    const diffs = barangList
      .map((p) => {
        const raw = physical[p.id];
        if (raw === undefined || raw === '') return null;
        const fisik = Math.max(0, Number(raw));
        const diff = fisik - p.stock;
        return { product: p, sistem: p.stock, fisik, diff };
      })
      .filter((x) => x && x.diff !== 0);

    if (diffs.length === 0) {
      showToast('Tidak ada selisih stok fisik untuk disesuaikan.', 'error');
      return;
    }

    const nowIso = new Date().toISOString();
    const record = {
      id: `OPN-${String(Date.now()).slice(-4)}`,
      date: nowIso,
      by: user.name,
      items: diffs.map((d) => ({ productId: d.product.id, name: d.product.name, sistem: d.sistem, fisik: d.fisik, diff: d.diff })),
    };

    const updatedProds = diffs.map((d) => ({ ...d.product, stock: d.fisik }));
    const logs = diffs.map((d) => ({ id: `STK-OPN-${Date.now()}-${d.product.id}`, date: nowIso, productId: d.product.id, productName: d.product.name, change: d.diff, type: d.diff >= 0 ? 'masuk' : 'keluar', note: `Stok Opname ${record.id}` }));

    setProducts((prev) => prev.map((p) => updatedProds.find((u) => u.id === p.id) || p));
    setStockHistory((prev) => [...logs, ...prev]);
    setOpnames((prev) => [record, ...prev]);
    setPhysical({});

    await upsertDoc('stock_opnames', record, 'opname');
    await supabase.from('products').upsert(updatedProds.map(toDbProduct));
    await supabase.from('stock_history').insert(logs.map(toDbStock));
    showToast(`Stok opname selesai! ${diffs.length} produk disesuaikan.`);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div><h2 className="font-bold text-sm">Hitung Stok Fisik (Stok Opname)</h2><p className="text-xs text-slate-500">Isi jumlah fisik di toko untuk melihat selisih otomatis.</p></div>
          <button onClick={handleApplyOpname} className="px-4 py-2 rounded-xl bg-blue-900 text-white text-xs font-semibold">Terapkan Penyesuaian</button>
        </div>
        <div className="divide-y divide-slate-100">
          {barangList.map((p) => {
            const val = physical[p.id] ?? '';
            const diff = val === '' ? null : Number(val) - p.stock;
            return (
              <div key={p.id} className="p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-semibold text-sm truncate">{p.name}</div>
                  <div className="text-xs text-slate-500">Stok sistem: <strong>{p.stock} {p.unit}</strong></div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <input type="number" min="0" placeholder={String(p.stock)} value={val} onChange={(e) => setPhysical((prev) => ({ ...prev, [p.id]: e.target.value }))} className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm text-center font-bold" />
                  {diff !== null && (
                    <span className={`text-xs font-bold px-2 py-1 rounded-lg ${diff === 0 ? 'bg-slate-100 text-slate-600' : diff > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                      {diff > 0 ? `+${diff}` : diff}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {opnames.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
          <h3 className="font-bold text-sm">Riwayat Stok Opname</h3>
          {opnames.map((o) => (
            <div key={o.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div className="font-bold text-blue-950">{o.id} • {formatTanggal(o.date)} • Oleh: {o.by}</div>
              <div className="text-slate-600 mt-1">{o.items.map((i) => `${i.name} (${i.sistem}→${i.fisik})`).join(', ')}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// TAHAP 2 — 4. PEMASARAN (KODE PROMO & BROADCAST WA)
// ============================================================================
function PemasaranPage({ promos, setPromos, customers, settings, upsertDoc, deleteDoc, showToast }) {
  const [form, setForm] = useState({ code: '', type: 'percent', value: '10', minPurchase: '0', description: '' });
  const [broadcastMsg, setBroadcastMsg] = useState(`Halo kak! Promo spesial di *${settings.storeName}* minggu ini. Pakai kode *HEMAT10* untuk diskon 10%!`);

  const handleAddPromo = async (e) => {
    e.preventDefault();
    const p = { id: `prm-${Date.now()}`, code: form.code.trim().toUpperCase(), type: form.type, value: Number(form.value) || 0, minPurchase: Number(form.minPurchase) || 0, active: true, description: form.description.trim() };
    setPromos((prev) => [p, ...prev]);
    setForm({ code: '', type: 'percent', value: '10', minPurchase: '0', description: '' });
    await upsertDoc('promos', p, 'promo');
    showToast(`Kode promo ${p.code} ditambahkan!`);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <h2 className="font-bold text-sm flex items-center gap-2"><Tag className="w-4 h-4 text-blue-900" /> Kode Promo Kasir</h2>
        <form onSubmit={handleAddPromo} className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          <input required placeholder="KODE (cth: DISKON)" value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-300 text-xs uppercase" />
          <select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
            <option value="percent">Persen (%)</option><option value="nominal">Nominal (Rp)</option>
          </select>
          <input type="number" required placeholder="Nilai" value={form.value} onChange={(e) => setForm((f) => ({ ...f, value: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-300 text-xs" />
          <input type="number" placeholder="Min. Belanja" value={form.minPurchase} onChange={(e) => setForm((f) => ({ ...f, minPurchase: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-300 text-xs" />
          <button type="submit" className="col-span-2 sm:col-span-1 py-2 rounded-xl bg-blue-900 text-white text-xs font-semibold">+ Tambah</button>
        </form>
        <div className="divide-y divide-slate-100">
          {promos.map((p) => (
            <div key={p.id} className="py-2.5 flex items-center justify-between text-sm">
              <div><span className="font-bold text-blue-900">{p.code}</span> <span className="text-xs text-slate-500">({p.type === 'percent' ? `${p.value}%` : formatRupiah(p.value)}, min. {formatRupiah(p.minPurchase)})</span></div>
              <button onClick={async () => { setPromos((prev) => prev.filter((x) => x.id !== p.id)); await deleteDoc('promos', p.id); showToast('Promo dihapus.'); }} className="text-xs text-red-600 font-semibold">Hapus</button>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <h2 className="font-bold text-sm flex items-center gap-2"><MessageCircle className="w-4 h-4 text-emerald-600" /> Broadcast Promo via WhatsApp</h2>
        <textarea rows={3} value={broadcastMsg} onChange={(e) => setBroadcastMsg(e.target.value)} className="w-full p-3 rounded-xl border border-slate-300 text-sm" />
        <div className="divide-y divide-slate-100">
          {customers.map((c) => {
            const waPhone = (c.phone || '').replace(/\D/g, '').replace(/^0/, '62');
            return (
              <div key={c.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                <div><div className="font-semibold">{c.name}</div><div className="text-xs text-slate-500">{c.phone} • {c.points || 0} poin</div></div>
                <button onClick={() => window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(broadcastMsg)}`, '_blank', 'noopener,noreferrer')} className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1">
                  <MessageCircle className="w-3.5 h-3.5" /> Kirim WA
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// TAHAP 2 — 5. KEUANGAN (ARUS KAS & LABA RUGI SEDERHANA)
// ============================================================================
function KeuanganPage({ transactions, purchases, financeEntries, setFinanceEntries, upsertDoc, deleteDoc, showToast }) {
  const [form, setForm] = useState({ type: 'pengeluaran', category: 'Operasional', amount: '', note: '' });

  const totalPenjualan = transactions.filter((t) => t.status !== 'batal').reduce((s, t) => s + t.total, 0);
  const totalHpp = transactions.filter((t) => t.status !== 'batal').reduce((s, t) => s + (t.totalCost || 0), 0);
  const totalPembelian = purchases.reduce((s, p) => s + p.total, 0);
  const pemasukanLain = financeEntries.filter((f) => f.type === 'pemasukan').reduce((s, f) => s + Number(f.amount), 0);
  const pengeluaranLain = financeEntries.filter((f) => f.type === 'pengeluaran').reduce((s, f) => s + Number(f.amount), 0);

  const arusKas = totalPenjualan + pemasukanLain - totalPembelian - pengeluaranLain;
  const labaBersih = totalPenjualan - totalHpp + pemasukanLain - pengeluaranLain;

  const handleAdd = async (e) => {
    e.preventDefault();
    const entry = { id: `FIN-${Date.now()}`, date: new Date().toISOString(), type: form.type, category: form.category, amount: Number(form.amount) || 0, note: form.note.trim() || form.category };
    setFinanceEntries((prev) => [entry, ...prev]);
    setForm({ type: 'pengeluaran', category: 'Operasional', amount: '', note: '' });
    await upsertDoc('finance_entries', entry, 'keuangan');
    showToast('Catatan keuangan disimpan!');
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-blue-950 text-white rounded-2xl p-4"><div className="text-xs text-blue-200">Laba Bersih Estimasi</div><div className="text-lg font-bold mt-1">{formatRupiah(labaBersih)}</div></div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4"><div className="text-xs text-slate-500">Arus Kas Bersih</div><div className={`text-lg font-bold mt-1 ${arusKas >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>{formatRupiah(arusKas)}</div></div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4"><div className="text-xs text-slate-500">Total Pemasukan</div><div className="text-lg font-bold text-blue-900 mt-1">{formatRupiah(totalPenjualan + pemasukanLain)}</div></div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4"><div className="text-xs text-slate-500">Total Pengeluaran</div><div className="text-lg font-bold text-red-600 mt-1">{formatRupiah(totalPembelian + pengeluaranLain)}</div></div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <h2 className="font-bold text-sm">Catat Pemasukan / Pengeluaran Operasional</h2>
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
            <option value="pengeluaran">Pengeluaran</option><option value="pemasukan">Pemasukan Lain</option>
          </select>
          <input type="number" required placeholder="Nominal (Rp)" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          <input required placeholder="Keterangan (mis: Listrik)" value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          <button type="submit" className="py-2 rounded-xl bg-blue-900 text-white text-sm font-semibold">+ Catat</button>
        </form>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
        {financeEntries.map((f) => (
          <div key={f.id} className="p-3.5 flex items-center justify-between gap-2 text-sm">
            <div className="flex items-center gap-2.5">
              {f.type === 'pemasukan' ? <TrendingUp className="w-4 h-4 text-emerald-600" /> : <TrendingDown className="w-4 h-4 text-red-600" />}
              <div><div className="font-semibold">{f.note}</div><div className="text-xs text-slate-500">{formatTanggal(f.date)} • {f.category}</div></div>
            </div>
            <div className="flex items-center gap-2">
              <span className={`font-bold ${f.type === 'pemasukan' ? 'text-emerald-700' : 'text-red-600'}`}>{f.type === 'pemasukan' ? '+' : '-'}{formatRupiah(f.amount)}</span>
              <button onClick={async () => { setFinanceEntries((p) => p.filter((x) => x.id !== f.id)); await deleteDoc('finance_entries', f.id); }} className="text-slate-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// TAHAP 2 — 6. MANAJEMEN STAFF
// ============================================================================
function StaffPage({ staffList, setStaffList, upsertDoc, deleteDoc, showToast }) {
  const [form, setForm] = useState({ name: '', email: '', role: 'kasir' });
  const handleAdd = async (e) => {
    e.preventDefault();
    const s = {
      id: `stf-${Date.now()}`,
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      role: form.role,
      active: true,
      permissions: form.role === 'pemilik'
        ? { laporan: true, stok: true, refund: true, keuangan: true, pengaturan: true, staff: true }
        : { laporan: false, stok: true, refund: false, keuangan: false, pengaturan: false, staff: false },
    };
    setStaffList((prev) => [...prev, s]);
    setForm({ name: '', email: '', role: 'kasir' });
    await upsertDoc('staff', s, 'staff');
    showToast('Karyawan baru ditambahkan!');
  };

  const togglePerm = async (staff, key) => {
    const updated = { ...staff, permissions: { ...staff.permissions, [key]: !staff.permissions?.[key] } };
    setStaffList((prev) => prev.map((s) => (s.id === staff.id ? updated : s)));
    await upsertDoc('staff', updated, 'hak akses');
    showToast('Hak akses diperbarui!');
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <h2 className="font-bold text-sm">Tambah Karyawan / Staff</h2>
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <input required placeholder="Nama Karyawan" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          <input required type="email" placeholder="Email Login" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          <select value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
            <option value="kasir">Kasir</option><option value="pemilik">Pemilik / Admin</option>
          </select>
          <button type="submit" className="py-2 rounded-xl bg-blue-900 text-white text-sm font-semibold">+ Tambah</button>
        </form>
      </div>
      <div className="space-y-3">
        {staffList.map((s) => (
          <div key={s.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div><div className="font-bold text-sm">{s.name} <span className="text-[11px] bg-blue-100 text-blue-900 px-2 py-0.5 rounded-full ml-1 capitalize">{s.role}</span></div><div className="text-xs text-slate-500">{s.email}</div></div>
              {staffList.length > 1 && <button onClick={async () => { setStaffList((p) => p.filter((x) => x.id !== s.id)); await deleteDoc('staff', s.id); showToast('Staff dihapus.'); }} className="p-2 rounded-lg bg-red-50 text-red-600"><Trash2 className="w-4 h-4" /></button>}
            </div>
            <div className="flex flex-wrap gap-2">
              {['laporan', 'stok', 'refund', 'keuangan', 'pengaturan'].map((k) => (
                <label key={k} className="flex items-center gap-1.5 text-xs bg-slate-50 border border-slate-200 px-2.5 py-1.5 rounded-lg capitalize cursor-pointer">
                  <input type="checkbox" checked={Boolean(s.permissions?.[k])} onChange={() => togglePerm(s, k)} /> {k}
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// TAHAP 2 — 7. SHIFT KASIR
// ============================================================================
function ShiftPage({ shifts, setShifts, transactions, user, upsertDoc, showToast }) {
  const activeShift = shifts.find((s) => s.status === 'buka') || null;
  const [openingCash, setOpeningCash] = useState('200000');
  const [closingCash, setClosingCash] = useState('');

  const cashSalesDuringShift = useMemo(() => {
    if (!activeShift) return 0;
    const start = new Date(activeShift.openedAt).getTime();
    return transactions
      .filter((t) => t.status !== 'batal' && t.paymentMethod === 'tunai' && new Date(t.date).getTime() >= start)
      .reduce((s, t) => s + t.total, 0);
  }, [activeShift, transactions]);

  const expectedCash = activeShift ? Number(activeShift.openingCash) + cashSalesDuringShift : 0;

  const handleOpenShift = async (e) => {
    e.preventDefault();
    const sh = { id: `SHF-${Date.now()}`, cashier: user.name, openedAt: new Date().toISOString(), closedAt: null, openingCash: Number(openingCash) || 0, closingCash: 0, cashSales: 0, diff: 0, status: 'buka' };
    setShifts((prev) => [sh, ...prev]);
    await upsertDoc('shifts', sh, 'shift');
    showToast('Shift kasir dibuka!');
  };

  const handleCloseShift = async (e) => {
    e.preventDefault();
    const actual = Number(closingCash) || 0;
    const updated = { ...activeShift, closedAt: new Date().toISOString(), closingCash: actual, cashSales: cashSalesDuringShift, expectedCash, diff: actual - expectedCash, status: 'tutup' };
    setShifts((prev) => prev.map((s) => (s.id === activeShift.id ? updated : s)));
    setClosingCash('');
    await upsertDoc('shifts', updated, 'tutup shift');
    showToast('Shift ditutup & direkap!');
  };

  return (
    <div className="space-y-4">
      {!activeShift ? (
        <form onSubmit={handleOpenShift} className="bg-white rounded-2xl border border-slate-200 p-5 max-w-md space-y-3">
          <h2 className="font-bold text-base text-blue-950">Buka Shift Kasir Baru</h2>
          <div><label className="block text-xs font-semibold text-slate-600 mb-1">Kas Awal Laci (Rp)</label><input type="number" min="0" required value={openingCash} onChange={(e) => setOpeningCash(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-base font-bold" /></div>
          <button type="submit" className="w-full py-3 rounded-xl bg-blue-900 text-white font-bold text-sm">Buka Shift Sekarang</button>
        </form>
      ) : (
        <form onSubmit={handleCloseShift} className="bg-white rounded-2xl border border-blue-200 p-5 max-w-md space-y-3">
          <div className="flex items-center justify-between"><h2 className="font-bold text-base text-blue-950">Shift Sedang Aktif</h2><span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-semibold">Buka</span></div>
          <div className="text-xs text-slate-500">Kasir: {activeShift.cashier} • Mulai: {formatTanggal(activeShift.openedAt)}</div>
          <div className="bg-blue-50 rounded-xl p-3 text-sm space-y-1">
            <div className="flex justify-between"><span>Kas Awal</span><strong>{formatRupiah(activeShift.openingCash)}</strong></div>
            <div className="flex justify-between"><span>Penjualan Tunai Shift</span><strong>{formatRupiah(cashSalesDuringShift)}</strong></div>
            <div className="flex justify-between border-t border-blue-200 pt-1 text-blue-950"><span>Kas Sistem Seharusnya</span><strong>{formatRupiah(expectedCash)}</strong></div>
          </div>
          <div><label className="block text-xs font-semibold text-slate-600 mb-1">Kas Akhir Fisik di Laci (Rp)</label><input type="number" min="0" required value={closingCash} onChange={(e) => setClosingCash(e.target.value)} placeholder={String(expectedCash)} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-base font-bold" /></div>
          {closingCash !== '' && (
            <div className={`text-xs font-bold p-2 rounded-lg text-center ${Number(closingCash) - expectedCash === 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
              Selisih Kas: {formatRupiah(Number(closingCash) - expectedCash)}
            </div>
          )}
          <button type="submit" className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm">Tutup Shift & Rekap</button>
        </form>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
        <h3 className="font-bold text-sm">Riwayat Shift</h3>
        {shifts.length === 0 ? <p className="text-xs text-slate-500">Belum ada riwayat shift.</p> : shifts.map((s) => (
          <div key={s.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex justify-between gap-2">
            <div><div className="font-bold">{s.cashier} ({s.status})</div><div className="text-slate-500">{formatTanggal(s.openedAt)} {s.closedAt ? `→ ${formatTanggal(s.closedAt)}` : ''}</div></div>
            <div className="text-right"><div>Awal: {formatRupiah(s.openingCash)}</div>{s.status === 'tutup' && <div className={s.diff === 0 ? 'text-emerald-700 font-bold' : 'text-red-600 font-bold'}>Selisih: {formatRupiah(s.diff)}</div>}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// TAHAP 3 — PLACEHOLDER
// ============================================================================
function ComingSoonPage({ title, onBackToKasir }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center max-w-lg mx-auto my-6 space-y-4">
      <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-900 flex items-center justify-center mx-auto"><Layers className="w-7 h-7" /></div>
      <h2 className="text-xl font-bold text-blue-950">{title}</h2>
      <p className="text-sm text-slate-600">Menu <strong>{title}</strong> dijadwalkan untuk Tahap 3. Seluruh fitur Tahap 1 & Tahap 2 sudah aktif penuh tanpa paywall!</p>
      <button onClick={onBackToKasir} className="px-5 py-2.5 rounded-xl bg-blue-900 text-white text-sm font-semibold">Kembali ke Layar Kasir</button>
    </div>
  );
}

function ModalWrapper({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between bg-blue-950 text-white">
          <h3 className="font-bold text-sm">{title}</h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-blue-900"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-4 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}