import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import Navbar from "../components/Navbar";

const LOW_STOCK_THRESHOLD = 10;

const formatRupiah = (value) => {
  return Number(value || 0).toLocaleString("id-ID");
};

const formatCompactRupiah = (value) => {
  const num = Number(value || 0);
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, "")} jt`;
  }
  if (num >= 1_000) {
    return `${Math.round(num / 1_000)} rb`;
  }
  return `${num}`;
};

const formatDateTime = (value) => {
  if (!value) return "-";
  return new Date(value).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatTodayFull = () => {
  return new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const formatShortDay = (dateStr) => {
  const [year, month, day] = dateStr.split("-").map(Number);
  const d = new Date(year, month - 1, day);
  return {
    dayName: d.toLocaleDateString("id-ID", { weekday: "short" }),
    dayDate: `${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}`,
  };
};

const getLocalTodayDate = () => {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
  }).format(new Date());
};

const requestDashboardBundle = async (dateStr) => {
  const [dashRes, prodRes, salesRes] = await Promise.all([
    api.get("/dashboard", { params: { date: dateStr } }),
    api.get("/product?page=1&limit=100"),
    api.get("/sales", { params: { page: 1, limit: 5, date: dateStr } }),
  ]);

  return {
    dashboard: dashRes.data,
    products: prodRes.data.data || [],
    recentSales: salesRes.data.data || [],
  };
};

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 11) return "Selamat Pagi";
  if (hour < 15) return "Selamat Siang";
  if (hour < 18) return "Selamat Sore";
  return "Selamat Malam";
};

function PaymentDonutChart({ qrisIncome, tunaiIncome, totalIncome }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const qrisRatio = totalIncome > 0 ? qrisIncome / totalIncome : 0;
  const tunaiRatio = totalIncome > 0 ? tunaiIncome / totalIncome : 0;
  const qrisDash = qrisRatio * circumference;
  const tunaiDash = tunaiRatio * circumference;

  return (
    <div className="relative flex items-center justify-center w-40 h-40 mx-auto">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 140 140">
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="transparent"
          stroke="#f1f5f9"
          strokeWidth="16"
        />
        {totalIncome > 0 && (
          <>
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="transparent"
              stroke="#2563eb"
              strokeWidth="16"
              strokeDasharray={`${qrisDash} ${circumference}`}
              strokeLinecap={qrisRatio === 1 ? "butt" : "round"}
              className="transition-all duration-500"
            />
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="transparent"
              stroke="#10b981"
              strokeWidth="16"
              strokeDasharray={`${tunaiDash} ${circumference}`}
              strokeDashoffset={-qrisDash}
              strokeLinecap={tunaiRatio === 1 ? "butt" : "round"}
              className="transition-all duration-500"
            />
          </>
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
        <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
          Total
        </span>
        <span className="text-sm font-bold text-slate-800 mt-0.5 leading-tight">
          Rp {formatCompactRupiah(totalIncome)}
        </span>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-pulse">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-64 bg-slate-200 rounded-lg" />
          <div className="h-4 w-48 bg-slate-200 rounded-lg" />
        </div>
        <div className="h-10 w-40 bg-slate-200 rounded-xl" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-white rounded-2xl border border-slate-200 p-5 h-32">
            <div className="h-4 w-28 bg-slate-200 rounded mb-4" />
            <div className="h-7 w-36 bg-slate-200 rounded mb-2" />
            <div className="h-3 w-24 bg-slate-100 rounded" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 h-80" />
        <div className="bg-white rounded-2xl border border-slate-200 p-6 h-80" />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [activeDate, setActiveDate] = useState(getLocalTodayDate);
  const [products, setProducts] = useState([]);
  const [recentSales, setRecentSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState(null);
  const [hoveredDay, setHoveredDay] = useState(null);

  const [sellForm, setSellForm] = useState({
    id_product: "",
    quantity: "1",
    payment: "Tunai",
  });

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const refreshDashboard = useCallback(async () => {
    try {
      setRefreshing(true);
      const today = getLocalTodayDate();
      setActiveDate(today);
      const bundle = await requestDashboardBundle(today);
      if (bundle.dashboard?.role) {
        localStorage.setItem("role", bundle.dashboard.role);
      }
      setData(bundle.dashboard);
      setProducts(bundle.products);
      setRecentSales(bundle.recentSales);
      setLoadError("");
    } catch (error) {
      console.error(error);
      setLoadError(
        error.response?.data?.error ||
          error.response?.data?.message ||
          "Gagal memuat data dashboard. Pastikan server berjalan."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    requestDashboardBundle(activeDate)
      .then((bundle) => {
        if (!active) return;
        if (bundle.dashboard?.role) {
          localStorage.setItem("role", bundle.dashboard.role);
        }
        setData(bundle.dashboard);
        setProducts(bundle.products);
        setRecentSales(bundle.recentSales);
        setLoadError("");
      })
      .catch((error) => {
        if (!active) return;
        console.error(error);
        setLoadError(
          error.response?.data?.error ||
            error.response?.data?.message ||
            "Gagal memuat data dashboard. Pastikan server berjalan."
        );
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeDate]);

  // Otomatis reset ketika tanggal berganti (lewat 00:00 WIB)
  useEffect(() => {
    const checkDateChange = () => {
      const current = getLocalTodayDate();
      setActiveDate((prev) => (prev !== current ? current : prev));
    };

    const intervalId = setInterval(checkDateChange, 60_000);
    window.addEventListener("focus", checkDateChange);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener("focus", checkDateChange);
    };
  }, []);

  const selectedProduct = useMemo(() => {
    if (!sellForm.id_product) return null;
    return products.find(
      (item) => String(item.id_product) === String(sellForm.id_product)
    );
  }, [products, sellForm.id_product]);

  const qtyNumber = Math.max(Number(sellForm.quantity) || 0, 0);
  const estimatedTotal = selectedProduct
    ? Number(selectedProduct.price) * qtyNumber
    : 0;
  const exceedsStock =
    selectedProduct && qtyNumber > Number(selectedProduct.stock);

  const lowStockProducts = useMemo(() => {
    return products
      .filter((item) => Number(item.stock) <= LOW_STOCK_THRESHOLD)
      .sort((a, b) => Number(a.stock) - Number(b.stock));
  }, [products]);

  const handleSellChange = (e) => {
    const { name, value } = e.target;
    setFormError("");
    setSellForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const adjustQuantity = (delta) => {
    setFormError("");
    setSellForm((prev) => {
      const current = Number(prev.quantity) || 0;
      const next = Math.max(1, current + delta);
      const maxStock = selectedProduct ? Number(selectedProduct.stock) : Infinity;
      return {
        ...prev,
        quantity: String(maxStock > 0 ? Math.min(next, maxStock) : next),
      };
    });
  };

  const openSellModal = () => {
    setFormError("");
    setSellForm({
      id_product: "",
      quantity: "1",
      payment: "Tunai",
    });
    setShowForm(true);
  };

  const sellItem = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!sellForm.id_product) {
      setFormError("Silakan pilih produk terlebih dahulu.");
      return;
    }

    if (qtyNumber <= 0) {
      setFormError("Jumlah produk minimal 1.");
      return;
    }

    if (exceedsStock) {
      setFormError(
        `Stok tidak mencukupi. Tersedia ${selectedProduct.stock} unit.`
      );
      return;
    }

    try {
      setSubmitting(true);
      await api.post("/sales", {
        id_product: Number(sellForm.id_product),
        quantity: qtyNumber,
        payment: sellForm.payment,
      });

      setShowForm(false);
      setSellForm({
        id_product: "",
        quantity: "1",
        payment: "Tunai",
      });
      showToast(
        "success",
        `Penjualan ${selectedProduct?.name || "produk"} (${qtyNumber}x) berhasil dicatat.`
      );
      await refreshDashboard();
    } catch (error) {
      console.error(error);
      setFormError(
        error.response?.data?.message ||
          error.response?.data?.error ||
          "Gagal melakukan penjualan"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const totalIncome = Number(data?.totalIncome || 0);
  const qrisIncome = Number(data?.qrisIncome || 0);
  const tunaiIncome = Number(data?.tunaiIncome || 0);
  const totalTransactions = Number(data?.totalTransactions || 0);
  const allTimeIncome = Number(data?.allTimeIncome ?? data?.totalIncome ?? 0);
  const allTimeTransactions = Number(
    data?.allTimeTransactions ?? data?.totalTransactions ?? 0
  );

  const qrisPercent =
    totalIncome > 0 ? Math.round((qrisIncome / totalIncome) * 100) : 0;
  const tunaiPercent = totalIncome > 0 ? 100 - qrisPercent : 0;

  const dailyTrend = useMemo(() => data?.dailyTrend || [], [data]);
  const maxDailyTotal = useMemo(() => {
    return Math.max(...dailyTrend.map((d) => Number(d.total || 0)), 1);
  }, [dailyTrend]);
  const weeklyIncome = useMemo(() => {
    return dailyTrend.reduce((acc, d) => acc + Number(d.total || 0), 0);
  }, [dailyTrend]);

  const topProducts = data?.topProducts || [];

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm w-full px-4">
          <div
            className={`flex items-start gap-3 p-4 rounded-xl shadow-lg border ${
              toast.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : "bg-rose-50 border-rose-200 text-rose-900"
            }`}
          >
            <div className="shrink-0 mt-0.5">
              {toast.type === "success" ? (
                <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              ) : (
                <svg className="w-5 h-5 text-rose-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              )}
            </div>
            <p className="text-sm font-medium flex-1">{toast.message}</p>
            <button
              onClick={() => setToast(null)}
              className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <DashboardSkeleton />
      ) : loadError && !data ? (
        <div className="max-w-xl mx-auto px-4 py-16 text-center">
          <div className="bg-white border border-rose-200 rounded-2xl p-8 shadow-sm">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h2 className="text-lg font-bold text-slate-900 mb-2">
              Tidak Dapat Memuat Dashboard
            </h2>
            <p className="text-sm text-slate-500 mb-6">{loadError}</p>
            <button
              onClick={refreshDashboard}
              className="px-5 py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 transition cursor-pointer"
            >
              Coba Lagi
            </button>
          </div>
        </div>
      ) : (
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
          {/* Header Banner */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 mb-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Kasir Aktif
                </span>
                <span className="text-xs text-slate-400">•</span>
                <span className="text-xs font-medium text-slate-500">
                  {formatTodayFull()}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                {getGreeting()}, {data?.username}!
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Ringkasan performa penjualan dan status stok toko kamu hari ini.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {(data?.role || "").toLowerCase() === "admin" && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-50 border border-indigo-200 text-indigo-700 text-sm font-semibold rounded-xl hover:bg-indigo-100 transition"
                >
                  Panel Admin →
                </Link>
              )}

              <button
                onClick={refreshDashboard}
                disabled={refreshing}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 text-slate-700 text-sm font-medium rounded-xl hover:bg-slate-50 transition shadow-sm disabled:opacity-60 cursor-pointer"
              >
                <svg
                  className={`w-4 h-4 text-slate-500 ${refreshing ? "animate-spin" : ""}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                {refreshing ? "Memperbarui..." : "Refresh"}
              </button>

              <button
                onClick={openSellModal}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 active:scale-[0.99] transition shadow-sm shadow-blue-600/25 cursor-pointer"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                Catat Penjualan
              </button>
            </div>
          </div>

          {/* KPI Summary Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
            {/* Pendapatan Hari Ini */}
            <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl p-5 text-white shadow-md shadow-blue-600/15 relative overflow-hidden">
              <div className="absolute -right-4 -top-4 w-24 h-24 rounded-full bg-white/10 blur-sm" />
              <div className="flex items-center justify-between mb-3 relative">
                <div>
                  <span className="text-sm font-medium text-blue-100 block">
                    Pendapatan Hari Ini
                  </span>
                  <span className="inline-block mt-0.5 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/15 text-blue-50">
                    Reset Harian
                  </span>
                </div>
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
              <p className="text-2xl font-bold tracking-tight relative">
                Rp {formatRupiah(totalIncome)}
              </p>
              <p className="text-xs text-blue-100 mt-2 relative">
                {totalTransactions} transaksi tercatat hari ini
              </p>
            </div>

            {/* QRIS Hari Ini */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-slate-500">
                  QRIS Hari Ini
                </span>
                <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                  </svg>
                </div>
              </div>
              <p className="text-2xl font-bold text-slate-900 tracking-tight">
                Rp {formatRupiah(qrisIncome)}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-sky-50 text-sky-700">
                  {qrisPercent}%
                </span>
                <span className="text-xs text-slate-500">dari total hari ini</span>
              </div>
            </div>

            {/* Tunai Hari Ini */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-slate-500">
                  Tunai Hari Ini
                </span>
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>
              </div>
              <p className="text-2xl font-bold text-slate-900 tracking-tight">
                Rp {formatRupiah(tunaiIncome)}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700">
                  {tunaiPercent}%
                </span>
                <span className="text-xs text-slate-500">dari total hari ini</span>
              </div>
            </div>

            {/* Total Semua Waktu */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-slate-500">
                  Total Semua Waktu
                </span>
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                  </svg>
                </div>
              </div>
              <p className="text-2xl font-bold text-slate-900 tracking-tight">
                Rp {formatRupiah(allTimeIncome)}
              </p>
              <p className="text-xs text-slate-500 mt-2">
                <span className="font-semibold text-indigo-600">
                  {allTimeTransactions} transaksi
                </span>{" "}
                keseluruhan
              </p>
            </div>
          </section>

          {/* Charts Row */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* 7-Day Revenue Trend */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm flex flex-col justify-between">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Tren Pendapatan 7 Hari Terakhir
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Total 7 hari:{" "}
                    <span className="font-semibold text-slate-700">
                      Rp {formatRupiah(weeklyIncome)}
                    </span>
                  </p>
                </div>

                {hoveredDay ? (
                  <div className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium self-start sm:self-auto">
                    {formatShortDay(hoveredDay.date).dayName},{" "}
                    {formatShortDay(hoveredDay.date).dayDate}:{" "}
                    <span className="font-bold">
                      Rp {formatRupiah(hoveredDay.total)}
                    </span>{" "}
                    ({hoveredDay.transactions} trx)
                  </div>
                ) : (
                  <span className="text-xs text-slate-400">
                    Arahkan kursor ke grafik untuk detail
                  </span>
                )}
              </div>

              {dailyTrend.length === 0 ? (
                <div className="h-52 flex items-center justify-center text-sm text-slate-400">
                  Belum ada data tren harian
                </div>
              ) : (
                <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-52 pt-6">
                  {dailyTrend.map((day, idx) => {
                    const value = Number(day.total || 0);
                    const heightPct =
                      value > 0
                        ? Math.max(Math.round((value / maxDailyTotal) * 100), 8)
                        : 4;
                    const isToday = idx === dailyTrend.length - 1;
                    const { dayName, dayDate } = formatShortDay(day.date);

                    return (
                      <div
                        key={day.date}
                        onMouseEnter={() => setHoveredDay(day)}
                        onMouseLeave={() => setHoveredDay(null)}
                        className="flex flex-col items-center h-full justify-end group cursor-pointer"
                      >
                        <span className="text-[11px] font-medium text-slate-400 group-hover:text-slate-700 mb-1.5 transition-colors truncate max-w-full">
                          {value > 0 ? formatCompactRupiah(value) : "-"}
                        </span>
                        <div className="w-full max-w-[44px] flex-1 flex items-end bg-slate-100/70 rounded-xl p-1">
                          <div
                            style={{ height: `${heightPct}%` }}
                            className={`w-full rounded-lg transition-all duration-300 ${
                              value === 0
                                ? "bg-slate-200"
                                : isToday
                                ? "bg-gradient-to-t from-blue-600 to-indigo-500 group-hover:from-blue-700 group-hover:to-indigo-600"
                                : "bg-blue-400/80 group-hover:bg-blue-600"
                            }`}
                          />
                        </div>
                        <div className="mt-2 text-center">
                          <p
                            className={`text-xs font-semibold ${
                              isToday ? "text-blue-600" : "text-slate-600"
                            }`}
                          >
                            {isToday ? "Hari Ini" : dayName}
                          </p>
                          <p className="text-[10px] text-slate-400">{dayDate}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Payment Composition */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm flex flex-col justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Komposisi Pembayaran
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Perbandingan QRIS vs Tunai hari ini
                </p>
              </div>

              <div className="my-5">
                <PaymentDonutChart
                  qrisIncome={qrisIncome}
                  tunaiIncome={tunaiIncome}
                  totalIncome={totalIncome}
                />
              </div>

              <div className="space-y-3">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="flex items-center gap-2 font-medium text-slate-700">
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                      QRIS ({qrisPercent}%)
                    </span>
                    <span className="font-semibold text-slate-900">
                      Rp {formatRupiah(qrisIncome)}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full transition-all duration-500"
                      style={{ width: `${qrisPercent}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="flex items-center gap-2 font-medium text-slate-700">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                      Tunai ({tunaiPercent}%)
                    </span>
                    <span className="font-semibold text-slate-900">
                      Rp {formatRupiah(tunaiIncome)}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                      style={{ width: `${tunaiPercent}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Operational Section: Recent Sales & Stock Alerts / Top Products */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Recent Sales */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col">
              <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Transaksi Hari Ini
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    5 penjualan terakhir untuk tanggal hari ini
                  </p>
                </div>
                <Link
                  to="/sales"
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
                >
                  Lihat Semua
                  <span>→</span>
                </Link>
              </div>

              {recentSales.length === 0 ? (
                <div className="p-10 text-center flex-1 flex flex-col items-center justify-center">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                  </div>
                  <p className="text-sm font-medium text-slate-700">
                    Belum ada transaksi hari ini
                  </p>
                  <p className="text-xs text-slate-400 mt-1 mb-4">
                    Hitungan direset setiap pergantian hari. Catat transaksi pertama hari ini!
                  </p>
                  <button
                    onClick={openSellModal}
                    className="px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 transition cursor-pointer"
                  >
                    + Catat Penjualan
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50/80 text-slate-500 text-xs uppercase tracking-wider">
                      <tr>
                        <th className="px-6 py-3.5 font-semibold">Produk</th>
                        <th className="px-4 py-3.5 font-semibold text-center">Qty</th>
                        <th className="px-4 py-3.5 font-semibold">Total</th>
                        <th className="px-4 py-3.5 font-semibold">Metode</th>
                        <th className="px-6 py-3.5 font-semibold text-right">Waktu</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {recentSales.map((sale) => (
                        <tr key={sale.id_sales} className="hover:bg-slate-50/70 transition-colors">
                          <td className="px-6 py-3.5">
                            <p className="font-semibold text-slate-800">
                              {sale.product_name}
                            </p>
                            <p className="text-xs text-slate-400">
                              #{sale.id_sales}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-center font-medium text-slate-700">
                            {sale.quantity}x
                          </td>
                          <td className="px-4 py-3.5 font-semibold text-slate-900">
                            Rp {formatRupiah(sale.total)}
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                sale.payment === "QRIS"
                                  ? "bg-sky-50 text-sky-700 border border-sky-200/70"
                                  : "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                              }`}
                            >
                              {sale.payment}
                            </span>
                          </td>
                          <td className="px-6 py-3.5 text-right text-xs text-slate-500 whitespace-nowrap">
                            {formatDateTime(sale.time)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Right Column: Low Stock + Top Products */}
            <div className="space-y-6">
              {/* Peringatan Stok */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900">
                      Peringatan Stok
                    </h2>
                    {lowStockProducts.length > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                        {lowStockProducts.length}
                      </span>
                    )}
                  </div>
                  <Link
                    to="/product"
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                  >
                    Kelola →
                  </Link>
                </div>

                {lowStockProducts.length === 0 ? (
                  <div className="flex items-center gap-3 p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-100 text-emerald-800">
                    <svg className="w-5 h-5 text-emerald-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="text-xs font-medium">
                      Semua produk memiliki stok di atas {LOW_STOCK_THRESHOLD} unit.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-52 overflow-y-auto pr-1">
                    {lowStockProducts.slice(0, 5).map((item) => {
                      const stockNum = Number(item.stock);
                      const isEmpty = stockNum === 0;
                      return (
                        <div
                          key={item.id_product}
                          className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100"
                        >
                          <div className="min-w-0 pr-2">
                            <p className="text-sm font-semibold text-slate-800 truncate">
                              {item.name}
                            </p>
                            <p className="text-xs text-slate-400">
                              Rp {formatRupiah(item.price)}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 px-2.5 py-1 rounded-lg text-xs font-bold ${
                              isEmpty
                                ? "bg-rose-100 text-rose-700"
                                : stockNum <= 5
                                ? "bg-amber-100 text-amber-800"
                                : "bg-yellow-50 text-yellow-700"
                            }`}
                          >
                            {isEmpty ? "Habis" : `Sisa ${stockNum}`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Produk Terlaris */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-base font-bold text-slate-900">
                    Terlaris Hari Ini
                  </h2>
                  <span className="text-xs text-slate-400">Top 5</span>
                </div>

                {topProducts.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">
                    Belum ada produk terjual hari ini.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {topProducts.map((item, idx) => (
                      <div
                        key={item.id_product}
                        className="flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-6 h-6 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 ${
                              idx === 0
                                ? "bg-amber-100 text-amber-700"
                                : idx === 1
                                ? "bg-slate-200 text-slate-700"
                                : idx === 2
                                ? "bg-orange-100 text-orange-700"
                                : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-800 truncate">
                              {item.name}
                            </p>
                            <p className="text-xs text-slate-400">
                              {item.totalSold} unit terjual
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-bold text-slate-700 shrink-0">
                          Rp {formatCompactRupiah(item.totalRevenue)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Quick Actions Footer Strip */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link
              to="/product"
              className="flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-200/80 hover:border-blue-300 hover:shadow-sm transition group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-800">Kelola Produk</p>
                  <p className="text-xs text-slate-500">{products.length} produk terdaftar</p>
                </div>
              </div>
              <span className="text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition">→</span>
            </Link>

            <Link
              to="/sales"
              className="flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-200/80 hover:border-blue-300 hover:shadow-sm transition group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-800">Riwayat Penjualan</p>
                  <p className="text-xs text-slate-500">Filter & cari transaksi</p>
                </div>
              </div>
              <span className="text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition">→</span>
            </Link>

            <Link
              to="/mutasi"
              className="flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-200/80 hover:border-blue-300 hover:shadow-sm transition group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-800">Log Mutasi Stok</p>
                  <p className="text-xs text-slate-500">Pantau stok masuk & keluar</p>
                </div>
              </div>
              <span className="text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition">→</span>
            </Link>
          </section>
        </main>
      )}

      {/* Modal Catat Penjualan */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Catat Penjualan Baru
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Stok produk akan otomatis berkurang setelah disimpan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                {formError}
              </div>
            )}

            <form onSubmit={sellItem} className="space-y-4">
              {/* Product */}
              <div>
                <label className="block mb-1.5 text-sm font-semibold text-slate-700">
                  Produk
                </label>
                <select
                  name="id_product"
                  value={sellForm.id_product}
                  onChange={handleSellChange}
                  required
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">-- Pilih Produk --</option>
                  {products.map((item) => (
                    <option
                      key={item.id_product}
                      value={item.id_product}
                      disabled={Number(item.stock) <= 0}
                    >
                      {item.name} — Rp {formatRupiah(item.price)} (Stok: {item.stock})
                    </option>
                  ))}
                </select>
              </div>

              {/* Quantity */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-sm font-semibold text-slate-700">
                    Jumlah
                  </label>
                  {selectedProduct && (
                    <span className="text-xs text-slate-500">
                      Tersedia:{" "}
                      <span className="font-semibold text-slate-700">
                        {selectedProduct.stock}
                      </span>
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => adjustQuantity(-1)}
                    className="w-10 h-10 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-100 transition cursor-pointer"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    name="quantity"
                    value={sellForm.quantity}
                    onChange={handleSellChange}
                    min="1"
                    max={selectedProduct ? selectedProduct.stock : undefined}
                    required
                    placeholder="1"
                    className="flex-1 text-center px-3.5 py-2 text-sm font-semibold border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => adjustQuantity(1)}
                    className="w-10 h-10 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-100 transition cursor-pointer"
                  >
                    +
                  </button>
                </div>

                {exceedsStock && (
                  <p className="text-xs text-rose-600 mt-1.5 font-medium">
                    Jumlah melebihi stok tersedia ({selectedProduct.stock}).
                  </p>
                )}
              </div>

              {/* Payment Method */}
              <div>
                <label className="block mb-1.5 text-sm font-semibold text-slate-700">
                  Metode Pembayaran
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {["Tunai", "QRIS"].map((method) => {
                    const active = sellForm.payment === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() =>
                          setSellForm((prev) => ({ ...prev, payment: method }))
                        }
                        className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border text-sm font-semibold transition cursor-pointer ${
                          active
                            ? "border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-600"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        {method === "QRIS" ? (
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                          </svg>
                        ) : (
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                          </svg>
                        )}
                        {method}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Order Summary */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="flex justify-between text-xs text-slate-500">
                  <span>Harga Satuan</span>
                  <span>
                    {selectedProduct
                      ? `Rp ${formatRupiah(selectedProduct.price)}`
                      : "-"}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-slate-500">
                  <span>Jumlah</span>
                  <span>{qtyNumber} unit</span>
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between items-center">
                  <span className="text-sm font-semibold text-slate-700">
                    Total Bayar
                  </span>
                  <span className="text-lg font-bold text-blue-600">
                    Rp {formatRupiah(estimatedTotal)}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  disabled={submitting}
                  className="px-4 py-2.5 text-sm font-medium text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50 transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting || !selectedProduct || exceedsStock}
                  className="px-5 py-2.5 text-sm font-semibold bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
                >
                  {submitting ? "Memproses..." : "Simpan Penjualan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
