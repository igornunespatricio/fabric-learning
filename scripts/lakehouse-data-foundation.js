const fs = require("node:fs");
const path = require("node:path");

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function loadFixture(fixtureDir) {
  return {
    stores: readJson(path.join(fixtureDir, "stores.json")),
    products: readJson(path.join(fixtureDir, "products.json")),
    sales: readJson(path.join(fixtureDir, "sales.json")),
  };
}

function assertUnique(rows, key, label) {
  const seen = new Set();
  for (const row of rows) {
    if (seen.has(row[key])) {
      throw new Error(`duplicate ${label}: ${row[key]}`);
    }
    seen.add(row[key]);
  }
}

function buildDataset(fixture) {
  if (!fixture || !Array.isArray(fixture.stores) ||
      !Array.isArray(fixture.products) || !Array.isArray(fixture.sales)) {
    throw new Error("fixture must contain stores, products, and sales arrays");
  }

  assertUnique(fixture.stores, "store_id", "store_id");
  assertUnique(fixture.products, "product_id", "product_id");
  assertUnique(fixture.sales, "sale_id", "sale_id");

  const dim_store = fixture.stores
    .map(({ store_id, store_name, region }) => ({ store_id, store_name, region }))
    .sort((a, b) => a.store_id.localeCompare(b.store_id));
  const dim_product = fixture.products
    .map(({ product_id, product_name, category, unit_price }) =>
      ({ product_id, product_name, category, unit_price }))
    .sort((a, b) => a.product_id.localeCompare(b.product_id));

  const stores = new Map(dim_store.map((row) => [row.store_id, row]));
  const products = new Map(
    fixture.products.map((row) => [row.product_id, row]),
  );

  const fact_sales = fixture.sales
    .map((sale) => {
      if (!stores.has(sale.store_id)) {
        throw new Error(`unknown store_id: ${sale.store_id}`);
      }
      const product = products.get(sale.product_id);
      if (!product) {
        throw new Error(`unknown product_id: ${sale.product_id}`);
      }
      if (!Number.isInteger(sale.quantity) || sale.quantity <= 0) {
        throw new Error("quantity must be a positive integer");
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(sale.sale_date)) {
        throw new Error(`invalid sale_date: ${sale.sale_date}`);
      }
      if (typeof product.unit_price !== "number" || product.unit_price < 0) {
        throw new Error(`invalid unit_price for product_id: ${sale.product_id}`);
      }

      return {
        sale_id: sale.sale_id,
        sale_date: sale.sale_date,
        store_id: sale.store_id,
        product_id: sale.product_id,
        quantity: sale.quantity,
        gross_amount: Number((sale.quantity * product.unit_price).toFixed(2)),
      };
    })
    .sort((a, b) => a.sale_id.localeCompare(b.sale_id));

  return { dim_store, dim_product, fact_sales };
}

function validateDataset(dataset) {
  const tableNames = ["dim_store", "dim_product", "fact_sales"];
  for (const tableName of tableNames) {
    if (!Array.isArray(dataset[tableName])) {
      throw new Error(`missing table: ${tableName}`);
    }
  }
  return {
    tables: tableNames,
    rows: Object.fromEntries(
      tableNames.map((tableName) => [tableName, dataset[tableName].length]),
    ),
  };
}

function main() {
  const fixtureDir = path.join(__dirname, "..", "data", "lakehouse");
  const dataset = buildDataset(loadFixture(fixtureDir));
  const outputJson = process.argv.includes("--json");
  if (outputJson) {
    process.stdout.write(`${JSON.stringify(dataset, null, 2)}\n`);
  } else {
    process.stdout.write(`${JSON.stringify(validateDataset(dataset), null, 2)}\n`);
  }
}

if (require.main === module) {
  main();
}

module.exports = { buildDataset, loadFixture, validateDataset };
