import { useEffect, useState } from "react";
import api from "../api/axios";
import Navbar from "../components/Navbar";

export default function Sales() {
    const [sales, setSales] = useState([]);

    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal] = useState(0);

    const [search, setSearch] = useState("");
    const [date, setDate] = useState("");

    const [loading, setLoading] = useState(false);

    const fetchSales = async (
        pageNumber = 1,
        searchValue = search,
        dateValue = date
    ) => {
        try {
            setLoading(true);

            const res = await api.get("/sales", {
                params: {
                    page: pageNumber,
                    limit: 10,
                    search: searchValue,
                    date: dateValue
                }
            });

            setSales(res.data.data);

            setPage(res.data.pagination.page);
            setTotalPages(res.data.pagination.totalPages);
            setTotal(res.data.pagination.total);

        } catch (error) {
            console.error(error);

            alert(
                error.response?.data?.error ||
                "Gagal mengambil data sales"
            );

        } finally {
            setLoading(false);
        }
    };


    // =========================
    // LOAD PERTAMA KALI
    // =========================

    useEffect(() => {
        fetchSales(1, "", "");
    }, []);


    // =========================
    // SEARCH
    // =========================

    const handleSearch = (e) => {
        e.preventDefault();

        fetchSales(1, search, date);
    };


    // =========================
    // FILTER TANGGAL
    // =========================

    const handleDateChange = (e) => {
        const selectedDate = e.target.value;

        setDate(selectedDate);

        // langsung ambil data berdasarkan tanggal
        fetchSales(1, search, selectedDate);
    };


    // =========================
    // RESET FILTER
    // =========================

    const resetFilter = () => {
        setSearch("");
        setDate("");

        fetchSales(1, "", "");
    };


    // =========================
    // FORMAT RUPIAH
    // =========================

    const formatRupiah = (value) => {
        return Number(value).toLocaleString("id-ID");
    };


    // =========================
    // FORMAT TANGGAL
    // =========================

    const formatDate = (value) => {
        if (!value) return "-";

        return new Date(value).toLocaleString("id-ID", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };


    return (
        <>
            <Navbar />

            <div className="p-6">

                {/* =========================
                    HEADER
                ========================= */}

                <div className="mb-6">

                    <h1 className="text-3xl font-bold text-gray-800">
                        Sales
                    </h1>

                    <p className="mt-1 text-gray-500">
                        Riwayat penjualan produk
                    </p>

                </div>


                {/* =========================
                    FILTER
                ========================= */}

                <div className="
                    p-4
                    mb-6
                    bg-white
                    border
                    border-gray-200
                    rounded-xl
                    shadow-sm
                ">

                    <div className="
                        flex
                        flex-col
                        gap-3
                        md:flex-row
                        md:items-end
                    ">

                        {/* SEARCH */}

                        <form
                            onSubmit={handleSearch}
                            className="flex gap-2"
                        >

                            <div>

                                <label className="
                                    block
                                    mb-1
                                    text-sm
                                    font-medium
                                    text-gray-700
                                ">
                                    Search
                                </label>

                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) =>
                                        setSearch(e.target.value)
                                    }
                                    placeholder="Cari ID / pembayaran..."
                                    className="
                                        w-full
                                        md:w-64
                                        px-4
                                        py-2
                                        border
                                        border-gray-300
                                        rounded-lg
                                        outline-none
                                        focus:ring-2
                                        focus:ring-blue-500
                                    "
                                />

                            </div>

                            <button
                                type="submit"
                                className="
                                    self-end
                                    px-4
                                    py-2
                                    text-white
                                    bg-blue-600
                                    rounded-lg
                                    hover:bg-blue-700
                                "
                            >
                                Cari
                            </button>

                        </form>


                        {/* DATE */}

                        <div>

                            <label className="
                                block
                                mb-1
                                text-sm
                                font-medium
                                text-gray-700
                            ">
                                Tanggal
                            </label>

                            <input
                                type="date"
                                value={date}
                                onChange={handleDateChange}
                                className="
                                    px-4
                                    py-2
                                    border
                                    border-gray-300
                                    rounded-lg
                                    outline-none
                                    focus:ring-2
                                    focus:ring-blue-500
                                "
                            />

                        </div>


                        {/* RESET */}

                        <button
                            onClick={resetFilter}
                            className="
                                self-end
                                px-4
                                py-2
                                border
                                border-gray-300
                                rounded-lg
                                hover:bg-gray-100
                            "
                        >
                            Reset
                        </button>

                    </div>

                </div>


                {/* =========================
                    INFO
                ========================= */}

                <div className="mb-3 text-sm text-gray-500">
                    Menampilkan {sales.length} dari {total} transaksi
                </div>


                {/* =========================
                    TABLE
                ========================= */}

                <div className="
                    overflow-hidden
                    bg-white
                    border
                    border-gray-200
                    rounded-xl
                    shadow-sm
                ">

                    <div className="overflow-x-auto">

                        <table className="w-full text-sm text-left">

                            <thead className="bg-gray-100 text-gray-600">

                                <tr>

                                    <th className="px-6 py-4 font-semibold">
                                        No
                                    </th>

                                    <th className="px-6 py-4 font-semibold">
                                        ID Sales
                                    </th>

                                    <th className="px-6 py-4 font-semibold">
                                        Product
                                    </th>

                                    <th className="px-6 py-4 font-semibold">
                                        Quantity
                                    </th>

                                    <th className="px-6 py-4 font-semibold">
                                        Total
                                    </th>

                                    <th className="px-6 py-4 font-semibold">
                                        Pembayaran
                                    </th>

                                    <th className="px-6 py-4 font-semibold">
                                        Waktu
                                    </th>

                                </tr>

                            </thead>


                            <tbody className="divide-y divide-gray-200">

                                {/* LOADING */}

                                {loading ? (

                                    <tr>

                                        <td
                                            colSpan="7"
                                            className="
                                                px-6
                                                py-10
                                                text-center
                                                text-gray-500
                                            "
                                        >
                                            Loading sales...
                                        </td>

                                    </tr>

                                ) : sales.length === 0 ? (

                                    /* EMPTY */

                                    <tr>

                                        <td
                                            colSpan="7"
                                            className="
                                                px-6
                                                py-10
                                                text-center
                                                text-gray-500
                                            "
                                        >
                                            Tidak ada transaksi
                                        </td>

                                    </tr>

                                ) : (

                                    /* DATA */

                                    sales.map((item, index) => (

                                        <tr
                                            key={item.id_sales}
                                            className="hover:bg-gray-50"
                                        >

                                            <td className="px-6 py-4">
                                                {(page - 1) * 10 + index + 1}
                                            </td>

                                            <td className="
                                                px-6
                                                py-4
                                                font-medium
                                                text-gray-800
                                            ">
                                                #{item.id_sales}
                                            </td>

                                            <td className="px-6 py-4">
                                                {item.product_name}
                                            </td>

                                            <td className="px-6 py-4">
                                                {item.quantity}
                                            </td>

                                            <td className="
                                                px-6
                                                py-4
                                                font-medium
                                            ">
                                                Rp {formatRupiah(item.total)}
                                            </td>

                                            <td className="px-6 py-4">

                                                <span
                                                    className={`
                                                        inline-flex
                                                        px-3
                                                        py-1
                                                        text-xs
                                                        font-medium
                                                        rounded-full
                                                        ${
                                                            item.payment === "QRIS"
                                                                ? "bg-blue-100 text-blue-700"
                                                                : "bg-green-100 text-green-700"
                                                        }
                                                    `}
                                                >
                                                    {item.payment}
                                                </span>

                                            </td>

                                            <td className="
                                                px-6
                                                py-4
                                                text-gray-500
                                            ">
                                                {formatDate(item.time)}
                                            </td>

                                        </tr>

                                    ))

                                )}

                            </tbody>

                        </table>

                    </div>


                    {/* =========================
                        PAGINATION
                    ========================= */}

                    <div className="
                        flex
                        flex-col
                        gap-3
                        px-6
                        py-4
                        border-t
                        border-gray-200
                        md:flex-row
                        md:items-center
                        md:justify-between
                    ">

                        <p className="text-sm text-gray-500">
                            Halaman {page} dari {totalPages}
                        </p>


                        <div className="flex items-center gap-2">

                            {/* PREVIOUS */}

                            <button
                                disabled={page === 1 || loading}
                                onClick={() =>
                                    fetchSales(page - 1, search, date)
                                }
                                className="
                                    px-3
                                    py-2
                                    text-sm
                                    border
                                    border-gray-300
                                    rounded-lg
                                    hover:bg-gray-100
                                    disabled:opacity-40
                                    disabled:cursor-not-allowed
                                "
                            >
                                ←
                            </button>


                            {/* PAGE NUMBERS */}

                            {Array.from(
                                { length: totalPages },
                                (_, index) => index + 1
                            ).map((pageNumber) => (

                                <button
                                    key={pageNumber}
                                    disabled={loading}
                                    onClick={() =>
                                        fetchSales(
                                            pageNumber,
                                            search,
                                            date
                                        )
                                    }
                                    className={`
                                        px-3
                                        py-2
                                        text-sm
                                        rounded-lg
                                        ${
                                            page === pageNumber
                                                ? "bg-blue-600 text-white"
                                                : "border border-gray-300 hover:bg-gray-100"
                                        }
                                    `}
                                >
                                    {pageNumber}
                                </button>

                            ))}


                            {/* NEXT */}

                            <button
                                disabled={
                                    page === totalPages ||
                                    loading
                                }
                                onClick={() =>
                                    fetchSales(
                                        page + 1,
                                        search,
                                        date
                                    )
                                }
                                className="
                                    px-3
                                    py-2
                                    text-sm
                                    border
                                    border-gray-300
                                    rounded-lg
                                    hover:bg-gray-100
                                    disabled:opacity-40
                                    disabled:cursor-not-allowed
                                "
                            >
                                →
                            </button>

                        </div>

                    </div>

                </div>

            </div>
        </>
    );
}