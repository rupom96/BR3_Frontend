import { processExpenseVouchers } from "./expenseVoucherLogic";

// Helpers to build nested voucher inputs concisely.
const row = (id, { d = 0, c = 0, grp = "asset", ident = "" } = {}) => ({
  VoucherDetailId: id,
  AccountsId: id,
  Debit: d,
  Credit: c,
  accGroupName: grp,
  identificationType: ident,
});
const voucher = (VoucherId, VoucherNo, VoucherDetails) => ({
  VoucherId,
  VoucherNo,
  VoucherDetails,
});
// live rows = amount on either side; map to a compact {id, d, c}
const live = (v) =>
  v.VoucherDetails.filter((r) => r.Debit > 0 || r.Credit > 0).map((r) => ({
    id: r.VoucherDetailId,
    d: r.Debit,
    c: r.Credit,
  }));

test("V1: expense + single cash opposite -> whole voucher delete", () => {
  const nested = [
    voucher("V1", "VNO1", [
      row("e", { d: 100, grp: "expense" }),
      row("cash", { c: 100, ident: "Cash" }),
    ]),
  ];
  const res = processExpenseVouchers(nested, ["e"]);
  expect(res.invalidVouchers).toHaveLength(0);
  expect(res.voucherIdsToDelete).toEqual(["V1"]);
});

test("V2 (cash-only rule): cash drained, leftover cannot use non-cash/bank row -> invalid", () => {
  const nested = [
    voucher("V2", "VNO2", [
      row("e", { d: 110, grp: "expense" }),
      row("f", { d: 90 }),
      row("cash", { c: 100, ident: "cash" }),
      row("sal", { c: 100 }),
    ]),
  ];
  // cash 100->0 absorbs 100, leftover 10; Salary is NOT cash/bank -> invalid
  const res = processExpenseVouchers(nested, ["e"]);
  expect(res.invalidVouchers).toHaveLength(1);
  expect(res.voucherIdsToDelete).toHaveLength(0);
});

test("V4 (cash-only rule): expense+furniture removed=200 but Cash only 100 -> invalid", () => {
  const nested = [
    voucher("V4", "VNO4", [
      row("e", { d: 110, grp: "expense" }),
      row("f", { d: 90 }),
      row("cash", { c: 100, ident: "Cash" }),
      row("sal", { c: 100 }),
    ]),
  ];
  // 200 debit removed; Cash absorbs 100, leftover 100 has no cash/bank -> invalid
  const res = processExpenseVouchers(nested, ["e", "f"]);
  expect(res.invalidVouchers).toHaveLength(1);
  expect(res.voucherIdsToDelete).toHaveLength(0);
});

test("expense+furniture removed, Cash+Bank fully cover -> empties -> whole delete", () => {
  const nested = [
    voucher("V4b", "VNO4B", [
      row("e", { d: 110, grp: "expense" }),
      row("f", { d: 90 }),
      row("cash", { c: 100, ident: "Cash" }),
      row("bank", { c: 100, ident: "Bank" }),
    ]),
  ];
  // 200 removed; Cash 100 + Bank 100 cover it; everything empties -> whole delete
  const res = processExpenseVouchers(nested, ["e", "f"]);
  expect(res.invalidVouchers).toHaveLength(0);
  expect(res.voucherIdsToDelete).toEqual(["V4b"]);
});

test("V5 (cash-only rule): no cash/bank opposite -> invalid", () => {
  const nested = [
    voucher("V5", "VNO5", [
      row("e", { d: 100, grp: "expense" }),
      row("f", { d: 100 }),
      row("sal", { c: 200 }),
    ]),
  ];
  // opposite side (Salary) is not cash/bank -> nothing can absorb -> invalid
  const res = processExpenseVouchers(nested, ["e"]);
  expect(res.invalidVouchers).toHaveLength(1);
  expect(res.voucherIdsToDelete).toHaveLength(0);
});

test("expense imbalance drains across Cash then Bank -> valid, both drained rows removed", () => {
  const nested = [
    voucher("VB", "VNOB", [
      row("e", { d: 160, grp: "expense" }),
      row("f", { d: 40 }),
      row("cash", { c: 100, ident: "Cash" }),
      row("bank", { c: 60, ident: "Bank" }),
      row("sal", { c: 40 }),
    ]),
  ];
  const res = processExpenseVouchers(nested, ["e"]);
  expect(res.invalidVouchers).toHaveLength(0);
  expect(res.voucherIdsToDelete).toHaveLength(0);
  // cash (100) + bank (60) fully absorb 160; both removed; f + sal remain balanced
  expect(live(res.revisedVouchers[0]).sort((a, b) => a.id.localeCompare(b.id)))
    .toEqual([
      { id: "f", d: 40, c: 0 },
      { id: "sal", d: 0, c: 40 },
    ]);
});

test("drained-to-zero non-selected row is marked DELETE (AccountsId 0), voucher stays", () => {
  // expense D100 selected; cash C100 drains to 0 but furniture/salary keep it alive
  const nested = [
    voucher("VZ", "VNOZ", [
      row("e", { d: 100, grp: "expense" }),
      row("f", { d: 50 }),
      row("cash", { c: 100, ident: "Cash" }),
      row("sal", { c: 50 }),
    ]),
  ];
  const res = processExpenseVouchers(nested, ["e"]);
  expect(res.invalidVouchers).toHaveLength(0);
  expect(res.voucherIdsToDelete).toHaveLength(0);
  const details = res.revisedVouchers[0].VoucherDetails;
  const cash = details.find((r) => r.VoucherDetailId === "cash");
  expect(cash.AccountsId).toBe(0); // -> backend DELETE, not a 0/0 update
  expect(live(res.revisedVouchers[0]).sort((a, b) => a.id.localeCompare(b.id)))
    .toEqual([
      { id: "f", d: 50, c: 0 },
      { id: "sal", d: 0, c: 50 },
    ]);
});

test("invalid: opposite rows exist but none are cash/bank", () => {
  const nested = [
    voucher("VX", "VNOX", [
      row("e", { d: 100, grp: "expense" }),
      row("a", { c: 60 }),
      row("b", { c: 40 }),
    ]),
  ];
  // neither opposite row is cash/bank -> cannot absorb -> invalid
  const res = processExpenseVouchers(nested, ["e"]);
  expect(res.invalidVouchers).toHaveLength(1);
  expect(res.voucherIdsToDelete).toHaveLength(0);
});

test("invalid: expense on credit side, no cash/bank debit opposite", () => {
  const nested = [
    voucher("VY", "VNOY", [
      row("e", { c: 100, grp: "expense" }),
      row("d1", { d: 60 }),
      row("d2", { d: 40 }),
    ]),
  ];
  // imbalance = -100 => reduce debit side; d1/d2 are not cash/bank -> invalid
  const res = processExpenseVouchers(nested, ["e"]);
  expect(res.invalidVouchers).toHaveLength(1);
});
