# fabric-learning

## Lakehouse data foundation

The Lakehouse learning dataset is a small, fictional retail model:

- `dim_store`: store identity and region.
- `dim_product`: product identity, name, category, and source price.
- `fact_sales`: dated sales with store and product foreign keys and derived gross amount.

The deterministic source fixtures live in `data/lakehouse/`. They contain two
stores, three products, and six sales. Reloading the fixtures produces the same
sorted dimension and fact rows. The transformation and validation logic is in
`scripts/lakehouse-data-foundation.js` and does not require Fabric credentials.

Run the contract and transformation checks with:

```powershell
node --test tests/lakehouse-data-foundation.test.js
node scripts/lakehouse-data-foundation.js
```

Use `node scripts/lakehouse-data-foundation.js --json` to inspect the exact
target rows. Reloading the command twice must produce the same output.

### Fabric load procedure

In the isolated feature workspace, upload the three JSON files to
`LabLakehouse/Files/lakehouse-data/`, then run the Lakehouse Spark
load with an attached Notebook:

1. Read `Files/lakehouse-data/stores.json`, `products.json`, and `sales.json`.
2. Apply the same key and quantity rules implemented in
   `scripts/lakehouse-data-foundation.js`.
3. Overwrite `dim_store`, `dim_product`, and `fact_sales` as Delta tables with
   `store_id`, `product_id`, and `sale_id` as natural keys.
4. Validate row counts and foreign keys against `dim_store` and `dim_product`.

Repeat that Notebook procedure in Test and Prod using the same repository
fixtures, feature/Test/Prod Lakehouse workspace bindings, and no credentials or
environment-specific IDs in source control. The `LabLakehouse` Lakehouse in the
Development workspace should only receive this dataset after the reviewed
development branch is synced.

The target tables are intentionally designed for the later semantic model:
`fact_sales` relates many-to-one to both dimensions. A future report can analyze
`gross_amount` by store region, product category, and sale date. CI tests keep
the fixture, schema, and relationship contract repeatable without private data.
