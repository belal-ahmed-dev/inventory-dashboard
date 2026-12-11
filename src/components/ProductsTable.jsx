import { money, statusOf, STATUS_TEXT } from "../lib/data.js";

const BADGE = {
  ok: "bg-ok-50 text-ok-600",
  low: "bg-warn-50 text-warn-600",
  out: "bg-bad-50 text-bad-600"
};

const columns = [
  { key: "name", label: "المنتج", sortable: true },
  { key: "sku", label: "الكود" },
  { key: "category", label: "التصنيف" },
  { key: "qty", label: "الكمية", sortable: true, numeric: true },
  { key: "price", label: "السعر", sortable: true, numeric: true },
  { key: "value", label: "القيمة", sortable: true, numeric: true },
  { key: "status", label: "الحالة" },
  { key: "actions", label: "حركة" }
];

export default function ProductsTable({ rows, total, sort, onSort, onAdjust, onEdit, onDelete }) {
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] border-collapse text-sm sm:min-w-[760px]">
          <caption className="sr-only">قائمة المنتجات</caption>
          <thead>
            <tr className="bg-[#fafbfd] text-xs text-ink-soft">
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={`whitespace-nowrap px-4 py-3 text-start font-semibold ${
                    column.key === "sku" || column.key === "category" || column.key === "value" ? "hidden sm:table-cell" : ""
                  }`}
                >
                  {column.sortable ? (
                    <button
                      type="button"
                      onClick={() => onSort(column.key)}
                      className="font-semibold hover:text-brand-600"
                      aria-label={`ترتيب حسب ${column.label}`}
                    >
                      {column.label}
                      <span className="ms-1 text-[0.7rem] text-ink-soft/70">
                        {sort.key === column.key ? (sort.dir === "asc" ? "↑" : "↓") : "↕"}
                      </span>
                    </button>
                  ) : (
                    column.label
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((product) => {
              const status = statusOf(product);
              return (
                <tr key={product.id} className="border-b border-line last:border-0 hover:bg-[#fafbfd]">
                  <td className="px-4 py-3 font-semibold">{product.name}</td>
                  <td className="hidden whitespace-nowrap px-4 py-3 text-xs text-ink-soft sm:table-cell" dir="ltr">
                    {product.sku || "-"}
                  </td>
                  <td className="hidden whitespace-nowrap px-4 py-3 sm:table-cell">{product.category}</td>
                  <td className="px-4 py-3 tabular-nums">{product.qty}</td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums">{money(product.price)}</td>
                  <td className="hidden whitespace-nowrap px-4 py-3 tabular-nums sm:table-cell">
                    {money(product.qty * product.price)}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${BADGE[status]}`}>
                      {STATUS_TEXT[status]}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => onAdjust(product.id, 1)}
                        className="rounded-lg border border-line px-2.5 py-1 text-xs hover:bg-brand-50"
                        aria-label={`زيادة كمية ${product.name}`}
                      >
                        +
                      </button>
                      <button
                        type="button"
                        onClick={() => onAdjust(product.id, -1)}
                        className="rounded-lg border border-line px-2.5 py-1 text-xs hover:bg-brand-50"
                        aria-label={`خصم كمية ${product.name}`}
                      >
                        −
                      </button>
                      <button
                        type="button"
                        onClick={() => onEdit(product.id)}
                        className="rounded-lg border border-line px-2.5 py-1 text-xs hover:bg-brand-50"
                      >
                        تعديل
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(product.id)}
                        className="rounded-lg border border-line px-2.5 py-1 text-xs text-bad-600 hover:border-[#f0c9c6] hover:bg-bad-50"
                      >
                        حذف
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {rows.length === 0 && (
        <p className="px-4 py-10 text-center text-sm text-ink-soft">
          مفيش منتجات مطابقة للبحث أو الفلتر الحالي.
        </p>
      )}

      <p className="border-t border-line px-4 py-3 text-xs text-ink-soft">
        عرض {rows.length} من {total} منتج، وقيمة المعروض{" "}
        {money(rows.reduce((sum, product) => sum + product.qty * product.price, 0))}
      </p>
    </div>
  );
}
