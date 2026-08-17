# VoucherColumnWiseEdit — Business Logic & Data Flow

> Page that lets a user bulk **change** or **delete** the account-head (AccountsId) of
> already-posted voucher rows, column-wise across many vouchers at once, while keeping every
> voucher balanced (Σ Debit = Σ Credit).

Files:
- UI + orchestration: `src/pages/VoucherColumnWiseEdit/VoucherColumnWiseEdit.jsx`
- Pure delete/rebalance logic (expense rule): `src/pages/VoucherColumnWiseEdit/expenseVoucherLogic.js`
- Unit tests: `src/pages/VoucherColumnWiseEdit/processExpenseVouchers.test.js`
- Backend controller: `BR3_Final_BN/BR_Main_V3/Controllers/VoucherEditController.cs`
- Backend service: `BR3_Final_BN/Service/Services/VoucherEdit_Svr.cs`

Access is gated by the `EditPermissionOfPostedVouchers` feature flag (`brFeature` in
`localStorage`). Without it the page renders "You are not permitted to view this page".

---

## 1. Vocabulary

- **Voucher** — a posted journal entry; has many **VoucherDetail** rows. Always balanced.
- **VoucherDetail row** — one account line: `{ VoucherDetailId, VoucherId, AccountsId, BalanceType, Debit, Credit }`. A row is a **debit row** if `Debit > 0`, a **credit row** if `Credit > 0` (exactly one side is non-zero).
- **Account head** — the AccountsId/AccountsName on a row.
- **Account group** (`AccGroupName`) — e.g. "Expense". Drives which delete algorithm applies.
- **Identification type** (`IdentificationType`) — "Cash" / "Bank" / other. Drives absorption priority.
- **From filter** vs **selection** — the "AccountsHead From (Filter)" autocomplete only *scopes which rows load* into the grid. The rows actually acted on are the **checkbox selection in the table** (`selectedOriginalRows`).

---

## 2. UI controls

| Control | State | Purpose |
|---|---|---|
| From / To date pickers | `dateFrom`, `dateTo` | date range filter |
| Voucher Type (multi) | `voucherTypeOutput` | JV / CV / DV / CNR filter |
| AccountsHeads From (Filter, multi) | `accountHeadFromOutput` | narrows which account rows load (filter only) |
| Account Head To (single) | `accountHeadToOutput` | target head for **Change**; empty ⇒ operation is a **Delete** |
| **Load** button | → `fetchDetailRowsByFilter()` | fetches grid rows |
| Grid (MaterialReactTable) | `voucherDetailRows`, `rowSelection` | grouped by VoucherNo; row checkboxes = the selection |
| **Change** button | → `changeVoucherAccountHeads(selectedOriginalRows)` | runs Change, or routes to Delete when "Account Head To" is empty |
| 👁 Preview | opens `VoucherPreview` modal | read-only voucher preview |

`selectedOriginalRows` (memo) = the checked grid rows, resolved from `rowSelection` keys (row index) into `voucherDetailRows`.

There is also an "Account-wise totals (Selected / Total)" helper panel (`accountWiseAssist`) that sums selected vs total Debit/Credit per account — display only, no effect on logic.

---

## 3. APIs — where data comes from

All calls send `Authorization: Bearer <userInfo.UserToken>`. Base = `window.API_BASE_URL`.
`userInfo` (Name, CompanyId, LocationId, SecurityUserId, UserToken) comes from `localStorage.userInfo`.

### On mount
- **GET** `/API/VoucherEdit/Get_AccountHead?companyId=&locationId=`
  → fills both `accountHeadOptions` (Account Head To) and initial `accountHeadFromOptions` (From filter).
  Returns `[{ AccountsName, AccountsId, BalanceType }]`.

### On **Load** — `fetchDetailRowsByFilter()`
- Guards: needs dateFrom ≤ dateTo and a type selection, else clears grid.
- **GET** `/API/VoucherEdit/Get_DetailRowsByFilter?dateTo=&dateFrom=&vocuherType=&accountsIds=&locationId=&companyId=`
  - `dateTo` = `YYYY/MM/DD 23:59`, `dateFrom` = `YYYY/MM/DD 00:00`
  - `vocuherType` = CSV of selected types or `All`
  - `accountsIds` = CSV of From-filter AccountsIds or `All`
  - → `voucherDetailRows` (grid). Row shape = `V_VoucherDetailRows_VM`.
- Sets `isGridLoading` (spinner on grid + Load button).

### Before a Delete — inside the delete handler
- **GET** `/API/VoucherEdit/Get_DetailRowsByVoucherIds?companyId=&voucherIds=<csv>`
  - Re-fetches **all** rows of the affected vouchers (not just selected) so rebalancing sees the full voucher.
  - Backed by stored proc **`dbo.GetVoucherDetailsByVoucherIds @VoucherIds`** (`V_VoucherDetailRows_VMR.cs:65`).
  - **This response must include `AccGroupName` and `IdentificationType`** — the delete algorithm reads them here.

> Dead code: `getVoucherHeadFromOptions` (`Get_AccountHeadsOfSomeVouchers`) is defined but never called.

---

## 4. Save actions — what gets sent

The single **Change** button calls `changeVoucherAccountHeads(selectedOriginalRows)`:

- If **Account Head To is set** → **Change** (head swap).
- If **Account Head To is empty** → falls through to **Delete** (`handleAccountHeadVoucherDetailRowsDelete`).

### Change → **POST** `/API/VoucherEdit/ChangeVoucherAccountHeads`
```jsonc
{
  "VoucherDetail": [ { VoucherDetailId, VoucherId, AccountsId, BalanceType, Debit, Credit } ],
  "AccountsIdTo": <target AccountsId>,
  "AccountsIdToBalanceType": <target BalanceType>,
  "UserInfos": <userInfo>
}
```
Server updates each selected row's head + its posted-transaction (`ChangeVoucherAccountHeadsWithVoucherDetailId`). No rebalancing (amounts unchanged, only the head moves).

### Delete → **POST** `/API/VoucherEdit/DeleteVoucherAccountHeads`
Payload built after the rebalance algorithm (§5):
```jsonc
{
  "VoucherDetail": [ /* revised rows of NON-emptied vouchers */ ],
  "VoucherIdsToDelete": "<csv of vouchers that fully emptied>" | null,
  "UserInfos": <userInfo>
}
```
Server (`DeleteVoucherAccountHeadsByVoucherDetail`) interprets each row:
- `VoucherDetailId != Empty && AccountsId != 0` → **UPDATE** row Debit/Credit + posted-transaction.
- `VoucherDetailId != Empty && AccountsId == 0` → **DELETE** row + its posted-transaction.
- `VoucherIdsToDelete` non-empty → **delete whole vouchers** (posted-transactions → voucher-details → voucher, FK-safe order).

If **any** voucher is invalid, nothing is sent — a `voucher_errors.txt` file is downloaded instead (see §5.3).

---

## 5. The delete/rebalance algorithm

Deleting a row removes its amount, which unbalances the voucher. The algorithm must reduce the
opposite side by the same net amount so the voucher stays balanced (or is deleted whole).

Steps in `handleAccountHeadVoucherDetailRowsDelete`:
1. `groupVoucherInfos` groups the re-fetched flat rows into `{ VoucherId, VoucherNo, VoucherDetails[] }`, carrying `accGroupName` / `identificationType` (mapped from PascalCase API fields `AccGroupName` / `IdentificationType`).
2. **Partition** vouchers by whether any *selected* row is an **Expense** row (`isExpenseRow`):
   - has selected expense row → **`processExpenseVouchers`** (§5.2, new unified-tiered rule)
   - otherwise → **`processVouchers_v4`** (§5.1, original strict rule)
3. Merge results; if no invalids, send the payload.

### 5.1 Non-expense rule — `processVouchers_v4`
For each voucher, net imbalance from the deleted rows must be absorbed by **exactly one** opposite-side row.
Invalid if:
- all rows of the voucher are selected (can't empty a voucher this way), or
- the required opposite row is missing, ambiguous (>1 candidate), or has insufficient amount, or
- deletion would leave no remaining debit row (or no remaining credit row).

Valid → selected rows are blanked (AccountsId 0, amounts 0) and the single opposite row is reduced. **Never deletes a whole voucher.**

### 5.2 Expense rule — `processExpenseVouchers` (unified tiered)
Triggered when ≥1 **selected** row is in the Expense group. The whole voucher switches to this mode
(no per-row split). Per voucher:

1. **Zero out** all selected rows (blank → mark for delete).
2. `imbalance = Σ(deleted Debit) − Σ(deleted Credit)` over all selected rows (one net figure).
3. Choose opposite side: `imbalance > 0` → reduce remaining **credit** rows; `< 0` → reduce **debit** rows; `== 0` → skip to step 5.
4. **Absorb `|imbalance|` from opposite-side Cash/Bank rows ONLY** (reduce each row by `min(rowAmount, remaining)`; any row hitting exactly 0 is marked for delete):
   - **a. Cash** rows first
   - **b. Bank** rows next
   - **c. Leftover** after Cash + Bank are exhausted → **INVALID**. There is **no** fallback to ordinary (non-cash/bank) opposite rows — an expense imbalance can only be absorbed by cash/bank.
5. **Structure check** on live rows (a row is "live" if Debit>0 or Credit>0; 0/0 rows are removed and sent as DELETE with AccountsId 0):
   - no debit AND no credit rows left → **whole-voucher delete** (VoucherId added to `voucherIdsToDelete`; its rows excluded from `VoucherDetail`).
   - only-debit XOR only-credit remains → **INVALID** (broken structure).
   - both sides remain & balanced → **valid**.

Key difference vs 5.1: expense deletes may drain across multiple Cash/Bank rows and may **empty a
whole voucher** (which the old rule forbids). But absorption is restricted to **Cash/Bank only** —
if cash/bank cannot cover the full imbalance, the voucher is invalid (no ordinary-row fallback).

### 5.3 Invalid handling
Any invalid voucher aborts the entire batch. `downloadInvalidVouchersTxt` writes
`voucher_errors.txt` listing each invalid `VoucherNo` + reason. No API call is made.

---

## 6. Worked examples (unit-tested)

All amounts: `D`=Debit, `C`=Credit. Selection in **bold**.

| # | Voucher rows | Select | Result |
|---|---|---|---|
| V1 | **Expense D100**, Cash C100 | Expense | Cash→0; voucher empties → whole-delete |
| V2 | **Expense D110**, Furniture D90, Cash C100, Salary C100 | Expense | Cash 100→0, leftover 10, Salary not cash/bank → **INVALID** |
| V3 | **Furniture D100**, Salary C100 | Furniture (no expense) | v4 rule → one-sided remainder → INVALID |
| V4 | **Expense D110**, **Furniture D90**, Cash C100, Salary C100 | Expense + Furniture | 200 removed, Cash only 100, leftover 100 not cash/bank → **INVALID** |
| V4b | **Expense D110**, **Furniture D90**, Cash C100, Bank C100 | Expense + Furniture | 200 removed → Cash 100 + Bank 100 cover → empties → whole-delete |
| V5 | **Expense D100**, Furniture D100, Salary C200 | Expense | no cash/bank opposite → **INVALID** |
| Vz | **Expense D100**, Furniture D50, Cash C100, Salary C50 | Expense | Cash 100→0 (sent as DELETE, AccountsId 0); Furniture D50 + Salary C50 remain; valid |
| VB | **Expense D160**, Furniture D40, Cash C100, Bank C60, Salary C40 | Expense | Cash 100 + Bank 60 cover 160; both removed; Furniture D40 + Salary C40 remain; valid |

Run tests: `npx react-scripts test --watchAll=false --testPathPattern=processExpenseVouchers`

---

## 7. Backend touch-points (BR3_Final_BN)

- Detail fields for the rule come from SP `dbo.GetVoucherDetailsByVoucherIds` (must SELECT `AccGroupName`, `IdentificationType`).
- `V_VoucherDetailRows_VM` carries `AccGroupId`, `AccGroupName`, `IdentificationType`.
- API serializes **PascalCase** (`Program.cs` → `PropertyNamingPolicy = null`); the frontend reads PascalCase and maps to internal lowercase keys in `groupVoucherInfos`.
- Whole-voucher delete guarded by `!string.IsNullOrWhiteSpace(Entty.VoucherIdsToDelete)`; repo methods `PostedTransaction_DeleteByVoucherIds`, `VoucherDetail_DeleteByVoucherIds`, `DeleteVoucherByVoucherIds` split the CSV and delete.
