"use strict";

const fs = require("fs");
const path = require("path");

const DB_PATH = process.env.DB_PATH || path.join(__dirname, "db.json");

function read() {
  try {
    const raw = fs.readFileSync(DB_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return {
      products: Array.isArray(parsed.products) ? parsed.products : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      counter: typeof parsed.counter === "number" ? parsed.counter : parsed.products.length
    };
  } catch (error) {
    if (error.code === "ENOENT") {
      return { products: [], transactions: [], counter: 0 };
    }
    throw error;
  }
}

function write(data) {
  const temp = DB_PATH + ".tmp";
  fs.writeFileSync(temp, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(temp, DB_PATH);
}

function nextId(data) {
  data.counter = (data.counter || 0) + 1;
  return "p-" + String(data.counter).padStart(4, "0");
}

module.exports = { read, write, nextId, DB_PATH };
