import { useEffect, useState } from "react";
import api from "../api/axios";
import Navbar from "../components/Navbar";

//DONE
//1.Bikin tombol untuk nambahin stock, nanti masuk mutasi
export default function Product() {
    const [product, setProduct] = useState([]);

    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState('');
    const [editingId, setEditingId] = useState(null);

    //FORM
    const [showForm,  setShowForm] = useState(false);
    //TAMBAH STOK
    const [stockTarget, setStockTarget] = useState(null);
    const [stockQuantity, setStockQuantity] = useState("1");
    const [stockSubmitting, setStockSubmitting] = useState(false);
    const [stockError, setStockError] = useState("");
    //DATA
    const [dataForm, setDataForm] = useState({
        name : "",
        price : "",
        stock : ""
    });
    
    const fetchProduct = async (pageNumber = 1,  searchValue = search) => {
        try{
            setLoading(true);

            const res = await api.get(`/product?page=${pageNumber}&limit=10&search=${encodeURIComponent(searchValue)}`);

            setProduct(res.data.data);
            setPage(res.data.pagination.page);
            setTotalPages(res.data.pagination.totalPages);
        }catch(error){
            console.error(error);
            alert("Gagal mengambil data");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProduct(1, "");
    }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setDataForm((prev) => ({
            ...prev,
            [name]: value
        }));
    }

    const handleSearch = (e) => {
        e.preventDefault();

        setPage(1);

        fetchProduct(1, search);
    };

    const handleEdit = async (item) => {
        setEditingId(item.id_product);

        setDataForm({
            name: item.name,
            price: item.price,
            stock: item.stock
        });

        setShowForm(true);
    };

    const handleDelete = async (item) => {
        const confirmDelete = window.confirm(
            `Apakah kamu yakin ingin menghapus produk "${item.name}"?`
        );

        if (!confirmDelete) {
            return;
        }

        try {
            await api.delete(`/product/${item.id_product}`);

            alert("Produk berhasil dihapus");

            fetchProduct(page, search);

        } catch (error) {
            console.error(error);

            alert(
                error.response?.data?.error ||
                "Gagal menghapus product"
            );
        }
    };

    //update
    const updateProduct = async (e) => {
        e.preventDefault();

        try {
            await api.put(`/product/${editingId}`, {
                name: dataForm.name,
                price: Number(dataForm.price),
                stock: Number(dataForm.stock)
            });

            alert("Product berhasil diupdate");

            setShowForm(false);
            setEditingId(null);

            fetchProduct(page, search);

        } catch (error) {
            console.error(error);

            alert(
                error.response?.data?.error ||
                "Gagal mengupdate product"
            );
        }
    };
    //add
    const addProduct = async (e) => {
        e.preventDefault();

        try {
            await api.post("/product", {
                name: dataForm.name,
                price: Number(dataForm.price),
                stock: Number(dataForm.stock)
            });

            alert("Product berhasil ditambahkan");

            // Kosongkan form
            setDataForm({
                name: "",
                price: "",
                stock: ""
            });

            // Tutup modal
            setShowForm(false);

            // Refresh product
            fetchProduct(page);

        } catch (error) {
            console.error(error);

            alert(
                error.response?.data?.error ||
                "Gagal menambahkan product"
            );
        }
    }

    const closeForm = () => {
        setShowForm(false);

        setEditingId(null);

        setDataForm({
            name: "",
            price: "",
            stock: ""
        });
    };

    const openStockModal = (item) => {
        setStockTarget(item);
        setStockQuantity("1");
        setStockError("");
    };

    const closeStockModal = () => {
        setStockTarget(null);
        setStockQuantity("1");
        setStockError("");
    };

    const handleAddStock = async (e) => {
        e.preventDefault();
        if (!stockTarget) return;

        const qty = Number(stockQuantity);
        if (!Number.isInteger(qty) || qty <= 0) {
            setStockError("Jumlah stok tambahan harus lebih dari 0.");
            return;
        }

        try {
            setStockSubmitting(true);
            setStockError("");

            await api.post(`/product/stock/${stockTarget.id_product}`, {
                quantity: qty
            });

            alert(`Stok "${stockTarget.name}" berhasil ditambah +${qty}`);
            closeStockModal();
            fetchProduct(page, search);
        } catch (error) {
            console.error(error);
            setStockError(
                error.response?.data?.message ||
                error.response?.data?.error ||
                "Gagal menambahkan stok"
            );
        } finally {
            setStockSubmitting(false);
        }
    };

    return(
        <>
            <Navbar />

            <div className="p-6">

                {/* HEADER */}
                <div className="flex items-center justify-between mb-6">

                    <div>
                        <h1 className="text-3xl font-bold">
                            Product
                        </h1>

                        <p className="text-gray-500 mt-1">
                            Kelola produk yang tersedia
                        </p>
                    </div>

                    <button
                        onClick={() => setShowForm(true)}
                        className="
                            px-4 py-2
                            bg-blue-600
                            text-white
                            rounded-lg
                            hover:bg-blue-700
                            transition
                        "
                    >
                        + Tambahkan Produk
                    </button>

                </div>


                {/* SEARCH */}
                <form
                    onSubmit={handleSearch}
                    className="mb-4"
                >
                    <div className="flex gap-2">

                        <input
                            type="text"
                            placeholder="Cari produk..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="
                                w-full
                                max-w-sm
                                px-4 py-2
                                border
                                border-gray-300
                                rounded-lg
                                focus:outline-none
                                focus:ring-2
                                focus:ring-blue-500
                            "
                        />

                        <button
                            type="submit"
                            className="
                                px-4 py-2
                                bg-blue-600
                                text-white
                                rounded-lg
                                hover:bg-blue-700
                            "
                        >
                            Cari
                        </button>

                    </div>
                </form>


                {/* TABLE */}
                <div className="overflow-x-auto bg-white rounded-xl shadow">

                    <table className="w-full text-left">

                        <thead className="bg-gray-100">
                            <tr>

                                <th className="px-6 py-4">
                                    No
                                </th>

                                <th className="px-6 py-4">
                                    Nama Produk
                                </th>

                                <th className="px-6 py-4">
                                    Harga
                                </th>

                                <th className="px-6 py-4">
                                    Stock
                                </th>

                                <th className="px-6 py-4">
                                    Action
                                </th>

                            </tr>
                        </thead>

                        <tbody>

                            {product.map((item, index) => (
                                <tr
                                    key={item.id_product}
                                    className="border-t hover:bg-gray-50"
                                >

                                    <td className="px-6 py-4">
                                        {(page - 1) * 10 + index + 1}
                                    </td>

                                    <td className="px-6 py-4">
                                        {item.name}
                                    </td>

                                    <td className="px-6 py-4">
                                        Rp {Number(item.price).toLocaleString("id-ID")}
                                    </td>

                                    <td className="px-6 py-4">
                                        {item.stock}
                                    </td>

                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => openStockModal(item)}
                                                className="px-2.5 py-1 text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition cursor-pointer"
                                            >
                                                + Stok
                                            </button>

                                            <button 
                                                onClick={() => handleEdit(item)}
                                                className="text-blue-600 hover:text-blue-800 font-medium text-sm cursor-pointer">
                                                Edit
                                            </button>

                                            <button 
                                                onClick={() => handleDelete(item)}
                                                className="text-red-600 hover:text-red-800 font-medium text-sm cursor-pointer"
                                            >
                                                Hapus
                                            </button>
                                        </div>
                                    </td>

                                </tr>
                            ))}

                        </tbody>

                    </table>

                </div>

                <div className="flex items-center justify-between mt-4">

                    <p className="text-sm text-gray-500">
                        Halaman {page} dari {totalPages}
                    </p>

                    <div className="flex items-center gap-2">

                        {/* Previous */}

                        <button
                            onClick={() => fetchProduct(page - 1, search)}
                            disabled={page === 1}
                            className="
                                px-3 py-2
                                border
                                border-gray-300
                                rounded-lg
                                disabled:opacity-50
                                disabled:cursor-not-allowed
                                hover:bg-gray-100
                            "
                        >
                            ←
                        </button>


                        {/* Nomor halaman */}

                        {Array.from(
                            { length: totalPages },
                            (_, index) => index + 1
                        ).map((pageNumber) => (

                            <button
                                key={pageNumber}
                                onClick={() => fetchProduct(pageNumber, search)}
                                className={`
                                    px-3 py-2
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


                        {/* Next */}

                        <button
                            onClick={() => fetchProduct(page + 1, search)}
                            disabled={page === totalPages}
                            className="
                                px-3 py-2
                                border
                                border-gray-300
                                rounded-lg
                                disabled:opacity-50
                                disabled:cursor-not-allowed
                                hover:bg-gray-100
                            "
                        >
                            →
                        </button>

                    </div>

                </div>

            </div>


            {/* ========================= */}
            {/* MODAL TAMBAH PRODUCT */}
            {/* ========================= */}

            {showForm && (

                <div
                    className="
                        fixed inset-0
                        bg-black/50
                        flex items-center justify-center
                        z-50
                        p-4
                    "
                >

                    <div
                        className="
                            bg-white
                            w-full
                            max-w-md
                            rounded-xl
                            shadow-xl
                            p-6
                        "
                    >

                        {/* HEADER MODAL */}

                        <div className="flex items-center justify-between mb-6">

                            <h2 className="text-xl font-bold">
                                {editingId ? "Edit Produk" : "Tambahkan Produk"}
                            </h2>

                            <button
                                onClick={closeForm}
                                className="
                                    text-gray-500
                                    hover:text-gray-800
                                    text-xl
                                "
                            >
                                ✕
                            </button>

                        </div>


                        {/* FORM */}

                        <form onSubmit={editingId ? updateProduct : addProduct}>

                            {/* NAMA */}

                            <div className="mb-4">

                                <label className="block mb-2 font-medium">
                                    Nama Produk
                                </label>

                                <input
                                    type="text"
                                    name="name"
                                    value={dataForm.name}
                                    onChange={handleChange}
                                    placeholder="Masukkan nama produk"
                                    required
                                    className="
                                        w-full
                                        px-4 py-2
                                        border
                                        border-gray-300
                                        rounded-lg
                                        focus:outline-none
                                        focus:ring-2
                                        focus:ring-blue-500
                                    "
                                />

                            </div>


                            {/* HARGA */}

                            <div className="mb-4">

                                <label className="block mb-2 font-medium">
                                    Harga
                                </label>

                                <input
                                    type="number"
                                    name="price"
                                    value={dataForm.price}
                                    onChange={handleChange}
                                    placeholder="Masukkan harga"
                                    min="0"
                                    required
                                    className="
                                        w-full
                                        px-4 py-2
                                        border
                                        border-gray-300
                                        rounded-lg
                                        focus:outline-none
                                        focus:ring-2
                                        focus:ring-blue-500
                                    "
                                />

                            </div>


                            {/* STOCK */}

                            <div className="mb-6">

                                <label className="block mb-2 font-medium">
                                    Stock
                                </label>

                                <input
                                    type="number"
                                    name="stock"
                                    value={dataForm.stock}
                                    onChange={handleChange}
                                    placeholder="Masukkan stock"
                                    min="0"
                                    required
                                    className="
                                        w-full
                                        px-4 py-2
                                        border
                                        border-gray-300
                                        rounded-lg
                                        focus:outline-none
                                        focus:ring-2
                                        focus:ring-blue-500
                                    "
                                />

                            </div>


                            {/* BUTTON */}

                            <div className="flex justify-end gap-3">

                                <button
                                    type="button"
                                    onClick={closeForm}
                                    className="
                                        px-4 py-2
                                        border
                                        border-gray-300
                                        rounded-lg
                                        hover:bg-gray-100
                                    "
                                >
                                    Batal
                                </button>

                                <button
                                    type="submit"
                                    className="
                                        px-4 py-2
                                        bg-blue-600
                                        text-white
                                        rounded-lg
                                        hover:bg-blue-700
                                    "
                                >
                                    {editingId ? "Simpan Perubahan" : "Tambahkan"}
                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}

            {/* ========================= */}
            {/* MODAL TAMBAH STOK */}
            {/* ========================= */}

            {stockTarget && (
                <div
                    className="
                        fixed inset-0
                        bg-black/50
                        flex items-center justify-center
                        z-50
                        p-4
                    "
                >
                    <div
                        className="
                            bg-white
                            w-full
                            max-w-md
                            rounded-xl
                            shadow-xl
                            p-6
                        "
                    >
                        <div className="flex items-center justify-between mb-5">
                            <div>
                                <h2 className="text-xl font-bold text-gray-900">
                                    Tambah Stok
                                </h2>
                                <p className="text-xs text-gray-500 mt-0.5">
                                    Penambahan stok akan otomatis tercatat di log mutasi.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={closeStockModal}
                                className="text-gray-500 hover:text-gray-800 text-xl cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>

                        {stockError && (
                            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                                {stockError}
                            </div>
                        )}

                        <form onSubmit={handleAddStock}>
                            <div className="mb-4 p-3.5 rounded-lg bg-gray-50 border border-gray-200">
                                <p className="text-sm font-semibold text-gray-800">
                                    {stockTarget.name}
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                    Stok saat ini:{" "}
                                    <span className="font-bold text-gray-800">
                                        {stockTarget.stock}
                                    </span>
                                </p>
                            </div>

                            <div className="mb-4">
                                <label className="block mb-2 font-medium text-sm text-gray-700">
                                    Jumlah Tambahan Stok
                                </label>

                                <input
                                    type="number"
                                    min="1"
                                    step="1"
                                    required
                                    value={stockQuantity}
                                    onChange={(e) => {
                                        setStockError("");
                                        setStockQuantity(e.target.value);
                                    }}
                                    placeholder="Masukkan jumlah stok"
                                    className="
                                        w-full
                                        px-4 py-2
                                        border
                                        border-gray-300
                                        rounded-lg
                                        focus:outline-none
                                        focus:ring-2
                                        focus:ring-emerald-500
                                    "
                                />

                                <div className="flex gap-2 mt-2">
                                    {[5, 10, 25, 50].map((preset) => (
                                        <button
                                            key={preset}
                                            type="button"
                                            onClick={() => {
                                                setStockError("");
                                                setStockQuantity((prev) =>
                                                    String((Number(prev) || 0) + preset)
                                                );
                                            }}
                                            className="px-2.5 py-1 text-xs font-medium bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md transition cursor-pointer"
                                        >
                                            +{preset}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="mb-6 p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-between text-sm">
                                <span className="text-emerald-800 font-medium">
                                    Estimasi Stok Setelah Restock
                                </span>
                                <span className="font-bold text-emerald-700">
                                    {Number(stockTarget.stock) +
                                        Math.max(Number(stockQuantity) || 0, 0)}
                                </span>
                            </div>

                            <div className="flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={closeStockModal}
                                    disabled={stockSubmitting}
                                    className="
                                        px-4 py-2
                                        border
                                        border-gray-300
                                        rounded-lg
                                        hover:bg-gray-100
                                        cursor-pointer
                                    "
                                >
                                    Batal
                                </button>

                                <button
                                    type="submit"
                                    disabled={stockSubmitting}
                                    className="
                                        px-4 py-2
                                        bg-emerald-600
                                        text-white
                                        font-medium
                                        rounded-lg
                                        hover:bg-emerald-700
                                        disabled:opacity-50
                                        cursor-pointer
                                    "
                                >
                                    {stockSubmitting ? "Menyimpan..." : "Simpan Stok"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

        </>
    )
}