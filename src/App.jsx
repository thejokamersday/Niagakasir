import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Menu, X, ShoppingCart, Package, Users, BookOpen, BarChart3, Settings,
  Smartphone, Wallet, Share2, Store, HelpCircle, LogOut, Plus, Minus,
  Trash2, Search, Camera, CheckCircle2, AlertTriangle, Printer, MessageCircle,
  Edit3, RefreshCw, Download, FileText, CreditCard, Banknote, QrCode, Clock,
  Shield, Layers, History, Copy, Check, RotateCcw, Eye, Bluetooth, Wifi, WifiOff,
  Truck, ClipboardCheck, Tag, Megaphone, TrendingUp, TrendingDown, Percent,
  ChevronDown, ChevronUp, ExternalLink, Send, Gift, Mail, Phone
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
  ewallets: {
    qris: { active: true, merchantName: 'Toko Berkah Niaga', nmid: 'ID1020304050607', mdrPercent: 0.7, qrImage: '' },
    gopay: { active: true, merchantName: 'Toko Berkah Niaga', account: '0812-9000-1122', mdrPercent: 0.7 },
    ovo: { active: false, merchantName: 'Toko Berkah Niaga', account: '0812-9000-1122', mdrPercent: 0.7 },
    dana: { active: true, merchantName: 'Toko Berkah Niaga', account: '0812-9000-1122', mdrPercent: 0 },
    shopeepay: { active: false, merchantName: 'Toko Berkah Niaga', account: '0812-9000-1122', mdrPercent: 0.7 },
    linkaja: { active: false, merchantName: 'Toko Berkah Niaga', account: '0812-9000-1122', mdrPercent: 0 },
  },
  onlineStore: {
    isOpen: true,
    slug: 'toko-berkah-niaga',
    bio: 'Menyediakan makanan, minuman segar, sembako & layanan harian dengan harga ramah.',
    openHours: '08.00 - 21.00 WIB',
    flatShipping: 5000,
    greeting: 'Halo Kak, saya mau pesan dari katalog online Toko Berkah Niaga:',
    hiddenProductIds: [],
  },
  referralCode: 'NIAGA-BERKAH',
  referralBonus: 25000,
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

// --- DATA CONTOH TAHAP 3 ---
const INITIAL_PPOB = [
  {
    id: 'PPOB-2026-001',
    date: todayISO(-1, 15),
    category: 'Pulsa',
    product: 'Pulsa Telkomsel 25.000',
    targetNumber: '081234567890',
    cost: 24800,
    price: 27000,
    paymentMethod: 'tunai',
    status: 'sukses',
    sn: 'SN8923410023',
    note: 'Transaksi cepat',
  },
  {
    id: 'PPOB-2026-002',
    date: todayISO(0, 10),
    category: 'Token PLN',
    product: 'Token PLN 50.000',
    targetNumber: '521098765432',
    cost: 49900,
    price: 52500,
    paymentMethod: 'qris',
    status: 'sukses',
    sn: '4491-2201-8834-1102',
    note: 'Pelanggan tetap',
  },
];

const INITIAL_ONLINE_ORDERS = [
  {
    id: 'ORD-2026-001',
    date: todayISO(0, 11),
    customerName: 'Rina Wijaya',
    phone: '081355667788',
    address: 'Jl. Melati No. 12, Bandung',
    items: [
      { id: 'prd-1', name: 'Kopi Susu Gula Aren', qty: 2, price: 15000 },
      { id: 'prd-3', name: 'Roti Bakar Cokelat Keju', qty: 1, price: 18000 },
    ],
    shippingFee: 5000,
    total: 53000,
    status: 'baru',
    note: 'Es kopi jangan terlalu manis ya',
  },
];

const INITIAL_REFERRALS = [
  {
    id: 'REF-001',
    date: todayISO(-5, 14),
    friendName: 'Warung Maju Bersama',
    phone: '081299887766',
    bonus: 25000,
    status: 'berhasil',
    note: 'Sudah aktif berjualan',
  },
  {
    id: 'REF-002',
    date: todayISO(-1, 16),
    friendName: 'Kedai Kopi Senja',
    phone: '085611223344',
    bonus: 25000,
    status: 'menunggu',
    note: 'Menunggu transaksi pertama',
  },
];

const INITIAL_TICKETS = [
  {
    id: 'TKT-001',
    date: todayISO(-2, 9),
    category: 'Penggunaan',
    subject: 'Cara menampilkan logo di struk',
    message: 'Apakah logo toko bisa otomatis muncul saat cetak struk 58mm?',
    contact: '0812-9000-1122',
    status: 'selesai',
  },
];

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

  // Tahap 3 states
  const [ppobList, setPpobList] = useState(saved?.ppobList || INITIAL_PPOB);
  const [onlineOrders, setOnlineOrders] = useState(saved?.onlineOrders || INITIAL_ONLINE_ORDERS);
  const [referrals, setReferrals] = useState(saved?.referrals || INITIAL_REFERRALS);
  const [supportTickets, setSupportTickets] = useState(saved?.supportTickets || INITIAL_TICKETS);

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
          ppobList, onlineOrders, referrals, supportTickets,
        })
      );
    } catch (e) {}
  }, [user, categories, products, customers, transactions, kasbons, stockHistory, settings, suppliers, purchases, debts, opnames, promos, financeEntries, staffList, shifts, ppobList, onlineOrders, referrals, supportTickets]);

  const seedStage2Safe = useCallback(async () => {
    try {
      await Promise.all([
        supabase.from('suppliers').upsert(INITIAL_SUPPLIERS.map(toDoc)),
        supabase.from('purchases').upsert(INITIAL_PURCHASES.map(toDoc)),
        supabase.from('debts').upsert(INITIAL_DEBTS.map(toDoc)),
        supabase.from('promos').upsert(INITIAL_PROMOS.map(toDoc)),
        supabase.from('finance_entries').upsert(INITIAL_FINANCE.map(toDoc)),
        supabase.from('staff').upsert(INITIAL_STAFF.map(toDoc)),
        supabase.from('ppob_transactions').upsert(INITIAL_PPOB.map(toDoc)),
        supabase.from('online_orders').upsert(INITIAL_ONLINE_ORDERS.map(toDoc)),
        supabase.from('referrals').upsert(INITIAL_REFERRALS.map(toDoc)),
        supabase.from('support_tickets').upsert(INITIAL_TICKETS.map(toDoc)),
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
      ['ppob_transactions', setPpobList],
      ['online_orders', setOnlineOrders],
      ['referrals', setReferrals],
      ['support_tickets', setSupportTickets],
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
      'ppob_transactions', 'online_orders', 'referrals', 'support_tickets',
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
    setPpobList(INITIAL_PPOB);
    setOnlineOrders(INITIAL_ONLINE_ORDERS);
    setReferrals(INITIAL_REFERRALS);
    setSupportTickets(INITIAL_TICKETS);
    try {
      await seedSupabaseData();
      showToast('Data contoh Tahap 1, 2 & 3 dikembalikan & tersinkron!');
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
        { id: 'ppob', label: 'PPOB', icon: Smartphone },
        { id: 'ewallet', label: 'Integrasi E-Wallet', icon: QrCode },
        { id: 'tokoonline', label: 'Toko Online Saya', icon: Store },
        { id: 'referral', label: 'Referral', icon: Share2 },
        { id: 'bantuan', label: 'Kontak & Bantuan', icon: HelpCircle },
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

        {activePage === 'ppob' && (
          <PpobPage
            ppobList={ppobList}
            setPpobList={setPpobList}
            settings={settings}
            upsertDoc={upsertDoc}
            deleteDoc={deleteDoc}
            showToast={showToast}
          />
        )}

        {activePage === 'ewallet' && (
          <EwalletIntegrationPage
            settings={settings}
            setSettings={setSettings}
            saveSettingsToDb={async (next) => {
              setSettings(next);
              try {
                const { error } = await supabase.from('settings').upsert({ id: 1, data: next });
                if (error) dbError(error, 'pengaturan e-wallet');
                else showToast('Pengaturan E-Wallet disimpan & tersinkron!');
              } catch (e) {
                dbError(e, 'pengaturan e-wallet');
              }
            }}
            showToast={showToast}
          />
        )}

        {activePage === 'tokoonline' && (
          <OnlineStorePage
            products={products}
            categories={categories}
            onlineOrders={onlineOrders}
            setOnlineOrders={setOnlineOrders}
            settings={settings}
            saveSettingsToDb={async (next) => {
              setSettings(next);
              try {
                const { error } = await supabase.from('settings').upsert({ id: 1, data: next });
                if (error) dbError(error, 'pengaturan toko online');
                else showToast('Pengaturan Toko Online disimpan & tersinkron!');
              } catch (e) {
                dbError(e, 'pengaturan toko online');
              }
            }}
            upsertDoc={upsertDoc}
            deleteDoc={deleteDoc}
            showToast={showToast}
          />
        )}

        {activePage === 'referral' && (
          <ReferralPage
            referrals={referrals}
            setReferrals={setReferrals}
            settings={settings}
            saveSettingsToDb={async (next) => {
              setSettings(next);
              try {
                const { error } = await supabase.from('settings').upsert({ id: 1, data: next });
                if (error) dbError(error, 'kode referral');
                else showToast('Kode Referral diperbarui!');
              } catch (e) {
                dbError(e, 'kode referral');
              }
            }}
            upsertDoc={upsertDoc}
            deleteDoc={deleteDoc}
            showToast={showToast}
          />
        )}

        {activePage === 'bantuan' && (
          <SupportPage
            tickets={supportTickets}
            setTickets={setSupportTickets}
            syncStatus={syncStatus}
            productsCount={products.length}
            transactionsCount={transactions.length}
            settings={settings}
            upsertDoc={upsertDoc}
            deleteDoc={deleteDoc}
            showToast={showToast}
          />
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
// TAHAP 3 — PPOB, INTEGRASI E-WALLET, TOKO ONLINE, REFERRAL, KONTAK & BANTUAN
// ============================================================================

const PPOB_CATEGORIES = ['Pulsa', 'Paket Data', 'Token PLN', 'BPJS', 'PDAM', 'E-Money'];

const PPOB_PRESETS = {
  Pulsa: [
    { label: 'Pulsa 10.000', cost: 10200, price: 12000 },
    { label: 'Pulsa 25.000', cost: 24800, price: 27000 },
    { label: 'Pulsa 50.000', cost: 49500, price: 52000 },
    { label: 'Pulsa 100.000', cost: 98500, price: 102000 },
  ],
  'Paket Data': [
    { label: 'Kuota 5GB / 30hr', cost: 28000, price: 32000 },
    { label: 'Kuota 15GB / 30hr', cost: 52000, price: 58000 },
    { label: 'Kuota 30GB / 30hr', cost: 78000, price: 85000 },
  ],
  'Token PLN': [
    { label: 'Token PLN 20.000', cost: 20100, price: 22500 },
    { label: 'Token PLN 50.000', cost: 49900, price: 52500 },
    { label: 'Token PLN 100.000', cost: 99800, price: 102500 },
  ],
  BPJS: [
    { label: 'Iuran BPJS Kelas 3', cost: 35000, price: 37500 },
    { label: 'Iuran BPJS Kelas 2', cost: 100000, price: 102500 },
    { label: 'Iuran BPJS Kelas 1', cost: 150000, price: 152500 },
  ],
  PDAM: [
    { label: 'Tagihan Air PDAM', cost: 65000, price: 68000 },
  ],
  'E-Money': [
    { label: 'Top-up DANA/GoPay/OVO 50.000', cost: 50500, price: 52500 },
    { label: 'Top-up DANA/GoPay/OVO 100.000', cost: 100500, price: 102500 },
  ],
};

function PpobPage({ ppobList, setPpobList, settings, upsertDoc, deleteDoc, showToast }) {
  const [filterCat, setFilterCat] = useState('Semua');
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    category: 'Pulsa',
    product: 'Pulsa 25.000',
    targetNumber: '',
    cost: 24800,
    price: 27000,
    paymentMethod: 'tunai',
    sn: '',
    note: '',
  });

  const filtered = useMemo(() => {
    return ppobList
      .filter((item) => filterCat === 'Semua' || item.category === filterCat)
      .filter((item) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          (item.targetNumber || '').toLowerCase().includes(q) ||
          (item.product || '').toLowerCase().includes(q) ||
          (item.id || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [ppobList, filterCat, search]);

  const totalOmzet = ppobList.reduce((acc, i) => acc + (Number(i.price) || 0), 0);
  const totalProfit = ppobList.reduce((acc, i) => acc + ((Number(i.price) || 0) - (Number(i.cost) || 0)), 0);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.targetNumber.trim()) {
      showToast('Nomor tujuan / ID pelanggan wajib diisi.', 'error');
      return;
    }
    const newTx = {
      id: `PPOB-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`,
      date: new Date().toISOString(),
      category: form.category,
      product: form.product.trim() || form.category,
      targetNumber: form.targetNumber.trim(),
      cost: Number(form.cost) || 0,
      price: Number(form.price) || 0,
      paymentMethod: form.paymentMethod,
      status: 'sukses',
      sn: form.sn.trim() || `SN${String(Date.now()).slice(-8)}`,
      note: form.note.trim(),
    };
    setPpobList((prev) => [newTx, ...prev]);
    await upsertDoc('ppob_transactions', newTx, 'transaksi PPOB');
    setShowModal(false);
    setForm({ ...form, targetNumber: '', sn: '', note: '' });
    showToast('Transaksi PPOB berhasil dicatat & tersinkron!');
  };

  const handleDelete = async (id) => {
    if (!confirm('Hapus riwayat transaksi PPOB ini?')) return;
    setPpobList((prev) => prev.filter((x) => x.id !== id));
    await deleteDoc('ppob_transactions', id);
    showToast('Transaksi PPOB dihapus.');
  };

  const shareWA = (item) => {
    const msg = `*STRUK PPOB - ${settings.storeName}*\nNo: ${item.id}\nProduk: ${item.product}\nTujuan: ${item.targetNumber}\nTotal: ${formatRupiah(item.price)}\nSN/Ref: ${item.sn || '-'}\nStatus: BERHASIL\n\nTerima kasih!`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500 font-medium">Total Transaksi PPOB</p>
          <p className="text-2xl font-bold text-blue-950 mt-1">{ppobList.length}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500 font-medium">Omzet PPOB</p>
          <p className="text-2xl font-bold text-blue-900 mt-1">{formatRupiah(totalOmzet)}</p>
        </div>
        <div className="bg-white rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
          <p className="text-xs text-emerald-700 font-medium">Total Margin / Laba</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{formatRupiah(totalProfit)}</p>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-3.5 text-xs text-blue-900 flex items-start gap-2.5">
        <Smartphone className="w-4 h-4 shrink-0 mt-0.5 text-blue-800" />
        <p>
          Mode kasir PPOB siap mencatat <strong>Pulsa, Paket Data, Token PLN, BPJS, PDAM, dan E-Money</strong> lengkap dengan margin otomatis & struk WhatsApp. Sambungan ke server aggregator otomatis (misalnya Digiflazz) bisa ditambahkan nanti saat Anda sudah memiliki akun API.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nomor HP, ID pelanggan, atau produk..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-900/20"
            />
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-sm font-semibold flex items-center justify-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" /> Transaksi PPOB Baru
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['Semua', ...PPOB_CATEGORIES].map((cat) => (
            <button
              key={cat}
              onClick={() => setFilterCat(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                filterCat === cat
                  ? 'bg-blue-900 text-white border-blue-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="divide-y divide-slate-100">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">Belum ada transaksi PPOB.</p>
          ) : (
            filtered.map((item) => {
              const profit = (Number(item.price) || 0) - (Number(item.cost) || 0);
              return (
                <div key={item.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-900 text-[11px] font-bold">{item.category}</span>
                      <span className="font-semibold text-sm text-slate-900">{item.product}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Tujuan: <strong>{item.targetNumber}</strong> • {formatTanggal(item.date)} • SN: {item.sn || '-'}
                    </p>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-3">
                    <div className="text-left sm:text-right">
                      <p className="font-bold text-sm text-blue-950">{formatRupiah(item.price)}</p>
                      <p className="text-[11px] text-emerald-700 font-medium">Laba {formatRupiah(profit)}</p>
                    </div>
                    <button
                      onClick={() => shareWA(item)}
                      title="Kirim struk WA"
                      className="p-2 rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      title="Hapus"
                      className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {showModal && (
        <ModalWrapper title="Catat Transaksi PPOB" onClose={() => setShowModal(false)}>
          <form onSubmit={handleSave} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
              <select
                value={form.category}
                onChange={(e) => {
                  const cat = e.target.value;
                  const preset = PPOB_PRESETS[cat]?.[0];
                  setForm({
                    ...form,
                    category: cat,
                    product: preset?.label || cat,
                    cost: preset?.cost || 0,
                    price: preset?.price || 0,
                  });
                }}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              >
                {PPOB_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            {PPOB_PRESETS[form.category] && (
              <div>
                <p className="text-[11px] text-slate-500 mb-1">Pilih Cepat:</p>
                <div className="flex flex-wrap gap-1.5">
                  {PPOB_PRESETS[form.category].map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => setForm({ ...form, product: p.label, cost: p.cost, price: p.price })}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 text-xs font-medium text-slate-700 border border-slate-200"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Produk / Nominal</label>
              <input
                type="text"
                value={form.product}
                onChange={(e) => setForm({ ...form, product: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nomor HP / No. Meter / ID Pelanggan</label>
              <input
                type="text"
                value={form.targetNumber}
                onChange={(e) => setForm({ ...form, targetNumber: e.target.value })}
                placeholder="Contoh: 081234567890"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Harga Modal (Rp)</label>
                <input
                  type="number"
                  value={form.cost}
                  onChange={(e) => setForm({ ...form, cost: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  min="0"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Harga Jual (Rp)</label>
                <input
                  type="number"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  min="0"
                />
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-semibold flex justify-between">
              <span>Perkiraan Margin / Laba:</span>
              <span>{formatRupiah((Number(form.price) || 0) - (Number(form.cost) || 0))}</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Metode Bayar</label>
                <select
                  value={form.paymentMethod}
                  onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                >
                  <option value="tunai">Tunai</option>
                  <option value="qris">QRIS / E-Wallet</option>
                  <option value="transfer">Transfer Bank</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">No. SN / Referensi</label>
                <input
                  type="text"
                  value={form.sn}
                  onChange={(e) => setForm({ ...form, sn: e.target.value })}
                  placeholder="Otomatis jika kosong"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                />
              </div>
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-sm font-bold">
              Simpan Transaksi PPOB
            </button>
          </form>
        </ModalWrapper>
      )}
    </div>
  );
}

const EWALLET_META = [
  { key: 'qris', name: 'QRIS Statis / Dinamis', color: 'bg-blue-900 text-white', desc: 'Bisa di-scan dari semua e-wallet & m-banking' },
  { key: 'gopay', name: 'GoPay', color: 'bg-sky-600 text-white', desc: 'Terima pembayaran pelanggan via GoPay' },
  { key: 'ovo', name: 'OVO', color: 'bg-purple-700 text-white', desc: 'Terima pembayaran pelanggan via OVO' },
  { key: 'dana', name: 'DANA', color: 'bg-blue-500 text-white', desc: 'Terima pembayaran pelanggan via DANA' },
  { key: 'shopeepay', name: 'ShopeePay', color: 'bg-orange-500 text-white', desc: 'Terima pembayaran pelanggan via ShopeePay' },
  { key: 'linkaja', name: 'LinkAja', color: 'bg-red-600 text-white', desc: 'Terima pembayaran pelanggan via LinkAja' },
];

function EwalletIntegrationPage({ settings, saveSettingsToDb, showToast }) {
  const defaultWallets = INITIAL_SETTINGS.ewallets;
  const [wallets, setWallets] = useState(settings.ewallets || defaultWallets);

  useEffect(() => {
    setWallets(settings.ewallets || defaultWallets);
  }, [settings.ewallets]);

  const updateWallet = (key, field, value) => {
    setWallets((prev) => ({
      ...prev,
      [key]: { ...(prev[key] || {}), [field]: value },
    }));
  };

  const handleQrUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      showToast('Ukuran gambar QRIS maksimal 1 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => updateWallet('qris', 'qrImage', reader.result);
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    saveSettingsToDb({ ...settings, ewallets: wallets });
  };

  const activeCount = Object.values(wallets).filter((w) => w?.active).length;

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-blue-950 text-base">Integrasi Pembayaran E-Wallet & QRIS</h2>
          <p className="text-xs text-slate-500 mt-0.5">{activeCount} dari {EWALLET_META.length} kanal pembayaran sedang aktif.</p>
        </div>
        <button
          onClick={handleSave}
          className="px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-sm font-semibold flex items-center justify-center gap-1.5"
        >
          <Check className="w-4 h-4" /> Simpan Semua Pengaturan
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {EWALLET_META.map((meta) => {
          const cfg = wallets[meta.key] || { active: false, merchantName: settings.storeName, account: '', mdrPercent: 0 };
          return (
            <div key={meta.key} className={`bg-white rounded-2xl border p-4 space-y-3 ${cfg.active ? 'border-blue-300' : 'border-slate-200'}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-xs ${meta.color}`}>
                    <QrCode className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">{meta.name}</h3>
                    <p className="text-[11px] text-slate-500">{meta.desc}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => updateWallet(meta.key, 'active', !cfg.active)}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                    cfg.active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {cfg.active ? 'Aktif' : 'Nonaktif'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Nama Merchant / Akun</label>
                  <input
                    type="text"
                    value={cfg.merchantName || ''}
                    onChange={(e) => updateWallet(meta.key, 'merchantName', e.target.value)}
                    className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {meta.key === 'qris' ? 'NMID QRIS' : 'Nomor Akun / HP'}
                  </label>
                  <input
                    type="text"
                    value={meta.key === 'qris' ? (cfg.nmid || '') : (cfg.account || '')}
                    onChange={(e) => updateWallet(meta.key, meta.key === 'qris' ? 'nmid' : 'account', e.target.value)}
                    className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="w-40">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Biaya MDR (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={cfg.mdrPercent ?? 0}
                    onChange={(e) => updateWallet(meta.key, 'mdrPercent', Number(e.target.value) || 0)}
                    className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-xl"
                  />
                </div>
                {meta.key === 'qris' && (
                  <div className="flex-1 text-right">
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 text-blue-900 text-xs font-semibold cursor-pointer hover:bg-blue-100 mt-4">
                      <Camera className="w-4 h-4" /> Unggah Gambar QRIS
                      <input type="file" accept="image/*" onChange={handleQrUpload} className="hidden" />
                    </label>
                  </div>
                )}
              </div>

              {meta.key === 'qris' && cfg.qrImage && (
                <div className="pt-2 border-t border-slate-100 flex items-center gap-4">
                  <img src={cfg.qrImage} alt="QRIS Toko" className="w-24 h-24 object-contain border border-slate-200 rounded-xl bg-white p-1" />
                  <div className="text-xs text-slate-600 space-y-1">
                    <p className="font-semibold text-blue-950">Pratinjau QRIS Toko</p>
                    <p>Tunjukkan gambar ini ke pelanggan saat pembayaran.</p>
                    <button
                      type="button"
                      onClick={() => updateWallet('qris', 'qrImage', '')}
                      className="text-red-600 font-semibold hover:underline"
                    >
                      Hapus gambar
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function OnlineStorePage({ products, categories, onlineOrders, setOnlineOrders, settings, saveSettingsToDb, upsertDoc, deleteDoc, showToast }) {
  const [tab, setTab] = useState('pengaturan');
  const [cfg, setCfg] = useState(settings.onlineStore || INITIAL_SETTINGS.onlineStore);
  const [cart, setCart] = useState([]);
  const [catFilter, setCatFilter] = useState('all');
  const [buyer, setBuyer] = useState({ name: '', phone: '', address: '', note: '' });

  useEffect(() => {
    setCfg(settings.onlineStore || INITIAL_SETTINGS.onlineStore);
  }, [settings.onlineStore]);

  const hiddenIds = Array.isArray(cfg.hiddenProductIds) ? cfg.hiddenProductIds : [];
  const visibleProducts = products.filter((p) => !hiddenIds.includes(p.id));
  const previewProducts = visibleProducts.filter((p) => catFilter === 'all' || p.categoryId === catFilter);

  const storeUrl = `${window.location.origin}/?toko=${cfg.slug || 'toko-niagakasir'}`;

  const toggleProductVisibility = (id) => {
    const nextHidden = hiddenIds.includes(id) ? hiddenIds.filter((x) => x !== id) : [...hiddenIds, id];
    setCfg({ ...cfg, hiddenProductIds: nextHidden });
  };

  const handleSaveCfg = () => {
    saveSettingsToDb({ ...settings, onlineStore: cfg });
  };

  const copyLink = () => {
    navigator.clipboard?.writeText(storeUrl);
    showToast('Tautan katalog toko online disalin!');
  };

  const shareCatalogWA = () => {
    const msg = `Yuk belanja di *${settings.storeName}*!\n${cfg.bio || ''}\nJam buka: ${cfg.openHours}\nLihat katalog kami: ${storeUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const addToCart = (p) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === p.id);
      if (existing) return prev.map((i) => (i.id === p.id ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { id: p.id, name: p.name, price: p.price, qty: 1 }];
    });
  };

  const cartSubtotal = cart.reduce((acc, i) => acc + i.price * i.qty, 0);
  const shippingFee = cart.length > 0 ? Number(cfg.flatShipping) || 0 : 0;
  const cartTotal = cartSubtotal + shippingFee;

  const submitPreviewOrder = async (e) => {
    e.preventDefault();
    if (cart.length === 0) {
      showToast('Keranjang masih kosong.', 'error');
      return;
    }
    if (!buyer.name.trim()) {
      showToast('Isi nama pembeli terlebih dahulu.', 'error');
      return;
    }
    const order = {
      id: `ORD-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`,
      date: new Date().toISOString(),
      customerName: buyer.name.trim(),
      phone: buyer.phone.trim(),
      address: buyer.address.trim(),
      note: buyer.note.trim(),
      items: cart,
      shippingFee,
      total: cartTotal,
      status: 'baru',
    };
    setOnlineOrders((prev) => [order, ...prev]);
    await upsertDoc('online_orders', order, 'pesanan online');
    const itemsText = cart.map((i) => `- ${i.name} x${i.qty} (${formatRupiah(i.price * i.qty)})`).join('\n');
    const waMsg = `${cfg.greeting || 'Halo, saya mau pesan:'}\n${itemsText}\nOngkir: ${formatRupiah(shippingFee)}\n*Total: ${formatRupiah(cartTotal)}*\n\nNama: ${order.customerName}\nAlamat: ${order.address || '-'}\nCatatan: ${order.note || '-'}`;
    const phoneDigits = (settings.storePhone || '').replace(/[^0-9]/g, '').replace(/^0/, '62');
    window.open(`https://wa.me/${phoneDigits}?text=${encodeURIComponent(waMsg)}`, '_blank');
    setCart([]);
    setBuyer({ name: '', phone: '', address: '', note: '' });
    setTab('pesanan');
    showToast('Pesanan masuk berhasil dicatat!');
  };

  const updateOrderStatus = async (order, status) => {
    const updated = { ...order, status };
    setOnlineOrders((prev) => prev.map((o) => (o.id === order.id ? updated : o)));
    await upsertDoc('online_orders', updated, 'status pesanan');
    showToast(`Status pesanan diubah ke ${status}.`);
  };

  const deleteOrder = async (id) => {
    if (!confirm('Hapus pesanan ini?')) return;
    setOnlineOrders((prev) => prev.filter((o) => o.id !== id));
    await deleteDoc('online_orders', id);
    showToast('Pesanan dihapus.');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'pengaturan', label: 'Pengaturan & Produk' },
          { id: 'pesanan', label: `Pesanan Masuk (${onlineOrders.length})` },
          { id: 'pratinjau', label: 'Pratinjau Toko Online' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold border ${
              tab === t.id ? 'bg-blue-900 text-white border-blue-900' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'pengaturan' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-blue-950 text-sm">Info Toko Online</h3>
              <button
                type="button"
                onClick={() => setCfg({ ...cfg, isOpen: !cfg.isOpen })}
                className={`px-3 py-1 rounded-full text-xs font-bold ${cfg.isOpen ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}
              >
                {cfg.isOpen ? 'Toko Buka' : 'Toko Tutup'}
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Slug / Alamat Katalog</label>
              <input
                type="text"
                value={cfg.slug || ''}
                onChange={(e) => setCfg({ ...cfg, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={copyLink} className="flex-1 py-2 px-3 rounded-xl border border-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-slate-50">
                <Copy className="w-3.5 h-3.5" /> Salin Link
              </button>
              <button type="button" onClick={shareCatalogWA} className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-emerald-700">
                <MessageCircle className="w-3.5 h-3.5" /> Bagikan WA
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Deskripsi Singkat Toko</label>
              <textarea
                rows={2}
                value={cfg.bio || ''}
                onChange={(e) => setCfg({ ...cfg, bio: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Jam Buka</label>
                <input
                  type="text"
                  value={cfg.openHours || ''}
                  onChange={(e) => setCfg({ ...cfg, openHours: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Ongkir Flat (Rp)</label>
                <input
                  type="number"
                  min="0"
                  value={cfg.flatShipping ?? 0}
                  onChange={(e) => setCfg({ ...cfg, flatShipping: Number(e.target.value) || 0 })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                />
              </div>
            </div>
            <button onClick={handleSaveCfg} className="w-full py-2.5 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-sm font-bold">
              Simpan Pengaturan Toko Online
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <h3 className="font-bold text-blue-950 text-sm">Produk yang Tampil ({visibleProducts.length}/{products.length})</h3>
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
              {products.map((p) => {
                const isShown = !hiddenIds.includes(p.id);
                return (
                  <label key={p.id} className="py-2.5 flex items-center justify-between gap-2 cursor-pointer">
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{p.name}</p>
                      <p className="text-xs text-slate-500">{formatRupiah(p.price)}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={isShown}
                      onChange={() => toggleProductVisibility(p.id)}
                      className="w-4 h-4 accent-blue-900"
                    />
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tab === 'pesanan' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 divide-y divide-slate-100">
          {onlineOrders.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">Belum ada pesanan online masuk.</p>
          ) : (
            onlineOrders
              .slice()
              .sort((a, b) => new Date(b.date) - new Date(a.date))
              .map((o) => (
                <div key={o.id} className="py-3.5 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-blue-950">{o.id}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                          o.status === 'selesai' ? 'bg-emerald-100 text-emerald-700' :
                          o.status === 'diproses' ? 'bg-blue-100 text-blue-800' :
                          o.status === 'batal' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {o.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">
                        <strong>{o.customerName}</strong> ({o.phone || '-'}) • {formatTanggal(o.date)}
                      </p>
                      <p className="text-xs text-slate-500">Alamat: {o.address || '-'}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-blue-950">{formatRupiah(o.total)}</span>
                      <select
                        value={o.status}
                        onChange={(e) => updateOrderStatus(o, e.target.value)}
                        className="px-2 py-1 text-xs border border-slate-200 rounded-lg"
                      >
                        <option value="baru">Baru</option>
                        <option value="diproses">Diproses</option>
                        <option value="selesai">Selesai</option>
                        <option value="batal">Batal</option>
                      </select>
                      <button onClick={() => deleteOrder(o.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-2.5 text-xs text-slate-700">
                    {(o.items || []).map((i, idx) => (
                      <span key={idx} className="inline-block mr-3">{i.name} x{i.qty}</span>
                    ))}
                    {o.note && <p className="text-slate-500 mt-1">Catatan: {o.note}</p>}
                  </div>
                </div>
              ))
          )}
        </div>
      )}

      {tab === 'pratinjau' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="bg-blue-950 text-white p-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold">{settings.storeName}</h3>
                  <p className="text-xs text-blue-200 mt-0.5">{cfg.bio}</p>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${cfg.isOpen ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'}`}>
                  {cfg.isOpen ? 'BUKA' : 'TUTUP'}
                </span>
              </div>
              <p className="text-[11px] text-blue-200 mt-2">Jam buka: {cfg.openHours} • Ongkir flat: {formatRupiah(cfg.flatShipping)}</p>
            </div>
            <div className="p-4 space-y-3">
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => setCatFilter('all')}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border ${catFilter === 'all' ? 'bg-blue-900 text-white border-blue-900' : 'border-slate-200 text-slate-600'}`}
                >
                  Semua
                </button>
                {categories.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setCatFilter(c.id)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold border ${catFilter === c.id ? 'bg-blue-900 text-white border-blue-900' : 'border-slate-200 text-slate-600'}`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {previewProducts.map((p) => (
                  <div key={p.id} className="border border-slate-200 rounded-xl p-3 flex flex-col justify-between gap-2">
                    <div>
                      <p className="font-semibold text-xs text-slate-900 line-clamp-2">{p.name}</p>
                      <p className="text-sm font-bold text-blue-900 mt-1">{formatRupiah(p.price)}</p>
                    </div>
                    <button
                      type="button"
                      disabled={!cfg.isOpen}
                      onClick={() => addToCart(p)}
                      className="w-full py-1.5 rounded-lg bg-blue-900 hover:bg-blue-800 disabled:bg-slate-300 text-white text-xs font-semibold"
                    >
                      + Keranjang
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <form onSubmit={submitPreviewOrder} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 h-fit">
            <h3 className="font-bold text-blue-950 text-sm">Keranjang Pembeli ({cart.reduce((a, b) => a + b.qty, 0)})</h3>
            {cart.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">Tambahkan produk dari katalog di samping.</p>
            ) : (
              <div className="space-y-2 border-b border-slate-100 pb-2">
                {cart.map((item) => (
                  <div key={item.id} className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">{item.name} x{item.qty}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold">{formatRupiah(item.price * item.qty)}</span>
                      <button type="button" onClick={() => setCart((prev) => prev.filter((x) => x.id !== item.id))} className="text-red-500">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
                <div className="flex justify-between text-xs text-slate-500 pt-1">
                  <span>Ongkir</span><span>{formatRupiah(shippingFee)}</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-blue-950">
                  <span>Total</span><span>{formatRupiah(cartTotal)}</span>
                </div>
              </div>
            )}
            <input type="text" placeholder="Nama Pembeli" value={buyer.name} onChange={(e) => setBuyer({ ...buyer, name: e.target.value })} className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl" />
            <input type="text" placeholder="No. WhatsApp" value={buyer.phone} onChange={(e) => setBuyer({ ...buyer, phone: e.target.value })} className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl" />
            <input type="text" placeholder="Alamat Pengiriman" value={buyer.address} onChange={(e) => setBuyer({ ...buyer, address: e.target.value })} className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl" />
            <input type="text" placeholder="Catatan (opsional)" value={buyer.note} onChange={(e) => setBuyer({ ...buyer, note: e.target.value })} className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5">
              <MessageCircle className="w-4 h-4" /> Buat Pesanan & Kirim WA
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

function ReferralPage({ referrals, setReferrals, settings, saveSettingsToDb, upsertDoc, deleteDoc, showToast }) {
  const [code, setCode] = useState(settings.referralCode || 'NIAGA-BERKAH');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ friendName: '', phone: '', bonus: settings.referralBonus || 25000, status: 'menunggu', note: '' });

  useEffect(() => {
    setCode(settings.referralCode || 'NIAGA-BERKAH');
  }, [settings.referralCode]);

  const refLink = `${window.location.origin}/?ref=${code}`;
  const earnedBonus = referrals.filter((r) => r.status === 'berhasil' || r.status === 'dicairkan').reduce((a, r) => a + (Number(r.bonus) || 0), 0);
  const pendingBonus = referrals.filter((r) => r.status === 'menunggu').reduce((a, r) => a + (Number(r.bonus) || 0), 0);

  const handleSaveCode = () => {
    const clean = code.toUpperCase().replace(/[^A-Z0-9-]/g, '');
    setCode(clean);
    saveSettingsToDb({ ...settings, referralCode: clean });
  };

  const shareWA = () => {
    const msg = `Yuk pakai *NiagaKasir* untuk kelola kasir & stok toko lebih rapi! Gunakan kode referral saya *${code}* di ${refLink}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.friendName.trim()) return;
    const item = {
      id: `REF-${String(Date.now()).slice(-4)}`,
      date: new Date().toISOString(),
      friendName: form.friendName.trim(),
      phone: form.phone.trim(),
      bonus: Number(form.bonus) || 0,
      status: form.status,
      note: form.note.trim(),
    };
    setReferrals((prev) => [item, ...prev]);
    await upsertDoc('referrals', item, 'referral');
    setShowModal(false);
    setForm({ friendName: '', phone: '', bonus: settings.referralBonus || 25000, status: 'menunggu', note: '' });
    showToast('Data referral berhasil dicatat!');
  };

  const updateStatus = async (item, status) => {
    const updated = { ...item, status };
    setReferrals((prev) => prev.map((r) => (r.id === item.id ? updated : r)));
    await upsertDoc('referrals', updated, 'status referral');
    showToast(`Status referral diubah ke ${status}.`);
  };

  const handleDelete = async (id) => {
    if (!confirm('Hapus catatan referral ini?')) return;
    setReferrals((prev) => prev.filter((r) => r.id !== id));
    await deleteDoc('referrals', id);
    showToast('Referral dihapus.');
  };

  return (
    <div className="space-y-4">
      <div className="bg-blue-950 text-white rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-blue-200 font-semibold flex items-center gap-1.5"><Gift className="w-4 h-4" /> Program Ajak Teman NiagaKasir</p>
          <h2 className="text-xl font-bold">Bagikan Kode Referral Toko Anda</h2>
          <p className="text-xs text-blue-100">Catat setiap teman UMKM yang Anda ajak dan pantau bonusnya di satu tempat.</p>
        </div>
        <div className="bg-white/10 border border-white/20 rounded-2xl p-3 space-y-2 min-w-[260px]">
          <div className="flex gap-2">
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="flex-1 px-3 py-1.5 rounded-xl bg-white text-blue-950 font-bold text-sm"
            />
            <button onClick={handleSaveCode} className="px-3 py-1.5 rounded-xl bg-blue-500 hover:bg-blue-400 text-white text-xs font-bold">
              Simpan
            </button>
          </div>
          <div className="flex gap-2">
            <button onClick={() => { navigator.clipboard?.writeText(refLink); showToast('Tautan referral disalin!'); }} className="flex-1 py-1.5 rounded-lg bg-white text-blue-950 text-xs font-bold flex items-center justify-center gap-1">
              <Copy className="w-3.5 h-3.5" /> Salin Link
            </button>
            <button onClick={shareWA} className="flex-1 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1">
              <MessageCircle className="w-3.5 h-3.5" /> Bagikan WA
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Total Teman Diajak</p>
          <p className="text-2xl font-bold text-blue-950 mt-1">{referrals.length}</p>
        </div>
        <div className="bg-white rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
          <p className="text-xs text-emerald-700">Bonus Berhasil / Cair</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{formatRupiah(earnedBonus)}</p>
        </div>
        <div className="bg-white rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
          <p className="text-xs text-amber-700">Menunggu Konfirmasi</p>
          <p className="text-2xl font-bold text-amber-700 mt-1">{formatRupiah(pendingBonus)}</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-blue-950 text-sm">Riwayat Referral</h3>
          <button onClick={() => setShowModal(true)} className="px-3.5 py-2 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> Catat Referral
          </button>
        </div>
        <div className="divide-y divide-slate-100">
          {referrals.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">Belum ada data referral.</p>
          ) : (
            referrals.map((r) => (
              <div key={r.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-sm text-slate-900">{r.friendName}</p>
                  <p className="text-xs text-slate-500">{r.phone || '-'} • {formatTanggal(r.date)} {r.note ? `• ${r.note}` : ''}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-blue-950">{formatRupiah(r.bonus)}</span>
                  <select
                    value={r.status}
                    onChange={(e) => updateStatus(r, e.target.value)}
                    className="px-2 py-1 text-xs border border-slate-200 rounded-lg"
                  >
                    <option value="menunggu">Menunggu</option>
                    <option value="berhasil">Berhasil</option>
                    <option value="dicairkan">Dicairkan</option>
                  </select>
                  <button onClick={() => handleDelete(r.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {showModal && (
        <ModalWrapper title="Catat Referral Baru" onClose={() => setShowModal(false)}>
          <form onSubmit={handleAdd} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Teman / Toko</label>
              <input type="text" required value={form.friendName} onChange={(e) => setForm({ ...form, friendName: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">No. WhatsApp</label>
              <input type="text" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nominal Bonus (Rp)</label>
                <input type="number" min="0" value={form.bonus} onChange={(e) => setForm({ ...form, bonus: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
                  <option value="menunggu">Menunggu</option>
                  <option value="berhasil">Berhasil</option>
                  <option value="dicairkan">Dicairkan</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan</label>
              <input type="text" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-sm font-bold">
              Simpan Referral
            </button>
          </form>
        </ModalWrapper>
      )}
    </div>
  );
}

const FAQ_ITEMS = [
  {
    q: 'Apakah data saya aman jika internet putus sebentar?',
    a: 'Ya. NiagaKasir otomatis menyimpan cadangan di penyimpanan lokal browser (mode Lokal) dan kembali menyinkronkan ke Supabase saat internet normal.',
  },
  {
    q: 'Bagaimana cara mengaktifkan pembayaran QRIS di toko?',
    a: 'Buka menu Integrasi E-Wallet, aktifkan QRIS, masukkan NMID merchant, lalu unggah gambar QRIS toko Anda dan tekan Simpan Semua Pengaturan.',
  },
  {
    q: 'Bagaimana cara membagikan katalog Toko Online ke pelanggan?',
    a: 'Buka menu Toko Online Saya, pilih produk yang ingin ditampilkan, tekan Simpan, lalu gunakan tombol Salin Link atau Bagikan WA.',
  },
  {
    q: 'Apakah ada batasan fitur atau versi berbayar?',
    a: 'Tidak ada. Seluruh fitur Tahap 1, Tahap 2, dan Tahap 3 di NiagaKasir terbuka penuh tanpa paywall.',
  },
  {
    q: 'Bagaimana cara mengganti printer struk thermal?',
    a: 'Masuk ke menu Pengaturan untuk memilih ukuran kertas (58mm atau 80mm) serta mengatur header dan footer struk.',
  },
];

function SupportPage({ tickets, setTickets, syncStatus, productsCount, transactionsCount, settings, upsertDoc, deleteDoc, showToast }) {
  const [openFaq, setOpenFaq] = useState(0);
  const [form, setForm] = useState({ category: 'Penggunaan', subject: '', message: '', contact: settings.storePhone || '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.subject.trim() || !form.message.trim()) {
      showToast('Subjek dan pesan wajib diisi.', 'error');
      return;
    }
    const ticket = {
      id: `TKT-${String(Date.now()).slice(-4)}`,
      date: new Date().toISOString(),
      category: form.category,
      subject: form.subject.trim(),
      message: form.message.trim(),
      contact: form.contact.trim(),
      status: 'terkirim',
    };
    setTickets((prev) => [ticket, ...prev]);
    await upsertDoc('support_tickets', ticket, 'tiket bantuan');
    setForm({ ...form, subject: '', message: '' });
    showToast('Pesan bantuan terkirim & tersimpan!');
  };

  const handleDelete = async (id) => {
    if (!confirm('Hapus tiket bantuan ini?')) return;
    setTickets((prev) => prev.filter((t) => t.id !== id));
    await deleteDoc('support_tickets', id);
    showToast('Tiket dihapus.');
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${syncStatus === 'online' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
            {syncStatus === 'online' ? <Wifi className="w-5 h-5" /> : <WifiOff className="w-5 h-5" />}
          </div>
          <div>
            <p className="text-[11px] text-slate-500">Status Database</p>
            <p className="font-bold text-sm text-slate-900">{syncStatus === 'online' ? 'Tersinkron Supabase' : 'Mode Lokal'}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-[11px] text-slate-500">Versi Aplikasi</p>
          <p className="font-bold text-sm text-blue-950 mt-0.5">NiagaKasir v3.0 (Lengkap)</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-[11px] text-slate-500">Ringkasan Data</p>
          <p className="font-bold text-sm text-blue-950 mt-0.5">{productsCount} produk • {transactionsCount} transaksi</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
            <h3 className="font-bold text-blue-950 text-sm">Pertanyaan Umum (FAQ)</h3>
            <div className="divide-y divide-slate-100">
              {FAQ_ITEMS.map((item, idx) => (
                <div key={idx} className="py-2.5">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                    className="w-full flex items-center justify-between gap-2 text-left text-sm font-semibold text-slate-800"
                  >
                    <span>{item.q}</span>
                    {openFaq === idx ? <ChevronUp className="w-4 h-4 shrink-0 text-blue-900" /> : <ChevronDown className="w-4 h-4 shrink-0 text-slate-400" />}
                  </button>
                  {openFaq === idx && <p className="text-xs text-slate-600 mt-2 leading-relaxed">{item.a}</p>}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
            <h3 className="font-bold text-blue-950 text-sm">Kontak Cepat</h3>
            <a
              href={`https://wa.me/6281290001122?text=${encodeURIComponent(`Halo tim NiagaKasir, saya dari ${settings.storeName} butuh bantuan.`)}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold hover:bg-emerald-100"
            >
              <span className="flex items-center gap-2"><MessageCircle className="w-4 h-4" /> WhatsApp Bantuan</span>
              <ExternalLink className="w-4 h-4" />
            </a>
            <a
              href="mailto:bantuan@niagakasir.id"
              className="flex items-center justify-between p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-sm font-semibold hover:bg-blue-100"
            >
              <span className="flex items-center gap-2"><Mail className="w-4 h-4" /> bantuan@niagakasir.id</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>

        <div className="space-y-4">
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <h3 className="font-bold text-blue-950 text-sm">Kirim Pesan / Tiket Bantuan</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Kategori</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
                  <option value="Penggunaan">Penggunaan</option>
                  <option value="Sinkronisasi">Sinkronisasi Data</option>
                  <option value="Laporan">Laporan & Keuangan</option>
                  <option value="Saran">Saran Fitur</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Kontak Balasan</label>
                <input type="text" value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Subjek</label>
              <input type="text" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Contoh: Tanya cara cetak struk Bluetooth" className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Pesan</label>
              <textarea rows={3} required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Ceritakan kendala atau pertanyaan Anda..." className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-sm font-bold flex items-center justify-center gap-1.5">
              <Send className="w-4 h-4" /> Kirim Tiket Bantuan
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
            <h3 className="font-bold text-blue-950 text-sm">Riwayat Tiket ({tickets.length})</h3>
            <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
              {tickets.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-400">Belum ada tiket bantuan.</p>
              ) : (
                tickets.map((t) => (
                  <div key={t.id} className="py-2.5 flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-xs text-slate-900">{t.subject}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${t.status === 'selesai' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-800'}`}>
                          {t.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">{t.message}</p>
                    </div>
                    <button onClick={() => handleDelete(t.id)} className="p-1 text-red-500 hover:bg-red-50 rounded-lg">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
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