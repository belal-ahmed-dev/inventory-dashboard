const STORAGE_KEY = "inventory-dashboard-v2";

export const CURRENCY = "ج.م";

export const STATUS_TEXT = { ok: "متوفر", low: "قريب من الحد", out: "خلص" };

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function daysAgoISO(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().slice(0, 10);
}

export function statusOf(product) {
  if (product.qty <= 0) return "out";
  if (product.qty <= product.minQty) return "low";
  return "ok";
}

export function money(value) {
  const amount = Math.round(value).toLocaleString("en-US");
  // isolate marks keep the number and the currency in a readable order inside RTL text
  return `\u2066${amount} ${CURRENCY}\u2069`;
}

export function newId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;
}

function seed() {
  const products = [
    { name: "سماعة بلوتوث لاسلكية", sku: "ELC-101", category: "إلكترونيات", qty: 42, price: 850, minQty: 10 },
    { name: "شاحن سريع 25 وات", sku: "ELC-102", category: "إلكترونيات", qty: 8, price: 320, minQty: 15 },
    { name: "كابل USB-C متر", sku: "ELC-103", category: "إلكترونيات", qty: 0, price: 90, minQty: 20 },
    { name: "دفتر ملاحظات A5", sku: "OFF-201", category: "مستلزمات مكتبية", qty: 130, price: 45, minQty: 40 },
    { name: "طقم أقلام جاف 12 قلم", sku: "OFF-202", category: "مستلزمات مكتبية", qty: 26, price: 60, minQty: 30 },
    { name: "ملف أوراق بلاستيك", sku: "OFF-203", category: "مستلزمات مكتبية", qty: 74, price: 25, minQty: 25 },
    { name: "ترمس مياه 1 لتر", sku: "HOM-301", category: "أدوات منزلية", qty: 19, price: 210, minQty: 10 },
    { name: "طقم أكواب زجاج 6 قطع", sku: "HOM-302", category: "أدوات منزلية", qty: 5, price: 175, minQty: 8 },
    { name: "شامبو 400 مل", sku: "CAR-401", category: "عناية شخصية", qty: 61, price: 130, minQty: 20 },
    { name: "معجون أسنان 100 مل", sku: "CAR-402", category: "عناية شخصية", qty: 12, price: 55, minQty: 25 }
  ].map((product) => ({ ...product, id: newId("p"), updatedAt: todayISO() }));

  const transactions = [];
  const pattern = [6, 3, 9, 4, 11, 2, 7];

  pattern.forEach((count, dayIndex) => {
    products.slice(0, 5).forEach((product, index) => {
      if ((dayIndex + index) % 3 === 0) {
        transactions.push({
          id: newId("t"),
          productId: product.id,
          type: "out",
          qty: Math.max(1, Math.round(count / (index + 2))),
          date: daysAgoISO(6 - dayIndex)
        });
      }
    });
  });

  return { products, transactions };
}

export function saveData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (error) {
    return false;
  }
}

export function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.products)) {
        return {
          data: { products: parsed.products, transactions: parsed.transactions || [] },
          storage: true
        };
      }
    }
  } catch (error) {
    return { data: seed(), storage: false };
  }

  const fresh = seed();
  saveData(fresh);
  return { data: fresh, storage: true };
}

export function toCsv(products) {
  const rows = [["المنتج", "الكود", "التصنيف", "الكمية", "السعر", "القيمة", "الحالة"]];

  products.forEach((product) => {
    rows.push([
      product.name,
      product.sku,
      product.category,
      product.qty,
      product.price,
      product.qty * product.price,
      STATUS_TEXT[statusOf(product)]
    ]);
  });

  return "\uFEFF" + rows
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\r\n");
}
