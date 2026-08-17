// Pure delete/rebalance logic for VoucherColumnWiseEdit.
// Kept dependency-free so it is unit-testable without pulling in MUI/React.

export const EMPTY_GUID = "00000000-0000-0000-0000-000000000000";

// ---- Expense-group delete detection helpers (case- + trim-insensitive) ----
const norm = (s) => String(s ?? "").trim().toLowerCase();
export const isExpenseRow = (r) => norm(r?.accGroupName) === "expense";
export const isCashRow = (r) => norm(r?.identificationType) === "cash";
export const isBankRow = (r) => norm(r?.identificationType) === "bank";

// A row is a "debit row" if Debit > 0, else a "credit row" (the other side is 0).
const blankRow = (r) => ({
  VoucherDetailId: r.VoucherDetailId,
  VoucherId: EMPTY_GUID,
  AccountsId: 0,
  BalanceType: "",
  Debit: 0,
  Credit: 0,
});

/**
 * Delete logic for vouchers containing >=1 selected Expense row.
 * Absorption: Cash rows -> Bank rows ONLY (no non-cash/bank fallback); leftover => invalid.
 * Then a structure check (empty => whole-voucher delete; one-sided => invalid).
 *
 * Returns { revisedVouchers, invalidVouchers, voucherIdsToDelete }.
 */
export function processExpenseVouchers(
  voucherInfoArray = [],
  selectedVoucherDetailIds = []
) {
  const selectedSet = new Set((selectedVoucherDetailIds || []).map(String));
  const invalidVouchers = [];
  const voucherIdsToDelete = [];

  const revisedVouchers = (voucherInfoArray || []).map((voucher) => {
    const invalid = (msg) => {
      invalidVouchers.push({ VoucherId: voucher.VoucherId, InValidMessage: msg });
      return voucher; // unchanged original
    };

    // working copy with numeric amounts
    let working = (voucher.VoucherDetails || []).map((d) => ({
      ...d,
      Debit: Number(d.Debit || 0),
      Credit: Number(d.Credit || 0),
    }));

    const selectedIdx = [];
    let deletedDebit = 0;
    let deletedCredit = 0;
    working.forEach((r, i) => {
      if (selectedSet.has(String(r.VoucherDetailId))) {
        selectedIdx.push(i);
        deletedDebit += r.Debit;
        deletedCredit += r.Credit;
      }
    });

    if (selectedIdx.length === 0) return voucher; // nothing selected here

    // 1. zero out all selected rows
    const selectedSetIdx = new Set(selectedIdx);
    working = working.map((r, i) => (selectedSetIdx.has(i) ? blankRow(r) : r));

    // 2. net imbalance over all selected rows
    const imbalance = deletedDebit - deletedCredit;

    // 3 & 4. absorb from the opposite side in tiers
    if (imbalance !== 0) {
      // imbalance > 0 => removed more debit => reduce remaining CREDIT rows; else DEBIT rows
      const reduceCredit = imbalance > 0;
      const amountOf = (r) => (reduceCredit ? r.Credit : r.Debit);
      const reduceBy = (r, amt) => {
        if (reduceCredit) r.Credit -= amt;
        else r.Debit -= amt;
      };
      const isOpposite = (r) => amountOf(r) > 0;

      let remaining = Math.abs(imbalance);

      const drainTier = (predicate) => {
        for (const r of working) {
          if (remaining <= 0) break;
          if (!isOpposite(r) || !predicate(r)) continue;
          const take = Math.min(amountOf(r), remaining);
          reduceBy(r, take);
          remaining -= take;
        }
      };

      // Only Cash/Bank opposite rows may absorb an expense imbalance: a. Cash, b. Bank.
      drainTier(isCashRow);
      drainTier(isBankRow);

      // Leftover after Cash + Bank are exhausted -> invalid. No non-cash/bank fallback:
      // a remaining ordinary opposite row is NOT allowed to absorb the difference.
      if (remaining > 0) {
        return invalid(
          `Invalid because no cash/bank opposite row remains to absorb ${remaining} in voucher "${voucher.VoucherNo}".`
        );
      }
    }

    // Any row now at 0/0 (a selected row, or an opposite row drained to exactly 0)
    // must be a DELETE, not an update: blanking AccountsId -> 0 triggers the backend
    // DELETE branch (VoucherDetailId != Empty && AccountsId == 0).
    working = working.map((r) =>
      r.Debit === 0 && r.Credit === 0 ? blankRow(r) : r
    );

    // rows drained to exactly 0 on both sides are considered removed
    const isLiveRow = (r) => r.Debit > 0 || r.Credit > 0;
    const liveRows = working.filter(isLiveRow);
    const hasDebit = liveRows.some((r) => r.Debit > 0);
    const hasCredit = liveRows.some((r) => r.Credit > 0);

    // 5. structure check
    if (!hasDebit && !hasCredit) {
      voucherIdsToDelete.push(voucher.VoucherId); // whole-voucher delete
      return { ...voucher, VoucherDetails: working, __emptied: true };
    }
    if (hasDebit !== hasCredit) {
      return invalid(
        `Invalid because after deletion the voucher "${voucher.VoucherNo}" has only ${
          hasDebit ? "debit" : "credit"
        } rows left (unbalanced structure).`
      );
    }

    return { ...voucher, VoucherDetails: working };
  });

  return { revisedVouchers, invalidVouchers, voucherIdsToDelete };
}
