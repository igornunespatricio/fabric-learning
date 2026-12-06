const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const {
  buildDataset,
  loadFixture,
  validateDataset,
} = require("../scripts/lakehouse-data-foundation");

const fixtureDir = path.join(__dirname, "..", "data", "lakehouse");

test("Lakehouse fixture builds deterministic dimension and fact tables", () => {
  const fixture = loadFixture(fixtureDir);
  const first = buildDataset(fixture);
  const second = buildDataset(loadFixture(fixtureDir));

  assert.deepEqual(second, first);
  assert.deepEqual(validateDataset(first), {
    tables: ["dim_store", "dim_product", "fact_sales"],
    rows: { dim_store: 2, dim_product: 3, fact_sales: 6 },
  });
});

test("Lakehouse output schemas and relationships are explicit", () => {
  const dataset = buildDataset(loadFixture(fixtureDir));

  assert.deepEqual(Object.keys(dataset.dim_store[0]).sort(), [
    "region",
    "store_id",
    "store_name",
  ]);
  assert.deepEqual(Object.keys(dataset.dim_product[0]).sort(), [
    "category",
    "product_id",
    "product_name",
    "unit_price",
  ]);
  assert.deepEqual(Object.keys(dataset.fact_sales[0]).sort(), [
    "gross_amount",
    "product_id",
    "quantity",
    "sale_date",
    "sale_id",
    "store_id",
  ]);

  assert.equal(
    dataset.fact_sales.every((sale) =>
      dataset.dim_store.some((store) => store.store_id === sale.store_id),
    ),
    true,
  );
  assert.equal(
    dataset.fact_sales.every((sale) =>
      dataset.dim_product.some(
        (product) => product.product_id === sale.product_id,
      ),
    ),
    true,
  );
});

test("Lakehouse data-quality rules reject duplicate and orphaned records", () => {
  const fixture = loadFixture(fixtureDir);
  const duplicateStoreFixture = structuredClone(fixture);
  duplicateStoreFixture.stores.push(duplicateStoreFixture.stores[0]);
  assert.throws(
    () => buildDataset(duplicateStoreFixture),
    /duplicate store_id/,
  );

  const orphanFixture = structuredClone(fixture);
  orphanFixture.sales[0].store_id = "store-missing";
  assert.throws(
    () => buildDataset(orphanFixture),
    /unknown store_id/,
  );

  const invalidAmountFixture = structuredClone(fixture);
  invalidAmountFixture.sales[0].quantity = 0;
  assert.throws(
    () => buildDataset(invalidAmountFixture),
    /quantity must be a positive integer/,
  );
});
