import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { daysAgoISO, money } from "../lib/data.js";

function ChartPanel({ title, hint, empty, children }) {
  return (
    <article className="panel px-5 py-4">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="text-base font-bold">{title}</h2>
        {hint && <span className="text-xs text-ink-soft">{hint}</span>}
      </div>
      {empty ? <p className="py-10 text-center text-sm text-ink-soft">مفيش بيانات كفاية للرسم.</p> : children}
    </article>
  );
}

export default function Charts({ products, transactions }) {
  const byCategory = Object.values(
    products.reduce((groups, product) => {
      const value = product.qty * product.price;
      groups[product.category] = groups[product.category] || { name: product.category, value: 0 };
      groups[product.category].value += value;
      return groups;
    }, {})
  ).sort((a, b) => b.value - a.value);

  const days = Array.from({ length: 7 }, (_, index) => daysAgoISO(6 - index));

  const daily = days.map((day) => ({
    day: day.slice(5),
    qty: transactions
      .filter((transaction) => transaction.type === "out" && transaction.date === day)
      .reduce((sum, transaction) => sum + transaction.qty, 0)
  }));

  const hasDaily = daily.some((entry) => entry.qty > 0);

  return (
    <section className="grid gap-3 lg:grid-cols-2">
      <ChartPanel title="قيمة المخزون حسب التصنيف" empty={byCategory.length === 0}>
        <div className="h-56 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byCategory} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
              <CartesianGrid vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} tickLine={false} axisLine={false} interval={0} />
              <YAxis
                tick={{ fontSize: 11, fill: "#64748b" }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(value) => (value >= 1000 ? `${Math.round(value / 1000)}k` : value)}
              />
              <Tooltip
                formatter={(value) => [money(value), "قيمة المخزون"]}
                contentStyle={{ fontFamily: "Cairo, sans-serif", fontSize: 12, borderRadius: 8, borderColor: "#e2e8f0" }}
              />
              <Bar dataKey="value" fill="#2f4b8f" radius={[6, 6, 0, 0]} maxBarSize={54} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartPanel>

      <ChartPanel title="الحركة اليومية" hint="آخر 7 أيام" empty={!hasDaily}>
        <div className="h-56 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={daily} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
              <CartesianGrid vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#64748b" }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#64748b" }} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip
                formatter={(value) => [value, "قطعة خرجت"]}
                contentStyle={{ fontFamily: "Cairo, sans-serif", fontSize: 12, borderRadius: 8, borderColor: "#e2e8f0" }}
              />
              <Line type="monotone" dataKey="qty" stroke="#1c7c54" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </ChartPanel>
    </section>
  );
}
