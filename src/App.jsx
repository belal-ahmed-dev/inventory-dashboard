import { useEffect, useMemo, useState } from "react";
import StatCards from "./components/StatCards.jsx";
import Charts from "./components/Charts.jsx";
import ProductsTable from "./components/ProductsTable.jsx";
import ProductDialog from "./components/ProductDialog.jsx";
import {
  loadData,
  newId,
  saveData,
  statusOf,
  todayISO,
  toCsv
} from "./lib/data.js";

function sortRows(rows, sort) {
  const sorted = [...rows].sort((a, b) => {
    if (sort.key === "value") {
      return sort.dir === "asc"
        ? a.qty * a.price - b.qty * b.price
        : b.qty * b.price - a.qty * a.price;
    }
    if (sort.key === "qty" || sort.key === "price") {
      return sort.dir === "asc" ? a[sort.key] - b[sort.key] : b[sort.key] - a[sort.key];
    }
    const result = String(a[sort.key] || "").localeCompare(String(b[sort.key] || ""), "ar");
    return sort.dir === "asc" ? result : -result;
  });

  return sorted;
}

export default function App() {
  const [loading, setLoading] = useState(true);
  const [storageWorks, setStorageWorks] = useState(true);
  const [data, setData] = useState({ products: [], transactions: [] });
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState({ key: "name", dir: "asc" });
  const [dialog, setDialog] = useState({ open: false, productId: null });
  const [toast, setToast] = useState("");

  useEffect(() => {
    const loaded = loadData();
    setData(loaded.data);
    setStorageWorks(loaded.storage);
    const timer = window.setTimeout(() => setLoading(false), 350);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(""), 2400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function commit(next) {
    setData(next);
    if (!saveData(next)) setStorageWorks(false);
  }

  const categories = useMemo(() => {
    const list = [];
    data.products.forEach((product) => {
      if (product.category && !list.includes(product.category)) list.push(product.category);
    });
    return list.sort((a, b) => a.localeCompare(b, "ar"));
  }, [data.products]);

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();

    const filtered = data.products.filter((product) => {
      if (term && !`${product.name} ${product.sku}`.toLowerCase().includes(term)) return false;
      if (category && product.category !== category) return false;
      if (status && statusOf(product) !== status) return false;
      return true;
    });

    return sortRows(filtered, sort);
  }, [data.products, search, category, status, sort]);

  function handleSort(key) {
    setSort((current) =>
      current.key === key ? { key, dir: current.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }
    );
  }

  function adjustQty(productId, delta) {
    const product = data.products.find((item) => item.id === productId);
    if (!product) return;
    if (delta < 0 && product.qty === 0) {
      setToast("الكمية صفر بالفعل");
      return;
    }

    const products = data.products.map((item) =>
      item.id === productId ? { ...item, qty: Math.max(0, item.qty + delta), updatedAt: todayISO() } : item
    );

    const transactions = [
      ...data.transactions,
      {
        id: newId("t"),
        productId,
        type: delta > 0 ? "in" : "out",
        qty: Math.abs(delta),
        date: todayISO()
      }
    ];

    commit({ products, transactions });
  }

  function removeProduct(productId) {
    const product = data.products.find((item) => item.id === productId);
    if (!product) return;
    if (!window.confirm(`تحذف "${product.name}" من المخزون؟`)) return;

    commit({
      products: data.products.filter((item) => item.id !== productId),
      transactions: data.transactions.filter((item) => item.productId !== productId)
    });
    setToast("تم حذف المنتج");
  }

  function saveProduct(values) {
    if (dialog.productId) {
      const before = data.products.find((item) => item.id === dialog.productId);
      const products = data.products.map((item) =>
        item.id === dialog.productId ? { ...item, ...values, updatedAt: todayISO() } : item
      );

      const transactions =
        before && before.qty !== values.qty
          ? [
              ...data.transactions,
              {
                id: newId("t"),
                productId: before.id,
                type: values.qty > before.qty ? "in" : "out",
                qty: Math.abs(values.qty - before.qty),
                date: todayISO()
              }
            ]
          : data.transactions;

      commit({ products, transactions });
      setToast("تم تحديث المنتج");
    } else {
      const created = { ...values, id: newId("p"), updatedAt: todayISO() };
      const transactions =
        values.qty > 0
          ? [
              ...data.transactions,
              { id: newId("t"), productId: created.id, type: "in", qty: values.qty, date: todayISO() }
            ]
          : data.transactions;

      commit({ products: [...data.products, created], transactions });
      setToast("تمت إضافة المنتج");
    }

    setDialog({ open: false, productId: null });
  }

  function exportCsv() {
    const csv = toCsv(rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `inventory-${todayISO()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setToast(`تم تصدير ${rows.length} منتج`);
  }

  const editing = data.products.find((item) => item.id === dialog.productId) || null;

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-line bg-panel">
        <div className="mx-auto flex min-h-[70px] max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3">
          <div className="flex items-center gap-3">
            <span className="h-10 w-10 rounded-xl bg-gradient-to-br from-brand-600 to-[#5b7ac4]" aria-hidden="true" />
            <span className="leading-tight">
              <strong className="block text-base font-bold">لوحة المخزون</strong>
              <small className="text-xs text-ink-soft">إدارة المنتجات والحركة اليومية</small>
            </span>
          </div>
          <div className="flex w-full gap-2.5 sm:w-auto">
            <button type="button" onClick={exportCsv} className="btn-ghost flex-1 sm:flex-none">
              تصدير CSV
            </button>
            <button
              type="button"
              onClick={() => setDialog({ open: true, productId: null })}
              className="btn-primary flex-1 sm:flex-none"
            >
              + منتج جديد
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-3 px-5 py-5">
        {!storageWorks && (
          <p className="rounded-xl border border-[#ecd4b4] bg-warn-50 px-4 py-3 text-sm text-[#6f4412]">
            المتصفح مش مسموح له يحفظ البيانات، فالتغييرات هتضيع لما تقفل الصفحة.
          </p>
        )}

        <StatCards products={data.products} transactions={data.transactions} />
        <Charts products={data.products} transactions={data.transactions} />

        <section className="panel overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3.5">
            <div className="min-w-[220px] flex-1">
              <label htmlFor="search" className="sr-only">
                بحث
              </label>
              <input
                id="search"
                type="search"
                placeholder="ابحث بالاسم أو الكود"
                className="field-input"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <div className="flex flex-1 gap-2.5">
              <label htmlFor="category" className="sr-only">
                التصنيف
              </label>
              <select
                id="category"
                className="field-input"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                <option value="">كل التصنيفات</option>
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>

              <label htmlFor="status" className="sr-only">
                الحالة
              </label>
              <select
                id="status"
                className="field-input"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                <option value="">كل الحالات</option>
                <option value="ok">متوفر</option>
                <option value="low">قريب من الحد</option>
                <option value="out">خلص</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="space-y-2 p-4" aria-busy="true" aria-label="جاري تحميل البيانات">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="h-9 animate-pulse rounded-lg bg-[#eef1f6]" />
              ))}
            </div>
          ) : (
            <ProductsTable
              rows={rows}
              total={data.products.length}
              sort={sort}
              onSort={handleSort}
              onAdjust={adjustQty}
              onEdit={(id) => setDialog({ open: true, productId: id })}
              onDelete={removeProduct}
            />
          )}
        </section>

        <footer className="flex flex-wrap justify-between gap-2 pb-6 text-xs text-ink-soft">
          <p>
            البيانات تجريبية وبتتحفظ في متصفحك بس. فيه API جاهز في مجلد <code dir="ltr">server</code> لو حبيت تربطها بقاعدة بيانات.
          </p>
          <p>{data.products.length} منتج في المخزن</p>
        </footer>
      </main>

      <ProductDialog
        open={dialog.open}
        product={editing}
        categories={categories}
        onClose={() => setDialog({ open: false, productId: null })}
        onSave={saveProduct}
      />

      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-none fixed inset-x-0 bottom-6 z-50 mx-auto w-fit rounded-full bg-ink px-5 py-2.5 text-sm text-white transition ${
          toast ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
        }`}
      >
        {toast}
      </div>
    </div>
  );
}
