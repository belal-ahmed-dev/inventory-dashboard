"use strict";

const express = require("express");
const path = require("path");
const store = require("./store");

const app = express();
const PORT = process.env.PORT || 4000;

app.use(express.json({ limit: "200kb" }));

// The static demo is served from the same folder, so local dev needs no second server.
app.use(express.static(path.join(__dirname, "..")));

function today() {
  return new Date().toISOString().slice(0, 10);
}

function statusOf(product) {
  if (product.qty <= 0) return "out";
  if (product.qty <= product.minQty) return "low";
  return "ok";
}

function fail(res, status, code, message, fields) {
  const body = { error: { code, message } };
  if (fields) body.error.fields = fields;
  return res.status(status).json(body);
}

function validate(body) {
  const fields = {};
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const category = typeof body.category === "string" ? body.category.trim() : "";
  const sku = typeof body.sku === "string" ? body.sku.trim() : "";
  const qty = Number(body.qty);
  const price = Number(body.price);
  const minQty = body.minQty === undefined ? 0 : Number(body.minQty);

  if (name.length < 2) fields.name = "اسم المنتج مطلوب، حرفين على الأقل.";
  if (!category) fields.category = "التصنيف مطلوب.";
  if (!Number.isFinite(qty) || qty < 0) fields.qty = "الكمية لازم تكون رقم صفر أو أكتر.";
  if (!Number.isFinite(price) || price <= 0) fields.price = "السعر لازم يكون رقم أكبر من صفر.";
  if (!Number.isFinite(minQty) || minQty < 0) fields.minQty = "حد الطلب لازم يكون رقم صفر أو أكتر.";

  return {
    fields,
    value: { name, sku, category, qty, price, minQty }
  };
}

app.get("/api/products", (req, res) => {
  const data = store.read();
  const search = String(req.query.search || "").trim().toLowerCase();
  const category = String(req.query.category || "").trim();
  const status = String(req.query.status || "").trim();
  const sort = String(req.query.sort || "name");
  const dir = String(req.query.dir || "asc") === "desc" ? "desc" : "asc";

  let rows = data.products.map((product) => ({ ...product, value: product.qty * product.price, status: statusOf(product) }));

  if (search) {
    rows = rows.filter((product) => (product.name + " " + product.sku).toLowerCase().includes(search));
  }
  if (category) rows = rows.filter((product) => product.category === category);
  if (status) rows = rows.filter((product) => product.status === status);

  const sortable = ["name", "qty", "price", "value", "category"];
  const key = sortable.includes(sort) ? sort : "name";

  rows.sort((a, b) => {
    if (typeof a[key] === "number") {
      return dir === "asc" ? a[key] - b[key] : b[key] - a[key];
    }
    const result = String(a[key]).localeCompare(String(b[key]), "ar");
    return dir === "asc" ? result : -result;
  });

  res.json({ data: rows, meta: { total: rows.length } });
});

app.get("/api/products/:id", (req, res) => {
  const data = store.read();
  const product = data.products.find((item) => item.id === req.params.id);
  if (!product) return fail(res, 404, "not_found", "المنتج مش موجود.");
  return res.json({ data: { ...product, value: product.qty * product.price, status: statusOf(product) } });
});

app.post("/api/products", (req, res) => {
  const { fields, value } = validate(req.body || {});
  if (Object.keys(fields).length) {
    return fail(res, 400, "validation_failed", "في بيانات ناقصة أو غلط.", fields);
  }

  const data = store.read();
  const duplicate = data.products.find((product) => product.sku && product.sku === value.sku);
  if (value.sku && duplicate) {
    return fail(res, 409, "duplicate_sku", "الكود ده مستخدم لمنتج تاني.");
  }

  const product = {
    id: store.nextId(data),
    ...value,
    createdAt: today(),
    updatedAt: today()
  };

  data.products.push(product);
  if (value.qty > 0) {
    data.transactions.push({
      id: "t-" + Date.now(),
      productId: product.id,
      type: "in",
      qty: value.qty,
      date: today()
    });
  }

  store.write(data);
  return res.status(201).json({ data: { ...product, value: product.qty * product.price, status: statusOf(product) } });
});

app.put("/api/products/:id", (req, res) => {
  const { fields, value } = validate(req.body || {});
  if (Object.keys(fields).length) {
    return fail(res, 400, "validation_failed", "في بيانات ناقصة أو غلط.", fields);
  }

  const data = store.read();
  const index = data.products.findIndex((item) => item.id === req.params.id);
  if (index === -1) return fail(res, 404, "not_found", "المنتج مش موجود.");

  const before = data.products[index];
  const updated = { ...before, ...value, updatedAt: today() };
  data.products[index] = updated;

  if (updated.qty !== before.qty) {
    data.transactions.push({
      id: "t-" + Date.now(),
      productId: updated.id,
      type: updated.qty > before.qty ? "in" : "out",
      qty: Math.abs(updated.qty - before.qty),
      date: today()
    });
  }

  store.write(data);
  return res.json({ data: { ...updated, value: updated.qty * updated.price, status: statusOf(updated) } });
});

app.delete("/api/products/:id", (req, res) => {
  const data = store.read();
  const exists = data.products.some((item) => item.id === req.params.id);
  if (!exists) return fail(res, 404, "not_found", "المنتج مش موجود.");

  data.products = data.products.filter((item) => item.id !== req.params.id);
  data.transactions = data.transactions.filter((item) => item.productId !== req.params.id);
  store.write(data);
  return res.status(204).send();
});

app.post("/api/products/:id/stock", (req, res) => {
  const type = req.body && req.body.type;
  const qty = Number(req.body && req.body.qty);

  if (type !== "in" && type !== "out") {
    return fail(res, 400, "validation_failed", "النوع لازم يكون in أو out.", { type: "قيمة غير مسموحة." });
  }
  if (!Number.isFinite(qty) || qty <= 0) {
    return fail(res, 400, "validation_failed", "الكمية لازم تكون رقم أكبر من صفر.", { qty: "رقم أكبر من صفر." });
  }

  const data = store.read();
  const product = data.products.find((item) => item.id === req.params.id);
  if (!product) return fail(res, 404, "not_found", "المنتج مش موجود.");

  if (type === "out" && qty > product.qty) {
    return fail(res, 409, "insufficient_stock", "الكمية المطلوبة أكبر من المتاح في المخزن.", {
      available: product.qty
    });
  }

  product.qty = type === "in" ? product.qty + qty : product.qty - qty;
  product.updatedAt = today();

  data.transactions.push({
    id: "t-" + Date.now(),
    productId: product.id,
    type,
    qty,
    date: today()
  });

  store.write(data);
  return res.json({ data: { ...product, value: product.qty * product.price, status: statusOf(product) } });
});

app.get("/api/transactions", (req, res) => {
  const days = Math.min(Math.max(Number(req.query.days) || 7, 1), 90);
  const from = new Date();
  from.setDate(from.getDate() - (days - 1));
  const fromISO = from.toISOString().slice(0, 10);

  const data = store.read();
  const rows = data.transactions.filter((transaction) => transaction.date >= fromISO);
  return res.json({ data: rows, meta: { days, total: rows.length } });
});

app.get("/api/stats", (req, res) => {
  const data = store.read();
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 6);
  const fromISO = weekAgo.toISOString().slice(0, 10);

  const totalValue = data.products.reduce((sum, product) => sum + product.qty * product.price, 0);
  const lowCount = data.products.filter((product) => statusOf(product) !== "ok").length;
  const soldThisWeek = data.transactions
    .filter((transaction) => transaction.type === "out" && transaction.date >= fromISO)
    .reduce((sum, transaction) => sum + transaction.qty, 0);

  return res.json({
    data: {
      products: data.products.length,
      stockValue: totalValue,
      lowStock: lowCount,
      soldThisWeek
    }
  });
});

app.use("/api", (req, res) => fail(res, 404, "not_found", "المسار مش موجود."));

app.use((error, req, res, next) => {
  if (error && error.type === "entity.parse.failed") {
    return fail(res, 400, "invalid_json", "الجسم المرسل مش JSON صحيح.");
  }
  console.error(error);
  return fail(res, 500, "internal_error", "حصل خطأ غير متوقع في السيرفر.");
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log("Inventory API on http://localhost:" + PORT);
  });
}

module.exports = app;
