import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import Navbar from "../components/Navbar";

const getLocalTodayDate = () => {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
  }).format(new Date());
};

const getLocalCurrentMonth = () => {
  return getLocalTodayDate().slice(0, 7);
};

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

const formatDisplayDate = (dateStr) => {
  if (!dateStr) return "-";
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const formatDisplayMonth = (monthStr) => {
  if (!monthStr) return "-";
  const [year, month] = monthStr.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("id-ID", {
    month: "long",
    year: "numeric",
  });
};

const formatTimeOnly = (value) => {
  if (!value) return "-";
  return new Date(value).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const requestAdminDashboard = async (dateStr, employeeId) => {
  const params = { date: dateStr };
  if (employeeId) {
    params.employeeId = employeeId;
  }
  const res = await api.get("/dashboard/admin", { params });
  return res.data;
};

const requestAdminMonthlyReport = async (monthStr) => {
  const res = await api.get("/dashboard/admin/monthly", {
    params: { month: monthStr },
  });
  return res.data;
};

const escapeCsv = (val) => {
  const str = String(val ?? "");
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

function AdminSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-pulse">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-64 bg-slate-200 rounded-lg" />
          <div className="h-4 w-52 bg-slate-200 rounded-lg" />
        </div>
        <div className="h-10 w-60 bg-slate-200 rounded-xl" />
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

      <div className="bg-white rounded-2xl border border-slate-200 p-6 h-72" />
    </div>
  );
}

function PaymentRatioCard({ title, subtitle, qrisIncome, tunaiIncome, qrisPercent, tunaiPercent }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
      <div>
        <h2 className="text-base font-bold text-slate-900">{title}</h2>
        <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
      </div>

      <div className="space-y-3">
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="font-medium text-slate-700">QRIS ({qrisPercent}%)</span>
            <span className="font-semibold text-slate-900">
              Rp {formatRupiah(qrisIncome)}
            </span>
          </div>
          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-sky-500 rounded-full transition-all duration-500"
              style={{ width: `${qrisPercent}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="font-medium text-slate-700">Tunai ({tunaiPercent}%)</span>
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
  );
}

function TopProductsCard({ title, emptyText, products }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base font-bold text-slate-900">{title}</h2>
        <span className="text-xs text-slate-400">Top 5</span>
      </div>

      {products.length === 0 ? (
        <p className="text-xs text-slate-400 py-4 text-center">{emptyText}</p>
      ) : (
        <div className="space-y-3">
          {products.map((item, idx) => (
            <div key={item.id_product} className="flex items-center justify-between gap-3">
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
                  <p className="text-xs text-slate-400">{item.totalSold} unit terjual</p>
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
  );
}

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("daily");
  const [selectedDate, setSelectedDate] = useState(getLocalTodayDate);
  const [selectedMonth, setSelectedMonth] = useState(getLocalCurrentMonth);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(null);

  const [dailyData, setDailyData] = useState(null);
  const [monthlyData, setMonthlyData] = useState(null);
  const [hoveredMonthDay, setHoveredMonthDay] = useState(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorState, setErrorState] = useState({ status: null, message: "" });

  const todayDate = getLocalTodayDate();
  const currentMonth = getLocalCurrentMonth();
  const isViewingToday = selectedDate === todayDate;
  const isViewingCurrentMonth = selectedMonth === currentMonth;

  const refreshData = useCallback(async () => {
    try {
      setRefreshing(true);
      setErrorState({ status: null, message: "" });
      if (activeTab === "daily") {
        const resData = await requestAdminDashboard(selectedDate, selectedEmployeeId);
        setDailyData(resData);
      } else {
        const resData = await requestAdminMonthlyReport(selectedMonth);
        setMonthlyData(resData);
      }
    } catch (error) {
      console.error(error);
      setErrorState({
        status: error.response?.status || 500,
        message:
          error.response?.data?.error ||
          error.response?.data?.message ||
          "Gagal memuat dashboard admin.",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeTab, selectedDate, selectedEmployeeId, selectedMonth]);

  useEffect(() => {
    let active = true;

    const fetcher =
      activeTab === "daily"
        ? requestAdminDashboard(selectedDate, selectedEmployeeId)
        : requestAdminMonthlyReport(selectedMonth);

    fetcher
      .then((resData) => {
        if (!active) return;
        if (activeTab === "daily") {
          setDailyData(resData);
        } else {
          setMonthlyData(resData);
        }
        setErrorState({ status: null, message: "" });
      })
      .catch((error) => {
        if (!active) return;
        console.error(error);
        setErrorState({
          status: error.response?.status || 500,
          message:
            error.response?.data?.error ||
            error.response?.data?.message ||
            "Gagal memuat dashboard admin.",
        });
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
        setRefreshing(false);
      });

    return () => {
      active = false;
    };
  }, [activeTab, selectedDate, selectedEmployeeId, selectedMonth]);

  // Otomatis pindah ke tanggal baru jika tab dibiarkan terbuka lewat 00:00 WIB
  useEffect(() => {
    const checkDateRollover = () => {
      const current = getLocalTodayDate();
      setSelectedDate((prev) => {
        if (prev !== current && prev === todayDate) {
          return current;
        }
        return prev;
      });
    };

    const intervalId = setInterval(checkDateRollover, 60_000);
    window.addEventListener("focus", checkDateRollover);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener("focus", checkDateRollover);
    };
  }, [todayDate]);

  // Daily computed data
  const dailySummary = dailyData?.summary || {
    totalIncome: 0,
    qrisIncome: 0,
    tunaiIncome: 0,
    totalTransactions: 0,
    totalItemsSold: 0,
    totalEmployees: 0,
    activeEmployees: 0,
  };
  const dailyEmployees = useMemo(() => dailyData?.employees || [], [dailyData]);
  const recentSales = dailyData?.recentSales || [];
  const dailyTopProducts = dailyData?.topProducts || [];

  const selectedEmployee = useMemo(() => {
    if (!selectedEmployeeId) return null;
    return dailyEmployees.find((e) => Number(e.id_user) === Number(selectedEmployeeId)) || null;
  }, [dailyEmployees, selectedEmployeeId]);

  const dailyQrisPercent =
    dailySummary.totalIncome > 0
      ? Math.round((dailySummary.qrisIncome / dailySummary.totalIncome) * 100)
      : 0;
  const dailyTunaiPercent = dailySummary.totalIncome > 0 ? 100 - dailyQrisPercent : 0;

  const maxDailyEmployeeIncome = useMemo(() => {
    return Math.max(...dailyEmployees.map((e) => Number(e.totalIncome || 0)), 1);
  }, [dailyEmployees]);

  // Monthly computed data
  const monthlySummary = monthlyData?.summary || {
    totalIncome: 0,
    qrisIncome: 0,
    tunaiIncome: 0,
    totalTransactions: 0,
    totalItemsSold: 0,
    totalEmployees: 0,
    activeEmployees: 0,
    activeDays: 0,
    avgDailyIncome: 0,
    totalDaysInMonth: 0,
  };
  const monthlyEmployees = useMemo(() => monthlyData?.employees || [], [monthlyData]);
  const monthlyDailyBreakdown = useMemo(
    () => monthlyData?.dailyBreakdown || [],
    [monthlyData]
  );
  const monthlyTopProducts = monthlyData?.topProducts || [];

  const monthlyQrisPercent =
    monthlySummary.totalIncome > 0
      ? Math.round((monthlySummary.qrisIncome / monthlySummary.totalIncome) * 100)
      : 0;
  const monthlyTunaiPercent = monthlySummary.totalIncome > 0 ? 100 - monthlyQrisPercent : 0;

  const maxMonthlyEmployeeIncome = useMemo(() => {
    return Math.max(...monthlyEmployees.map((e) => Number(e.totalIncome || 0)), 1);
  }, [monthlyEmployees]);

  const maxMonthDayIncome = useMemo(() => {
    return Math.max(...monthlyDailyBreakdown.map((d) => Number(d.total || 0)), 1);
  }, [monthlyDailyBreakdown]);

  const handleTabChange = (tab) => {
    if (tab === activeTab) return;
    setRefreshing(true);
    setActiveTab(tab);
  };

  const handleDateChange = (e) => {
    const nextDate = e.target.value;
    if (!nextDate) return;
    setRefreshing(true);
    setSelectedDate(nextDate);
  };

  const handleMonthChange = (e) => {
    const nextMonth = e.target.value;
    if (!nextMonth) return;
    setRefreshing(true);
    setHoveredMonthDay(null);
    setSelectedMonth(nextMonth);
  };

  const handleEmployeeToggle = (employeeId) => {
    setRefreshing(true);
    setSelectedEmployeeId((prev) =>
      Number(prev) === Number(employeeId) ? null : employeeId
    );
  };

  const handleInspectDayFromMonthly = (dateStr) => {
    setRefreshing(true);
    setSelectedEmployeeId(null);
    setSelectedDate(dateStr);
    setActiveTab("daily");
  };

  const handleExportMonthlyCsv = () => {
    if (!monthlyData) return;

    const lines = [
      ["Laporan Bulanan Penjualan Pegawai", formatDisplayMonth(monthlyData.activeMonth)],
      [],
      ["Ringkasan Bulanan"],
      ["Total Omzet", monthlySummary.totalIncome],
      ["Total QRIS", monthlySummary.qrisIncome],
      ["Total Tunai", monthlySummary.tunaiIncome],
      ["Total Transaksi", monthlySummary.totalTransactions],
      ["Total Item Terjual", monthlySummary.totalItemsSold],
      ["Hari Aktif Bertransaksi", monthlySummary.activeDays],
      ["Rata-rata Omzet per Hari Aktif", monthlySummary.avgDailyIncome],
      [],
      ["Rekap per Pegawai"],
      ["ID User", "Username", "Hari Aktif", "Transaksi", "Item Terjual", "QRIS", "Tunai", "Total Omzet"],
      ...monthlyEmployees.map((emp) => [
        emp.id_user,
        emp.username,
        emp.activeDays,
        emp.totalTransactions,
        emp.totalItemsSold,
        emp.qrisIncome,
        emp.tunaiIncome,
        emp.totalIncome,
      ]),
      [],
      ["Rincian Harian"],
      ["Tanggal", "Transaksi", "QRIS", "Tunai", "Total Omzet"],
      ...monthlyDailyBreakdown.map((day) => [
        day.date,
        day.transactions,
        day.qris,
        day.tunai,
        day.total,
      ]),
    ];

    const csvContent = lines
      .map((row) => row.map(escapeCsv).join(","))
      .join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `laporan-bulanan-${monthlyData.activeMonth}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const hasLoadedActiveTab = activeTab === "daily" ? Boolean(dailyData) : Boolean(monthlyData);

  return (
    <div className="min-h-screen bg-slate-50 print:bg-white">
      <Navbar />

      {loading && !hasLoadedActiveTab ? (
        <AdminSkeleton />
      ) : errorState.status === 403 ? (
        <div className="max-w-lg mx-auto px-4 py-16 text-center">
          <div className="bg-white border border-amber-200 rounded-2xl p-8 shadow-sm">
            <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <h2 className="text-lg font-bold text-slate-900 mb-2">
              Akses Khusus Admin
            </h2>
            <p className="text-sm text-slate-500 mb-6">
              {errorState.message || "Halaman ini hanya dapat diakses oleh akun Admin."}
            </p>
            <Link
              to="/dashboard"
              className="inline-flex items-center justify-center px-5 py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 transition"
            >
              Kembali ke Dashboard Kasir
            </Link>
          </div>
        </div>
      ) : errorState.message && !hasLoadedActiveTab ? (
        <div className="max-w-lg mx-auto px-4 py-16 text-center">
          <div className="bg-white border border-rose-200 rounded-2xl p-8 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-2">
              Gagal Memuat Dashboard Admin
            </h2>
            <p className="text-sm text-slate-500 mb-6">{errorState.message}</p>
            <button
              onClick={refreshData}
              className="px-5 py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 transition cursor-pointer"
            >
              Coba Lagi
            </button>
          </div>
        </div>
      ) : (
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 print:max-w-none print:px-0 print:py-0">
          {/* Header & Mode Switcher */}
          <div className="flex flex-col gap-4 print:hidden">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
                    Panel Admin
                  </span>
                  <span className="text-xs text-slate-400">•</span>
                  <span className="text-xs font-medium text-slate-500">
                    {activeTab === "daily"
                      ? formatDisplayDate(selectedDate)
                      : formatDisplayMonth(selectedMonth)}
                  </span>
                  {activeTab === "daily" && isViewingToday && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Hari Ini (Reset Harian)
                    </span>
                  )}
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                  {activeTab === "daily"
                    ? "Monitoring Penjualan Pegawai"
                    : "Laporan Bulanan Pegawai"}
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                  {activeTab === "daily"
                    ? "Pantau omzet, metode pembayaran, dan aktivitas semua akun pegawai pada tanggal terpilih."
                    : "Rekapitulasi performa penjualan, tren harian, dan kontribusi seluruh akun pegawai selama satu bulan."}
                </p>
              </div>

              {/* Filter & Actions */}
              <div className="flex flex-wrap items-center gap-2.5">
                {activeTab === "daily" ? (
                  <>
                    <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-1.5 shadow-sm">
                      <label htmlFor="admin-date-filter" className="text-xs font-medium text-slate-500">
                        Tanggal:
                      </label>
                      <input
                        id="admin-date-filter"
                        type="date"
                        value={selectedDate}
                        onChange={handleDateChange}
                        className="text-sm font-semibold text-slate-800 focus:outline-none cursor-pointer"
                      />
                    </div>

                    {!isViewingToday && (
                      <button
                        type="button"
                        onClick={() => {
                          setRefreshing(true);
                          setSelectedDate(getLocalTodayDate());
                        }}
                        className="px-3.5 py-2.5 bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold rounded-xl hover:bg-indigo-100 transition cursor-pointer"
                      >
                        Kembali ke Hari Ini
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-1.5 shadow-sm">
                      <label htmlFor="admin-month-filter" className="text-xs font-medium text-slate-500">
                        Bulan:
                      </label>
                      <input
                        id="admin-month-filter"
                        type="month"
                        value={selectedMonth}
                        onChange={handleMonthChange}
                        className="text-sm font-semibold text-slate-800 focus:outline-none cursor-pointer"
                      />
                    </div>

                    {!isViewingCurrentMonth && (
                      <button
                        type="button"
                        onClick={() => {
                          setRefreshing(true);
                          setHoveredMonthDay(null);
                          setSelectedMonth(getLocalCurrentMonth());
                        }}
                        className="px-3.5 py-2.5 bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold rounded-xl hover:bg-indigo-100 transition cursor-pointer"
                      >
                        Bulan Ini
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleExportMonthlyCsv}
                      disabled={!monthlyData}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-emerald-600 text-white text-sm font-semibold rounded-xl hover:bg-emerald-700 disabled:opacity-50 transition shadow-sm cursor-pointer"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                      Unduh CSV
                    </button>

                    <button
                      type="button"
                      onClick={() => window.print()}
                      disabled={!monthlyData}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-slate-900 text-white text-sm font-semibold rounded-xl hover:bg-slate-800 disabled:opacity-50 transition shadow-sm cursor-pointer"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                      </svg>
                      Print / PDF
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={refreshData}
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
                  {refreshing ? "Memuat..." : "Refresh"}
                </button>
              </div>
            </div>

            {/* Tab Switcher */}
            <div className="inline-flex self-start p-1 bg-slate-200/70 rounded-xl">
              <button
                type="button"
                onClick={() => handleTabChange("daily")}
                className={`px-4 py-2 text-sm font-semibold rounded-lg transition cursor-pointer ${
                  activeTab === "daily"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Laporan Harian
              </button>
              <button
                type="button"
                onClick={() => handleTabChange("monthly")}
                className={`px-4 py-2 text-sm font-semibold rounded-lg transition cursor-pointer ${
                  activeTab === "monthly"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Laporan Bulanan
              </button>
            </div>
          </div>

          {activeTab === "daily" ? (
            <>
              {/* DAILY VIEW */}
              <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                <div className="bg-gradient-to-br from-indigo-600 to-blue-700 rounded-2xl p-5 text-white shadow-md shadow-indigo-600/15 relative overflow-hidden">
                  <div className="absolute -right-4 -top-4 w-24 h-24 rounded-full bg-white/10 blur-sm" />
                  <div className="flex items-center justify-between mb-3 relative">
                    <span className="text-sm font-medium text-indigo-100">
                      Total Omzet Pegawai
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                      <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                  </div>
                  <p className="text-2xl font-bold tracking-tight relative">
                    Rp {formatRupiah(dailySummary.totalIncome)}
                  </p>
                  <p className="text-xs text-indigo-100 mt-2 relative">
                    {dailySummary.totalTransactions} transaksi • {dailySummary.totalItemsSold} item terjual
                  </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-medium text-slate-500">
                      QRIS Semua Pegawai
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                      </svg>
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-slate-900 tracking-tight">
                    Rp {formatRupiah(dailySummary.qrisIncome)}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-sky-50 text-sky-700">
                      {dailyQrisPercent}%
                    </span>
                    <span className="text-xs text-slate-500">porsi omzet</span>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-medium text-slate-500">
                      Tunai Semua Pegawai
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-slate-900 tracking-tight">
                    Rp {formatRupiah(dailySummary.tunaiIncome)}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700">
                      {dailyTunaiPercent}%
                    </span>
                    <span className="text-xs text-slate-500">porsi omzet</span>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-medium text-slate-500">
                      Pegawai Bertransaksi
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center">
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-slate-900 tracking-tight">
                    {dailySummary.activeEmployees}{" "}
                    <span className="text-base font-medium text-slate-400">
                      / {dailySummary.totalEmployees} akun
                    </span>
                  </p>
                  <p className="text-xs text-slate-500 mt-2">
                    Pegawai dengan transaksi pada tanggal ini
                  </p>
                </div>
              </section>

              {/* Employee Sales Breakdown Table */}
              <section className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="px-6 py-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Rekap Penjualan per Pegawai
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Klik salah satu baris pegawai untuk memfilter daftar transaksi di bawah.
                    </p>
                  </div>
                  {selectedEmployee && (
                    <button
                      type="button"
                      onClick={() => setSelectedEmployeeId(null)}
                      className="self-start sm:self-auto px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 transition cursor-pointer"
                    >
                      Filter: {selectedEmployee.username} ✕
                    </button>
                  )}
                </div>

                {dailyEmployees.length === 0 ? (
                  <div className="p-10 text-center text-sm text-slate-500">
                    Belum ada akun dengan role <span className="font-semibold">pegawai</span> di database.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-50/80 text-slate-500 text-xs uppercase tracking-wider">
                        <tr>
                          <th className="px-6 py-3.5 font-semibold">Pegawai</th>
                          <th className="px-4 py-3.5 font-semibold">Status</th>
                          <th className="px-4 py-3.5 font-semibold text-center">Transaksi</th>
                          <th className="px-4 py-3.5 font-semibold text-center">Item</th>
                          <th className="px-4 py-3.5 font-semibold">QRIS</th>
                          <th className="px-4 py-3.5 font-semibold">Tunai</th>
                          <th className="px-6 py-3.5 font-semibold min-w-[200px]">Total Omzet</th>
                          <th className="px-6 py-3.5 font-semibold text-right">Terakhir</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {dailyEmployees.map((emp) => {
                          const isSelected =
                            Number(selectedEmployeeId) === Number(emp.id_user);
                          const hasSales = emp.totalTransactions > 0;
                          const barWidth =
                            emp.totalIncome > 0
                              ? Math.max(
                                  Math.round((emp.totalIncome / maxDailyEmployeeIncome) * 100),
                                  6
                                )
                              : 0;

                          return (
                            <tr
                              key={emp.id_user}
                              onClick={() => handleEmployeeToggle(emp.id_user)}
                              className={`cursor-pointer transition-colors ${
                                isSelected
                                  ? "bg-blue-50/70 hover:bg-blue-50"
                                  : "hover:bg-slate-50/80"
                              }`}
                            >
                              <td className="px-6 py-4">
                                <div className="flex items-center gap-3">
                                  <div
                                    className={`w-9 h-9 rounded-xl font-bold text-sm flex items-center justify-center shrink-0 ${
                                      hasSales
                                        ? "bg-indigo-100 text-indigo-700"
                                        : "bg-slate-100 text-slate-400"
                                    }`}
                                  >
                                    {emp.username.slice(0, 2).toUpperCase()}
                                  </div>
                                  <div>
                                    <p className="font-semibold text-slate-900">
                                      {emp.username}
                                    </p>
                                    <p className="text-xs text-slate-400">ID #{emp.id_user}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-4">
                                <span
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                    hasSales
                                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                      : "bg-slate-100 text-slate-500"
                                  }`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full ${
                                      hasSales ? "bg-emerald-500" : "bg-slate-400"
                                    }`}
                                  />
                                  {hasSales ? "Aktif" : "Belum Ada"}
                                </span>
                              </td>
                              <td className="px-4 py-4 text-center font-semibold text-slate-800">
                                {emp.totalTransactions}
                              </td>
                              <td className="px-4 py-4 text-center text-slate-600">
                                {emp.totalItemsSold}
                              </td>
                              <td className="px-4 py-4 font-medium text-sky-700">
                                Rp {formatRupiah(emp.qrisIncome)}
                              </td>
                              <td className="px-4 py-4 font-medium text-emerald-700">
                                Rp {formatRupiah(emp.tunaiIncome)}
                              </td>
                              <td className="px-6 py-4">
                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between">
                                    <span className="font-bold text-slate-900">
                                      Rp {formatRupiah(emp.totalIncome)}
                                    </span>
                                    {dailySummary.totalIncome > 0 && (
                                      <span className="text-xs text-slate-400">
                                        {Math.round(
                                          (emp.totalIncome / dailySummary.totalIncome) * 100
                                        )}
                                        %
                                      </span>
                                    )}
                                  </div>
                                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                    <div
                                      className="h-full bg-indigo-600 rounded-full transition-all duration-500"
                                      style={{ width: `${barWidth}%` }}
                                    />
                                  </div>
                                </div>
                              </td>
                              <td className="px-6 py-4 text-right text-xs text-slate-500 whitespace-nowrap">
                                {formatTimeOnly(emp.lastTransactionAt)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* Daily Bottom Grid */}
              <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col">
                  <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        {selectedEmployee
                          ? `Transaksi ${selectedEmployee.username}`
                          : "Semua Transaksi Pegawai"}
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Menampilkan maksimal 50 transaksi terbaru pada{" "}
                        {formatDisplayDate(selectedDate)}
                      </p>
                    </div>
                    {selectedEmployee && (
                      <button
                        type="button"
                        onClick={() => setSelectedEmployeeId(null)}
                        className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                      >
                        Tampilkan Semua
                      </button>
                    )}
                  </div>

                  {recentSales.length === 0 ? (
                    <div className="p-10 text-center text-sm text-slate-500">
                      Belum ada transaksi pegawai pada tanggal ini.
                    </div>
                  ) : (
                    <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50/90 text-slate-500 text-xs uppercase tracking-wider sticky top-0">
                          <tr>
                            <th className="px-6 py-3.5 font-semibold">Produk</th>
                            <th className="px-4 py-3.5 font-semibold">Pegawai</th>
                            <th className="px-4 py-3.5 font-semibold text-center">Qty</th>
                            <th className="px-4 py-3.5 font-semibold">Total</th>
                            <th className="px-4 py-3.5 font-semibold">Metode</th>
                            <th className="px-6 py-3.5 font-semibold text-right">Jam</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {recentSales.map((sale) => (
                            <tr key={sale.id_sales} className="hover:bg-slate-50/70">
                              <td className="px-6 py-3.5">
                                <p className="font-semibold text-slate-800">
                                  {sale.product_name}
                                </p>
                                <p className="text-xs text-slate-400">#{sale.id_sales}</p>
                              </td>
                              <td className="px-4 py-3.5">
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700">
                                  {sale.cashier_name}
                                </span>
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
                                {formatTimeOnly(sale.time)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="space-y-6">
                  <PaymentRatioCard
                    title="Rasio Pembayaran Hari Ini"
                    subtitle="Total QRIS vs Tunai semua pegawai"
                    qrisIncome={dailySummary.qrisIncome}
                    tunaiIncome={dailySummary.tunaiIncome}
                    qrisPercent={dailyQrisPercent}
                    tunaiPercent={dailyTunaiPercent}
                  />

                  <TopProductsCard
                    title="Produk Terlaris Pegawai"
                    emptyText="Belum ada produk terjual pada tanggal ini."
                    products={dailyTopProducts}
                  />
                </div>
              </section>
            </>
          ) : (
            <>
              {/* PRINT HEADER (Hanya tampil saat print / Save as PDF) */}
              <div className="hidden print:block border-b-2 border-slate-800 pb-4 mb-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h1 className="text-xl font-bold text-slate-900">
                      METRO CASHIER — LAPORAN PENJUALAN BULANAN
                    </h1>
                    <p className="text-sm text-slate-600 mt-0.5">
                      Periode: <span className="font-semibold">{formatDisplayMonth(selectedMonth)}</span>
                    </p>
                  </div>
                  <div className="text-right text-xs text-slate-600">
                    <p>Dicetak oleh: <span className="font-semibold">{monthlyData?.adminUsername || "Admin"}</span></p>
                    <p>Tanggal cetak: {formatDisplayDate(todayDate)}</p>
                  </div>
                </div>
              </div>

              {/* MONTHLY VIEW */}
              <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 print:grid-cols-4 print:gap-3">
                <div className="bg-gradient-to-br from-indigo-600 to-blue-700 rounded-2xl p-5 text-white shadow-md shadow-indigo-600/15 relative overflow-hidden print:bg-none print:bg-white print:text-slate-900 print:border print:border-slate-300 print:shadow-none">
                  <div className="absolute -right-4 -top-4 w-24 h-24 rounded-full bg-white/10 blur-sm print:hidden" />
                  <div className="flex items-center justify-between mb-3 relative">
                    <span className="text-sm font-medium text-indigo-100 print:text-slate-600">
                      Total Omzet Bulanan
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center print:hidden">
                      <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                  </div>
                  <p className="text-2xl font-bold tracking-tight relative print:text-lg">
                    Rp {formatRupiah(monthlySummary.totalIncome)}
                  </p>
                  <p className="text-xs text-indigo-100 mt-2 relative print:text-slate-600">
                    {monthlySummary.totalTransactions} transaksi • {monthlySummary.totalItemsSold} item terjual
                  </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-medium text-slate-500">
                      Rata-rata / Hari Aktif
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center">
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                      </svg>
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-slate-900 tracking-tight">
                    Rp {formatRupiah(monthlySummary.avgDailyIncome)}
                  </p>
                  <p className="text-xs text-slate-500 mt-2">
                    <span className="font-semibold text-violet-600">
                      {monthlySummary.activeDays}
                    </span>{" "}
                    dari {monthlySummary.totalDaysInMonth} hari bertransaksi
                  </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-medium text-slate-500">
                      QRIS Bulanan
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                      </svg>
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-slate-900 tracking-tight">
                    Rp {formatRupiah(monthlySummary.qrisIncome)}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-sky-50 text-sky-700">
                      {monthlyQrisPercent}%
                    </span>
                    <span className="text-xs text-slate-500">porsi bulanan</span>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-medium text-slate-500">
                      Tunai Bulanan
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-slate-900 tracking-tight">
                    Rp {formatRupiah(monthlySummary.tunaiIncome)}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700">
                      {monthlyTunaiPercent}%
                    </span>
                    <span className="text-xs text-slate-500">porsi bulanan</span>
                  </div>
                </div>
              </section>

              {/* Monthly Daily Bar Chart */}
              <section className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm print:hidden">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Grafik Penjualan Harian — {formatDisplayMonth(selectedMonth)}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Klik salah satu batang tanggal untuk membuka detail harian pada tanggal tersebut.
                    </p>
                  </div>

                  {hoveredMonthDay ? (
                    <div className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium self-start sm:self-auto">
                      Tgl {hoveredMonthDay.dayNumber}:{" "}
                      <span className="font-bold">
                        Rp {formatRupiah(hoveredMonthDay.total)}
                      </span>{" "}
                      ({hoveredMonthDay.transactions} trx • QRIS Rp{" "}
                      {formatCompactRupiah(hoveredMonthDay.qris)} / Tunai Rp{" "}
                      {formatCompactRupiah(hoveredMonthDay.tunai)})
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">
                      Arahkan kursor ke batang tanggal untuk detail
                    </span>
                  )}
                </div>

                {monthlyDailyBreakdown.length === 0 ? (
                  <div className="h-52 flex items-center justify-center text-sm text-slate-400">
                    Belum ada data bulan ini
                  </div>
                ) : (
                  <div className="overflow-x-auto pb-2">
                    <div className="min-w-[640px] flex items-end gap-1.5 h-52 pt-4">
                      {monthlyDailyBreakdown.map((day) => {
                        const value = Number(day.total || 0);
                        const heightPct =
                          value > 0
                            ? Math.max(Math.round((value / maxMonthDayIncome) * 100), 6)
                            : 3;
                        const isTodayBar = day.date === todayDate;

                        return (
                          <button
                            key={day.date}
                            type="button"
                            onClick={() => handleInspectDayFromMonthly(day.date)}
                            onMouseEnter={() => setHoveredMonthDay(day)}
                            onMouseLeave={() => setHoveredMonthDay(null)}
                            className="flex-1 flex flex-col items-center h-full justify-end group cursor-pointer"
                            title={`${day.date}: Rp ${formatRupiah(value)}`}
                          >
                            <div className="w-full flex-1 flex items-end bg-slate-100/60 rounded-lg p-0.5">
                              <div
                                style={{ height: `${heightPct}%` }}
                                className={`w-full rounded-md transition-all duration-300 ${
                                  value === 0
                                    ? "bg-slate-200"
                                    : isTodayBar
                                    ? "bg-gradient-to-t from-indigo-600 to-blue-500"
                                    : "bg-indigo-400/85 group-hover:bg-indigo-600"
                                }`}
                              />
                            </div>
                            <span
                              className={`mt-1.5 text-[10px] font-semibold ${
                                isTodayBar ? "text-blue-600" : "text-slate-500"
                              }`}
                            >
                              {day.dayNumber}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>

              {/* Monthly Employee Breakdown + Sidebar */}
              <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                  <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        Rekap Bulanan per Pegawai
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Akumulasi omzet seluruh akun pegawai pada {formatDisplayMonth(selectedMonth)}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-slate-500">
                      {monthlySummary.activeEmployees} / {monthlySummary.totalEmployees} aktif
                    </span>
                  </div>

                  {monthlyEmployees.length === 0 ? (
                    <div className="p-10 text-center text-sm text-slate-500">
                      Belum ada akun dengan role <span className="font-semibold">pegawai</span>.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50/80 text-slate-500 text-xs uppercase tracking-wider">
                          <tr>
                            <th className="px-6 py-3.5 font-semibold">Pegawai</th>
                            <th className="px-4 py-3.5 font-semibold text-center">Hari Aktif</th>
                            <th className="px-4 py-3.5 font-semibold text-center">Transaksi</th>
                            <th className="px-4 py-3.5 font-semibold text-center">Item</th>
                            <th className="px-4 py-3.5 font-semibold">QRIS</th>
                            <th className="px-4 py-3.5 font-semibold">Tunai</th>
                            <th className="px-6 py-3.5 font-semibold min-w-[180px]">Total Omzet</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {monthlyEmployees.map((emp) => {
                            const hasSales = emp.totalTransactions > 0;
                            const barWidth =
                              emp.totalIncome > 0
                                ? Math.max(
                                    Math.round(
                                      (emp.totalIncome / maxMonthlyEmployeeIncome) * 100
                                    ),
                                    6
                                  )
                                : 0;

                            return (
                              <tr key={emp.id_user} className="hover:bg-slate-50/80">
                                <td className="px-6 py-4">
                                  <div className="flex items-center gap-3">
                                    <div
                                      className={`w-8 h-8 rounded-lg font-bold text-xs flex items-center justify-center shrink-0 ${
                                        hasSales
                                          ? "bg-indigo-100 text-indigo-700"
                                          : "bg-slate-100 text-slate-400"
                                      }`}
                                    >
                                      {emp.username.slice(0, 2).toUpperCase()}
                                    </div>
                                    <div>
                                      <p className="font-semibold text-slate-900">
                                        {emp.username}
                                      </p>
                                      <p className="text-xs text-slate-400">
                                        ID #{emp.id_user}
                                      </p>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-4 py-4 text-center font-medium text-slate-700">
                                  {emp.activeDays} hr
                                </td>
                                <td className="px-4 py-4 text-center font-semibold text-slate-800">
                                  {emp.totalTransactions}
                                </td>
                                <td className="px-4 py-4 text-center text-slate-600">
                                  {emp.totalItemsSold}
                                </td>
                                <td className="px-4 py-4 font-medium text-sky-700">
                                  Rp {formatRupiah(emp.qrisIncome)}
                                </td>
                                <td className="px-4 py-4 font-medium text-emerald-700">
                                  Rp {formatRupiah(emp.tunaiIncome)}
                                </td>
                                <td className="px-6 py-4">
                                  <div className="space-y-1.5">
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold text-slate-900">
                                        Rp {formatRupiah(emp.totalIncome)}
                                      </span>
                                      {monthlySummary.totalIncome > 0 && (
                                        <span className="text-xs text-slate-400">
                                          {Math.round(
                                            (emp.totalIncome / monthlySummary.totalIncome) * 100
                                          )}
                                          %
                                        </span>
                                      )}
                                    </div>
                                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                      <div
                                        className="h-full bg-indigo-600 rounded-full transition-all duration-500"
                                        style={{ width: `${barWidth}%` }}
                                      />
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="space-y-6">
                  <PaymentRatioCard
                    title="Rasio Pembayaran Bulanan"
                    subtitle={`QRIS vs Tunai — ${formatDisplayMonth(selectedMonth)}`}
                    qrisIncome={monthlySummary.qrisIncome}
                    tunaiIncome={monthlySummary.tunaiIncome}
                    qrisPercent={monthlyQrisPercent}
                    tunaiPercent={monthlyTunaiPercent}
                  />

                  <TopProductsCard
                    title="Terlaris Bulan Ini"
                    emptyText="Belum ada produk terjual pada bulan ini."
                    products={monthlyTopProducts}
                  />
                </div>
              </section>

              {/* PRINT ONLY: Rincian Harian */}
              <section className="hidden print:block bg-white border border-slate-300 rounded-xl overflow-hidden mt-4">
                <div className="px-4 py-3 border-b border-slate-300 bg-slate-50">
                  <h2 className="text-sm font-bold text-slate-900">
                    Rincian Penjualan Harian — {formatDisplayMonth(selectedMonth)}
                  </h2>
                </div>
                {monthlyDailyBreakdown.filter((d) => d.transactions > 0).length === 0 ? (
                  <p className="p-4 text-xs text-slate-500">
                    Belum ada transaksi pada bulan ini.
                  </p>
                ) : (
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 border-b border-slate-300 text-slate-600">
                      <tr>
                        <th className="px-4 py-2 font-semibold">Tanggal</th>
                        <th className="px-4 py-2 font-semibold text-center">Transaksi</th>
                        <th className="px-4 py-2 font-semibold">QRIS</th>
                        <th className="px-4 py-2 font-semibold">Tunai</th>
                        <th className="px-4 py-2 font-semibold text-right">Total Omzet</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {monthlyDailyBreakdown
                        .filter((d) => d.transactions > 0)
                        .map((day) => (
                          <tr key={day.date}>
                            <td className="px-4 py-2 font-medium text-slate-800">{day.date}</td>
                            <td className="px-4 py-2 text-center text-slate-700">{day.transactions}</td>
                            <td className="px-4 py-2 text-slate-700">Rp {formatRupiah(day.qris)}</td>
                            <td className="px-4 py-2 text-slate-700">Rp {formatRupiah(day.tunai)}</td>
                            <td className="px-4 py-2 text-right font-bold text-slate-900">
                              Rp {formatRupiah(day.total)}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                )}
              </section>
            </>
          )}
        </main>
      )}
    </div>
  );
}
