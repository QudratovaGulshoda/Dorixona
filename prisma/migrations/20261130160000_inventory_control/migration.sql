-- Supplemental inventory observations; never mutate imported stock or place supplier orders.
CREATE TABLE "InventoryControlEntry" (
  "id" TEXT PRIMARY KEY,
  "branchId" TEXT NOT NULL REFERENCES "Branch"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "unit" TEXT NOT NULL CHECK ("unit" IN ('Yunusobod', 'Shayxontohur')),
  "kind" TEXT NOT NULL CHECK ("kind" IN ('POLICY', 'ORDER', 'BATCH', 'REQUEST', 'REVIEW')),
  "productId" TEXT REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "data" JSONB NOT NULL,
  CHECK (("kind" = 'REQUEST' AND "productId" IS NULL) OR ("kind" <> 'REQUEST' AND "productId" IS NOT NULL)),
  "createdBy" TEXT NOT NULL REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "InventoryControlEntry_branchId_unit_kind_idx" ON "InventoryControlEntry" ("branchId", "unit", "kind");
CREATE UNIQUE INDEX "InventoryControlEntry_policy" ON "InventoryControlEntry" ("branchId", "unit", "productId") WHERE "kind" = 'POLICY';
CREATE UNIQUE INDEX "InventoryControlEntry_batch" ON "InventoryControlEntry" ("branchId", "unit", "productId", (data->>'lot')) WHERE "kind" = 'BATCH';
