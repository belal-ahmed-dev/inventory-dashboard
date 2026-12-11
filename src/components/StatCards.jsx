import { money, statusOf } from "../lib/data.js";

export default function StatCards({ products, transactions }) {
  const stockValue = products.reduce((sum, product) => sum + product.qty * product.price, 0);
  const lowCount = products.filter((product) => statusOf(product) !== "ok").length;
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 6);
  const from = weekAgo.toISOString().slice(0, 10);
  const sold = transactions
    .filter((transaction) => transaction.type === "out" && transaction.date >= from)
    .reduce((sum, transaction) => sum + transaction.qty, 0);

  const cards = [
    { label: "عدد المنتجات", value: products.length.toLocaleString("en-US"), note: "منتج مسجل" },
    { label: "قيمة المخزون", value: money(stockValue), note: "سعر البيع × الكمية" },
    { label: "تحت حد الطلب", value: lowCount.toLocaleString("en-US"), note: "محتاج إعادة طلب" },
    { label: "مبيعات آخر 7 أيام", value: sold.toLocaleString("en-US"), note: "قطعة خرجت من المخزن" }
  ];

  return (
    <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="ملخص المخزون">
      {cards.map((card) => (
        <article key={card.label} className="panel px-5 py-4">
          <p className="text-sm text-ink-soft">{card.label}</p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums leading-tight">{card.value}</p>
          <p className="mt-1 text-xs text-ink-soft">{card.note}</p>
        </article>
      ))}
    </section>
  );
}
