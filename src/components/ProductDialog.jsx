import { useEffect, useRef, useState } from "react";

const empty = { name: "", sku: "", category: "", qty: 0, price: "", minQty: 5 };

export default function ProductDialog({ open, product, categories, onClose, onSave }) {
  const [values, setValues] = useState(empty);
  const [errors, setErrors] = useState({});
  const firstField = useRef(null);

  useEffect(() => {
    if (!open) return;
    setValues(product ? { ...product } : empty);
    setErrors({});
    window.setTimeout(() => firstField.current?.focus(), 30);
  }, [open, product]);

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event) {
      if (event.key === "Escape") onClose();
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  function update(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    const found = {};

    if (values.name.trim().length < 2) found.name = "اكتب اسم المنتج.";
    if (!values.category.trim()) found.category = "اكتب التصنيف.";
    if (!Number.isFinite(Number(values.qty)) || Number(values.qty) < 0) found.qty = "الكمية لازم تكون صفر أو أكتر.";
    if (!Number.isFinite(Number(values.price)) || Number(values.price) <= 0) found.price = "اكتب سعر أكبر من صفر.";
    if (!Number.isFinite(Number(values.minQty)) || Number(values.minQty) < 0) found.minQty = "حد الطلب لازم يكون صفر أو أكتر.";

    setErrors(found);
    if (Object.keys(found).length > 0) return;

    onSave({
      ...values,
      name: values.name.trim(),
      sku: values.sku.trim(),
      category: values.category.trim(),
      qty: Number(values.qty),
      price: Number(values.price),
      minQty: Number(values.minQty)
    });
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#141e32]/50 p-4" role="presentation" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        className="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="dialog-title" className="text-lg font-bold">
          {product ? "تعديل المنتج" : "منتج جديد"}
        </h2>

        <form onSubmit={handleSubmit} className="mt-4" noValidate>
          <div className="mb-3.5">
            <label htmlFor="name" className="field-label">
              اسم المنتج
            </label>
            <input
              id="name"
              ref={firstField}
              className={`field-input ${errors.name ? "border-bad-600 bg-bad-50/40" : ""}`}
              value={values.name}
              onChange={(event) => update("name", event.target.value)}
            />
            {errors.name && <p className="mt-1 text-xs text-bad-600">{errors.name}</p>}
          </div>

          <div className="mb-3.5 grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="sku" className="field-label">
                الكود
              </label>
              <input
                id="sku"
                dir="ltr"
                placeholder="SKU-100"
                className="field-input"
                value={values.sku}
                onChange={(event) => update("sku", event.target.value)}
              />
            </div>
            <div>
              <label htmlFor="category" className="field-label">
                التصنيف
              </label>
              <input
                id="category"
                list="categories"
                className={`field-input ${errors.category ? "border-bad-600 bg-bad-50/40" : ""}`}
                value={values.category}
                onChange={(event) => update("category", event.target.value)}
              />
              <datalist id="categories">
                {categories.map((category) => (
                  <option key={category} value={category} />
                ))}
              </datalist>
              {errors.category && <p className="mt-1 text-xs text-bad-600">{errors.category}</p>}
            </div>
          </div>

          <div className="mb-3.5 grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="qty" className="field-label">
                الكمية
              </label>
              <input
                id="qty"
                type="number"
                min="0"
                step="1"
                className={`field-input ${errors.qty ? "border-bad-600 bg-bad-50/40" : ""}`}
                value={values.qty}
                onChange={(event) => update("qty", event.target.value)}
              />
              {errors.qty && <p className="mt-1 text-xs text-bad-600">{errors.qty}</p>}
            </div>
            <div>
              <label htmlFor="price" className="field-label">
                السعر
              </label>
              <input
                id="price"
                type="number"
                min="0"
                step="0.5"
                className={`field-input ${errors.price ? "border-bad-600 bg-bad-50/40" : ""}`}
                value={values.price}
                onChange={(event) => update("price", event.target.value)}
              />
              {errors.price && <p className="mt-1 text-xs text-bad-600">{errors.price}</p>}
            </div>
            <div>
              <label htmlFor="minQty" className="field-label">
                حد الطلب
              </label>
              <input
                id="minQty"
                type="number"
                min="0"
                step="1"
                className={`field-input ${errors.minQty ? "border-bad-600 bg-bad-50/40" : ""}`}
                value={values.minQty}
                onChange={(event) => update("minQty", event.target.value)}
              />
              {errors.minQty && <p className="mt-1 text-xs text-bad-600">{errors.minQty}</p>}
            </div>
          </div>

          <div className="mt-5 flex justify-end gap-2.5">
            <button type="button" onClick={onClose} className="btn-ghost">
              إلغاء
            </button>
            <button type="submit" className="btn-primary">
              حفظ
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
