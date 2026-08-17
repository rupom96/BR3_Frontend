import React, { useMemo, useRef, useState, useEffect, useCallback } from "react";
import axios from "axios";
import * as _ from "lodash";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import {
  Autocomplete,
  TextField,
  Box,
  IconButton,
  Tooltip,
  Stack,
  Modal,
} from "@mui/material";
import RemoveRedEyeOutlinedIcon from "@mui/icons-material/RemoveRedEyeOutlined";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import dayjs from "dayjs";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { useForm } from "react-hook-form";

import Popper from "@material-ui/core/Popper";
import { useNavigate } from "react-router-dom";

import MaterialReactTable from "material-react-table";

import { useStateContext } from "../../contexts/ContextProvider";
import VoucherPreview from "../../components/VoucherPreview/VoucherPreview";

const VoucherColumnWiseEdit = (props) => {
  // ---[show/hide panel,navbar]---
  const navigate = useNavigate();

  const {
    voucherToEdit,
    setVoucherToEdit,
    jvToEdit,
    setJvToEdit,
    contraVouchToEdit,
    setContraVouchToEdit,
    debitVouchToEdit,
    setDebitVouchToEdit,
    creditVouchToEdit,
    setCreditVouchToEdit,
    vouchAgtVouchToEdit,
    setVouchAgtVouchToEdit,
  } = useStateContext();

  // (keeping your behavior as-is)
  setJvToEdit(0);
  setContraVouchToEdit(0);
  setDebitVouchToEdit(0);
  setCreditVouchToEdit(0);
  setVouchAgtVouchToEdit(0);

  let userInfo = { Name: "", LocationId: "" };
  if (localStorage.getItem("userInfo")) {
    userInfo = JSON.parse(localStorage.getItem("userInfo"));
    console.log("Session User");
    console.log(userInfo);
  }
  if (!localStorage.getItem("userInfo")) {
    navigate("/");
  }

  const { setShowPanel, setShowNavbar } = useStateContext();
  useEffect(() => {
    setShowPanel(props.panelShow);
    setShowNavbar(props.navbarShow);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { register } = useForm();
  const vouchNoInpRef = useRef(null);

  // ---[datepicker states]---
  const [dateFrom, setDateFrom] = useState(dayjs());
  const [dateTo, setDateTo] = useState(dayjs());

  // Filters
  const [voucherTypeOutput, setVoucherTypeOutput] = useState([{ Name: "JV" }]);
  const [accountHeadOptions, setAccountHeadOptions] = useState([]);
  const [accountHeadFromOptions, setAccountHeadFromOptions] = useState([]);
  const [accountHeadFromOutput, setAccountHeadFromOutput] = useState([]);
  const [accountHeadToOutput, setAccountHeadToOutput] = useState(null);

  // NEW: VoucherDetail table data
  const [voucherDetailRows, setVoucherDetailRows] = useState([]);

  // NEW: row selection for MRT
  const [rowSelection, setRowSelection] = useState({});

  const brFeatures = JSON.parse(localStorage.getItem("brFeature"));

  ////-----------------auto comp list style-----------------
  const autoCompResStyles = (theme) => ({
    popper: {
      maxWidth: "fit-content",
      fontSize: "12px",
    },
  });

  const PopperMy = function (props) {
    return <Popper {...props} style={autoCompResStyles.popper} />;
  };

  // ✅ Voucher Preview modal state
  const [vouchPreviewModalOpen, setVouchPreviewModalOpen] = useState(false);
  const [voucherToPreview, setVoucherToPreview] = useState({
    VoucherNo: "",
    VoucherId: "",
  });

  const handlePreviewModalOpen = () => setVouchPreviewModalOpen(true);
  const handlePreviewModalClose = () => setVouchPreviewModalOpen(false);

  const prevVouchSelectionModalstyle = {
    position: "absolute",
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%)",
    width: "98%",
    overflow: "scroll",
    maxHeight: "98%",
    bgcolor: "background.paper",
    border: "2px solid #000",
    boxShadow: 24,
    p: 4,
  };

  const openVoucherPreview = (row) => {
    const vId = row?.VoucherId || row?.voucherId || row?.VoucherID;
    const vNo = row?.VoucherNo || "";
    if (!vId) {
      toast.warning("VoucherId not found for this row, cannot preview.");
      return;
    }
    setVoucherToPreview({ VoucherNo: vNo, VoucherId: vId });
    handlePreviewModalOpen();
  };

  // Fetch all account heads
  useEffect(() => {
    fetch(
      `${window.API_BASE_URL}/API/VoucherEdit/Get_AccountHead?companyId=${userInfo.CompanyId}&locationId=${userInfo.LocationId}`,
      {
        headers: {
          Authorization: `Bearer ${userInfo?.UserToken || ""}`,
        },
      }
    )
      .then((res) => res.json())
      .then((data) => {
        console.log("Fetched data AllAccountHead.....................");
        console.log(data);
        setAccountHeadOptions(data);
        setAccountHeadFromOptions(data);
      });

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getVoucherHeadFromOptions = useCallback(
    (voucherIdsCsv) => {
      fetch(
        `${window.API_BASE_URL}/API/VoucherEdit/Get_AccountHeadsOfSomeVouchers?companyId=${userInfo.CompanyId}&voucherIds=${voucherIdsCsv || "0"}`,
        {
          headers: {
            Authorization: `Bearer ${userInfo?.UserToken || ""}`,
          },
        }
      )
        .then((res) => res.json())
        .then((data) => {
          console.log(
            "Fetched data AccountHeadsOfSomeVouchers....................."
          );
          console.log(data);
          setAccountHeadFromOptions(data);
        });
    },
    [userInfo.CompanyId, userInfo?.UserToken]
  );

  // Keep previously selected "AccountsHeads From" valid against refreshed options
  useEffect(() => {
    const allowed = new Set(
      (accountHeadFromOptions || []).map((o) => o.AccountsId)
    );
    setAccountHeadFromOutput((prev) =>
      (Array.isArray(prev) ? prev : []).filter((s) =>
        allowed.has(s.AccountsId)
      )
    );
  }, [accountHeadFromOptions]);

  // NEW: Fetch voucher detail rows by filters (replaces VoucherNo autocomplete)
  const fetchDetailRowsByFilter = useCallback(() => {
    if (!dateTo || !dateFrom || !voucherTypeOutput) {
      setVoucherDetailRows([]);
      return;
    }

    if (dayjs(dateFrom).diff(dayjs(dateTo)) > 0) {
      setVoucherDetailRows([]);
      return;
    }

    const dto = `${dayjs(dateTo).format("YYYY/MM/DD")} 23:59`;
    const dfrom = `${dayjs(dateFrom).format("YYYY/MM/DD")} 00:00`;
    const types = (voucherTypeOutput || []).map((s) => s.Name).join(",");
    const accountHeadStr = (accountHeadFromOutput || [])
      .map((s) => s.AccountsId)
      .join(",");

    fetch(
      `${window.API_BASE_URL}/API/VoucherEdit/Get_DetailRowsByFilter?dateTo=${dto}&dateFrom=${dfrom}&vocuherType=${
        types || "All"
      }&accountsIds=${accountHeadStr || "All"}&locationId=${
        userInfo.LocationId
      }&companyId=${userInfo.CompanyId}`,
      {
        headers: {
          Authorization: `Bearer ${userInfo?.UserToken || ""}`,
        },
      }
    )
      .then((res) => res.json())
      .then((data) => {
        console.log("Fetched VoucherDetail rows by filter.....................");
        console.log(data);

        setVoucherDetailRows(Array.isArray(data) ? data : []);
        setRowSelection({}); // reset selection after refetch
      })
      .catch((e) => {
        console.error(e);
        setVoucherDetailRows([]);
        setRowSelection({});
      });
  }, [
    dateFrom,
    dateTo,
    voucherTypeOutput,
    accountHeadFromOutput,
    userInfo.LocationId,
    userInfo.CompanyId,
    userInfo?.UserToken,
  ]);

  // Call detail rows fetch on filter changes
  useEffect(() => {
    fetchDetailRowsByFilter();
  }, [fetchDetailRowsByFilter]);

  // Helpers: group full voucher info (from Get_DetailRowsByVoucherIds response)
  function groupVoucherInfos(voucherInfos = []) {
    const byVoucher = new Map();

    for (const row of voucherInfos) {
      const vId = row.VoucherId; // GUID as string
      if (!byVoucher.has(vId)) {
        byVoucher.set(vId, {
          VoucherId: vId,
          VoucherNo: row.VoucherNo ?? "",
          VoucherDetails: [],
        });
      }

      const group = byVoucher.get(vId);

      if (row.VoucherNo && !group.VoucherNo) group.VoucherNo = row.VoucherNo;

      group.VoucherDetails.push({
        VoucherDetailId: row.VoucherDetailId, // GUID string
        VoucherId: vId, // GUID string
        AccountsId: row.AccountsId, // numeric
        BalanceType: row.BalanceType ?? "",
        Debit: row.Debit ? Number(row.Debit) : 0,
        Credit: row.Credit ? Number(row.Credit) : 0,
      });
    }

    for (const v of byVoucher.values()) {
      v.VoucherDetails.sort((a, b) =>
        a.VoucherDetailId.localeCompare(b.VoucherDetailId)
      );
    }

    return Array.from(byVoucher.values());
  }

  function downloadInvalidVouchersTxt(invalidVouchers, allVouchers) {
    if (!invalidVouchers || invalidVouchers.length === 0) return;

    const lines = ["Voucher errors:\n"];
    invalidVouchers.forEach((inv, idx) => {
      const voucher = allVouchers.find((v) => v.VoucherId === inv.VoucherId);
      const voucherNo = voucher ? voucher.VoucherNo : inv.VoucherId;
      lines.push(`${idx + 1}. ${voucherNo} - ${inv.InValidMessage}`);
    });

    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "voucher_errors.txt";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  // NEW: voucherDetail based processing (match by selected VoucherDetailId)
  function processVouchers_v4(voucherInfoArray = [], selectedVoucherDetailIds = []) {
    const selectedSet = new Set((selectedVoucherDetailIds || []).map(String));

    const invalidVouchers = [];

    const revisedVouchers = (voucherInfoArray || []).map((voucher) => {
      const cloned = {
        ...voucher,
        VoucherDetails: (voucher.VoucherDetails || []).map((d) => ({
          ...d,
          Debit: Number(d.Debit || 0),
          Credit: Number(d.Credit || 0),
        })),
      };

      const working = cloned.VoucherDetails.map((r) => ({ ...r }));

      const matches = new Set();
      let deletedDebit = 0;
      let deletedCredit = 0;

      // 1) Identify which rows are selected (by VoucherDetailId)
      for (let i = 0; i < working.length; i++) {
        const row = working[i];
        if (selectedSet.has(String(row.VoucherDetailId))) {
          matches.add(i);
          deletedDebit += row.Debit;
          deletedCredit += row.Credit;
        }
      }

      // Nothing selected from this voucher -> unchanged
      if (matches.size === 0) return cloned;

      // 2) Remaining rows
      const remaining = working.filter((_, idx) => !matches.has(idx));
      const remainingDebitRows = remaining.filter((r) => r.Debit > 0);
      const remainingCreditRows = remaining.filter((r) => r.Credit > 0);

      // 3) Net the difference
      const netDebitToReduce = Math.max(0, deletedDebit - deletedCredit); // reduce CREDIT by this
      const netCreditToReduce = Math.max(0, deletedCredit - deletedDebit); // reduce DEBIT by this

      const reasons = [];

      // 4) Validate ONLY if adjustment is required
      if (netDebitToReduce > 0) {
        if (remainingCreditRows.length === 0) {
          reasons.push(
            `Invalid because no remaining credit row exists to reduce by ${netDebitToReduce} in voucher "${voucher.VoucherNo}".`
          );
        } else if (remainingCreditRows.length > 1) {
          reasons.push(
            `Invalid because multiple remaining credit rows exist; cannot decide which to reduce by ${netDebitToReduce} in voucher "${voucher.VoucherNo}".`
          );
        } else if (remainingCreditRows[0].Credit < netDebitToReduce) {
          reasons.push(
            `Invalid because required credit reduction (${netDebitToReduce}) exceeds available credit (${remainingCreditRows[0].Credit}) in voucher "${voucher.VoucherNo}".`
          );
        }

        if (remainingDebitRows.length === 0) {
          reasons.push(
            `Invalid because deleting the selected rows leaves no remaining debit row in voucher "${voucher.VoucherNo}".`
          );
        }
      }

      if (netCreditToReduce > 0) {
        if (remainingDebitRows.length === 0) {
          reasons.push(
            `Invalid because no remaining debit row exists to reduce by ${netCreditToReduce} in voucher "${voucher.VoucherNo}".`
          );
        } else if (remainingDebitRows.length > 1) {
          reasons.push(
            `Invalid because multiple remaining debit rows exist; cannot decide which to reduce by ${netCreditToReduce} in voucher "${voucher.VoucherNo}".`
          );
        } else if (remainingDebitRows[0].Debit < netCreditToReduce) {
          reasons.push(
            `Invalid because required debit reduction (${netCreditToReduce}) exceeds available debit (${remainingDebitRows[0].Debit}) in voucher "${voucher.VoucherNo}".`
          );
        }

        if (remainingCreditRows.length === 0) {
          reasons.push(
            `Invalid because deleting the selected rows leaves no remaining credit row in voucher "${voucher.VoucherNo}".`
          );
        }
      }

      if (reasons.length) {
        invalidVouchers.push({
          VoucherId: voucher.VoucherId,
          InValidMessage: reasons.join(" "),
        });
        return voucher; // unchanged
      }

      // 5) Apply changes
      // 5a) Nullify selected rows
      for (const idx of matches) {
        const r = working[idx];
        working[idx] = {
          VoucherDetailId: r.VoucherDetailId,
          VoucherId: "00000000-0000-0000-0000-000000000000",
          AccountsId: 0,
          BalanceType: "",
          Debit: 0,
          Credit: 0,
        };
      }

      // 5b) Apply netted adjustment (if any)
      const remDeb = working.filter((r) => r.Debit > 0);
      const remCre = working.filter((r) => r.Credit > 0);

      if (netDebitToReduce > 0 && remCre.length === 1) remCre[0].Credit -= netDebitToReduce;
      if (netCreditToReduce > 0 && remDeb.length === 1) remDeb[0].Debit -= netCreditToReduce;

      return { ...cloned, VoucherDetails: working };
    });

    return { revisedVouchers, invalidVouchers };
  }

  // NEW: Delete by selected voucherDetail rows
  const handleAccountHeadVoucherDetailRowsDelete = (selectedDetailRows) => {
    const selected = Array.isArray(selectedDetailRows) ? selectedDetailRows : [];
    if (selected.length === 0) {
      toast.error("Select at least one VoucherDetail row from the grid.");
      return;
    }

    const selectedVoucherDetailIds = selected.map((r) => String(r.VoucherDetailId));
    const voucherIds = _.uniq(selected.map((r) => String(r.VoucherId))).join(",");

    fetch(
      `${window.API_BASE_URL}/API/VoucherEdit/Get_DetailRowsByVoucherIds?companyId=${userInfo.CompanyId}&voucherIds=${
        voucherIds || "0"
      }`,
      {
        headers: {
          Authorization: `Bearer ${userInfo?.UserToken || ""}`,
        },
      }
    )
      .then((res) => res.json())
      .then((data) => {
        console.log("Fetched data Voucher,VocuherDetail.....................");
        console.log(data);

        const voucherInfoArray = JSON.parse(JSON.stringify([...(Array.isArray(data) ? data : [])]));
        const nested = groupVoucherInfos(voucherInfoArray); // full voucher view

        console.log("Nested GroupBy Voucher Master -->");
        console.log(nested);

        const { revisedVouchers, invalidVouchers } = processVouchers_v4(
          nested,
          selectedVoucherDetailIds
        );

        console.log("revisedVouchers--- jeita pathabo backend e");
        console.log(revisedVouchers);

        console.log("invalidVouchers--->");
        console.log(invalidVouchers);

        if (invalidVouchers.length === 0) {
          const sendingObj = {
            Voucher: revisedVouchers,
            SelectedVoucherDetailIds: selectedVoucherDetailIds.join(","),
            UserInfos: userInfo,
          };

          axios
            .post(`${window.API_BASE_URL}/API/VoucherEdit/DeleteVoucherAccountHeads`, sendingObj, {
              headers: {
                Authorization: `Bearer ${userInfo?.UserToken || ""}`,
              },
            })
            .then((res) => {
              if (res) {
                Swal.fire({
                  title: `Selected voucher detail rows got Deleted Successfully`,
                  showDenyButton: false,
                  icon: "success",
                  showCancelButton: false,
                  confirmButtonText: "OK",
                  denyButtonText: ``,
                }).then((result) => {
                  if (result.isConfirmed) {
                    // no-op
                  }
                });

                setRowSelection({});
                fetchDetailRowsByFilter(); // refetch grid rows
              }
            });
        } else {
          toast.error("Check the voucher_errors txt file to see the error log!");
          downloadInvalidVouchersTxt(invalidVouchers, nested);
        }
      });
  };

  // NEW: Change by selected voucherDetail rows
  const changeVoucherAccountHeads = (selectedDetailRows) => {
    const selected = Array.isArray(selectedDetailRows) ? selectedDetailRows : [];
    if (selected.length === 0) {
      toast.error("Select at least one VoucherDetail row from the grid.");
      return;
    }

    const selectedAllVoucherIds = _.uniq(selected.map((r) => String(r.VoucherId))).join(",");
    const selectedVoucherDetailIds = selected.map((r) => String(r.VoucherDetailId)).join(",");

    const sendingObj = {
      // keep old fields for compatibility + send voucherDetail ids for your new backend
      VoucherIds: selectedAllVoucherIds,
      VoucherDetailIds: selectedVoucherDetailIds,

      AccountsIdTo: accountHeadToOutput?.AccountsId,
      AccountsIdToBalanceType: accountHeadToOutput?.BalanceType,

      // keep your existing "from" selection (if your backend still uses it)
      AccountsIdsFrom: accountHeadFromOutput?.map((s) => s.AccountsId).join(","),

      UserInfos: userInfo,
    };

    // If no "to" -> treat as delete by selected rows
    if (!sendingObj.AccountsIdTo) {
      handleAccountHeadVoucherDetailRowsDelete(selected);
      return;
    }

    axios
      .post(`${window.API_BASE_URL}/API/VoucherEdit/ChangeVoucherAccountHeads`, sendingObj, {
        headers: {
          Authorization: `Bearer ${userInfo?.UserToken || ""}`,
        },
      })
      .then((res) => {
        if (res) {
          Swal.fire({
            title: `Selected voucher detail rows' heads got changed Successfully`,
            showDenyButton: false,
            icon: "success",
            showCancelButton: false,
            confirmButtonText: "OK",
            denyButtonText: ``,
          });

          setRowSelection({});
          fetchDetailRowsByFilter(); // refetch grid rows
        }
      });
  };

  // MRT columns
  const columns = useMemo(
    () => [
      {
        accessorKey: "VoucherNo",
        header: "Voucher No",

        // ✅ This renders for GROUP header rows (and removes the "(n)" count)
        GroupedCell: ({ cell, row }) => {
            const vNo = cell.getValue() ?? "";
            // for grouped rows, original is often undefined, so fallback to a safe object
            const original = row?.original || { VoucherNo: vNo };

            return (
            <div className="flex items-center gap-2">
                <span className="truncate">{vNo}</span>

                <Tooltip title="Preview Voucher">
                <IconButton
                    size="small"
                    onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    openVoucherPreview(original);
                    }}
                >
                    <RemoveRedEyeOutlinedIcon fontSize="small" />
                </IconButton>
                </Tooltip>
            </div>
            );
        },

        // ✅ This renders for NORMAL (non-group) rows
        Cell: ({ cell, row }) => {
            const vNo = cell.getValue() ?? "";
            const original = row?.original || {};

            return (
            <div className="flex items-center gap-2">
                <span className="truncate">{vNo}</span>

                <Tooltip title="Preview Voucher">
                <IconButton
                    size="small"
                    onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    openVoucherPreview(original);
                    }}
                >
                    <RemoveRedEyeOutlinedIcon fontSize="small" />
                </IconButton>
                </Tooltip>
            </div>
            );
        },
      },
      { accessorKey: "AccountsName", header: "Accounts Name" },
      { accessorKey: "Debit", header: "Debit" },
      { accessorKey: "Credit", header: "Credit" },
      { accessorKey: "Particulars", header: "Particulars" },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // Selected rows originals for button click
  const selectedOriginalRows = useMemo(() => {
    const keys = Object.keys(rowSelection || {}).filter((k) => rowSelection[k]);
    // MRT uses row ids; default is index. We’ll map by index safely:
    return keys.map((k) => voucherDetailRows[Number(k)]).filter(Boolean);
  }, [rowSelection, voucherDetailRows]);

  const accountWiseAssist = useMemo(() => {
    const selected = Array.isArray(selectedOriginalRows) ? selectedOriginalRows : [];
    if (selected.length === 0) return null;

    const keyOf = (r) => `${r?.AccountsId ?? ""}__${r?.AccountsName ?? ""}`;

    const totalMap = new Map();
    for (const r of voucherDetailRows || []) {
      const key = keyOf(r);
      if (!totalMap.has(key)) {
        totalMap.set(key, {
          AccountsId: r?.AccountsId,
          AccountsName: r?.AccountsName ?? "",
          totalDebit: 0,
          totalCredit: 0,
          selectedDebit: 0,
          selectedCredit: 0,
        });
      }
      const o = totalMap.get(key);
      o.totalDebit += Number(r?.Debit || 0);
      o.totalCredit += Number(r?.Credit || 0);
    }

    for (const r of selected) {
      const key = keyOf(r);
      if (!totalMap.has(key)) {
        totalMap.set(key, {
          AccountsId: r?.AccountsId,
          AccountsName: r?.AccountsName ?? "",
          totalDebit: 0,
          totalCredit: 0,
          selectedDebit: 0,
          selectedCredit: 0,
        });
      }
      const o = totalMap.get(key);
      o.selectedDebit += Number(r?.Debit || 0);
      o.selectedCredit += Number(r?.Credit || 0);
    }

    // keep only accounts that are present in selection
    const onlySelectedAccounts = Array.from(totalMap.values()).filter(
      (x) => x.selectedDebit !== 0 || x.selectedCredit !== 0
    );

    // sort by name
    onlySelectedAccounts.sort((a, b) =>
      String(a.AccountsName).localeCompare(String(b.AccountsName))
    );

    return onlySelectedAccounts;
  }, [selectedOriginalRows, voucherDetailRows]);

  const fmt = (n) =>
    Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 });

  return (
    <div className="mt-16 md:mt-2">
      {brFeatures.EditPermissionOfPostedVouchers ? (
        <div className="m-2 flex justify-center">
          <div className="block w-11/12 ">
            {/* Main Card */}
            <div className="block rounded-lg shadow-lg bg-white dark:bg-secondary-dark-bg  text-center">
              {/* Main Card header */}
              <div className="py-3 'bg-white text-xl dark:text-gray-200 text-start px-6 border-b border-gray-300">
                Edit Voucher Column Wise v2
              </div>

              {/* Main Card body */}
              <div className=" px-6 pb-4 text-start grid grid-cols-4 gap-4 mt-2">
                <div className="col-span-4">
                  <form className="">
                    <div className="w-full grid-cols-3 grid gap-x-4 gap-y-1">
                      <LocalizationProvider dateAdapter={AdapterDayjs}>
                        <DatePicker
                          label="From"
                          inputFormat="DD/MM/YYYY"
                          renderInput={(params) => (
                            <TextField
                              sx={{ width: "100%", marginTop: 1 }}
                              {...params}
                              {...register("dateFrom")}
                              InputProps={{
                                ...params.InputProps,
                                style: { fontSize: 13 },
                              }}
                              InputLabelProps={{
                                ...params.InputLabelProps,
                                style: { fontSize: 14 },
                              }}
                              variant="standard"
                              size="small"
                            />
                          )}
                          value={dateFrom}
                          onChange={(newValue) => setDateFrom(newValue)}
                        />
                      </LocalizationProvider>

                      <LocalizationProvider dateAdapter={AdapterDayjs}>
                        <DatePicker
                          label="To"
                          inputFormat="DD/MM/YYYY"
                          renderInput={(params) => (
                            <TextField
                              sx={{ width: "100%", marginTop: 1 }}
                              {...params}
                              {...register("dateTo")}
                              InputProps={{
                                ...params.InputProps,
                                style: { fontSize: 13 },
                              }}
                              InputLabelProps={{
                                ...params.InputLabelProps,
                                style: { fontSize: 14 },
                              }}
                              variant="standard"
                              size="small"
                            />
                          )}
                          value={dateTo}
                          onChange={(newValue) => setDateTo(newValue)}
                        />
                      </LocalizationProvider>

                      <Autocomplete
                        multiple
                        disableCloseOnSelect
                        id="JVtype"
                        clearOnEscape
                        size="small"
                        options={[
                          { Name: "JV" },
                          { Name: "CV" },
                          { Name: "DV" },
                          { Name: "CNR" },
                        ]}
                        value={voucherTypeOutput}
                        isOptionEqualToValue={(o, v) => o.Name === v.Name}
                        getOptionLabel={(o) =>
                          typeof o === "string" ? o : o?.Name ?? ""
                        }
                        onChange={(e, selected) => {
                          setVoucherTypeOutput([...selected]);
                        }}
                        renderInput={(params) => (
                          <TextField
                            sx={{ width: "100%", mt: 1 }}
                            {...params}
                            InputProps={{
                              ...params.InputProps,
                              style: { fontSize: 13 },
                            }}
                            InputLabelProps={{
                              ...params.InputLabelProps,
                              style: { fontSize: 14 },
                            }}
                            label="Voucher Type"
                            variant="standard"
                          />
                        )}
                      />

                      <Autocomplete
                        multiple
                        disableCloseOnSelect
                        id="AccountHeadFrom"
                        clearOnEscape
                        size="small"
                        className="col-span-3"
                        options={accountHeadFromOptions}
                        value={accountHeadFromOutput}
                        isOptionEqualToValue={(o, v) =>
                          o.AccountsId === v.AccountsId
                        }
                        getOptionLabel={(o) =>
                          typeof o === "string" ? o : o?.AccountsName ?? ""
                        }
                        onChange={(e, selected) => {
                          setAccountHeadFromOutput([...selected]);
                        }}
                        renderInput={(params) => (
                          <TextField
                            sx={{ width: "100%", mt: 1 }}
                            {...params}
                            InputProps={{
                              ...params.InputProps,
                              style: { fontSize: 13 },
                            }}
                            InputLabelProps={{
                              ...params.InputLabelProps,
                              style: { fontSize: 14 },
                            }}
                            label="AccountsHeads From (Filter)"
                            variant="standard"
                          />
                        )}
                      />

                      <Autocomplete
                        id="AccountHeadTo"
                        clearOnEscape
                        size="small"
                        className="col-span-3"
                        options={accountHeadOptions}
                        value={accountHeadToOutput}
                        getOptionLabel={(option) =>
                          option.AccountsName ? option.AccountsName : ""
                        }
                        onChange={(e, selected) => setAccountHeadToOutput(selected)}
                        renderInput={(params) => (
                          <TextField
                            sx={{ width: "100%", marginTop: 1 }}
                            {...params}
                            InputProps={{
                              ...params.InputProps,
                              style: { fontSize: 13 },
                            }}
                            InputLabelProps={{
                              ...params.InputLabelProps,
                              style: { fontSize: 14 },
                            }}
                            label="Account Head To"
                            variant="standard"
                          />
                        )}
                      />

                      {/* Grid */}
                      <div className="col-span-3 mt-4 modifiedEditTable">
                        <MaterialReactTable
                          columns={columns}
                          data={voucherDetailRows || []}
                          enablePagination={false}
                          enableRowVirtualization
                          rowVirtualizerProps={{ overscan: 10 }}
                          enableRowSelection
                          enableSelectAll
                          enableStickyHeader
                          enableStickyFooter
                          enableColumnResizing
                          enableDensityToggle={false}
                          getRowId={(row, index) => String(index)}
                          onRowSelectionChange={setRowSelection}
                          state={{
                            rowSelection,
                            grouping: ["VoucherNo"],
                          }}
                          enableGrouping
                          initialState={{
                            density: "compact",
                            grouping: ["VoucherNo"],
                            expanded: true,
                          }}
                          muiTableContainerProps={{ sx: { maxHeight: "55vh" } }}
                          muiTableHeadCellProps={{
                            sx: { fontWeight: "Bold", fontSize: "13px" },
                          }}
                        />

                        <div className="text-xs text-gray-500 mt-2">
                          Selected rows:{" "}
                          {Object.keys(rowSelection || {}).filter((k) => rowSelection[k]).length}
                        </div>

                        {accountWiseAssist?.length ? (
                          <div className="mt-3 border-t border-gray-200 pt-3">
                            <div className="text-sm font-semibold text-gray-700 mb-2">
                              Account-wise totals (Selected / Total)
                            </div>

                            {/* Scrollable container */}
                            <div
                              className="grid gap-2 overflow-y-auto pr-1"
                              style={{ maxHeight: "180px" }}
                            >
                              {accountWiseAssist.map((x) => (
                                <div
                                  key={`${x.AccountsId}__${x.AccountsName}`}
                                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between rounded-md bg-gray-50 px-3 py-2"
                                >
                                  <div className="text-sm font-medium text-gray-800">
                                    {x.AccountsName}
                                  </div>

                                  <div className="text-sm text-gray-700 flex gap-4">
                                    <div>
                                      Debit: <b>{fmt(x.selectedDebit)}</b> / {fmt(x.totalDebit)}
                                    </div>
                                    <div>
                                      Credit: <b>{fmt(x.selectedCredit)}</b> / {fmt(x.totalCredit)}
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </form>
                </div>
              </div>

              {/* Footer */}
              <div className="py-3 px-6 border-t text-start border-gray-300 text-gray-600">
                <div className="flex gap-x-3">
                  <button
                    type="button"
                    data-mdb-ripple="true"
                    data-mdb-ripple-color="light"
                    className="inline-block px-6 py-2.5 bg-blue-600 text-white font-medium text-xs leading-tight uppercase rounded shadow-md hover:bg-blue-700 hover:shadow-lg hover:scale-110 focus:bg-blue-700 focus:shadow-lg focus:outline-none focus:ring-0 active:bg-blue-900  active:-translate-y-1 active:shadow-lg transform-all duration-150 ease-in-out"
                    onClick={() => changeVoucherAccountHeads(selectedOriginalRows)}
                  >
                    Change
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        "You are not permitted to view this page"
      )}

      {/* ✅ Voucher Preview Modal */}
      <Modal
        open={vouchPreviewModalOpen}
        onClose={handlePreviewModalClose}
        aria-labelledby="voucher-preview-modal"
        aria-describedby="voucher-preview"
      >
        <Box sx={prevVouchSelectionModalstyle}>
          <VoucherPreview
            panelShow={false}
            navbarShow={false}
            voucherToPreview={voucherToPreview}
          />

          <button
            type="button"
            data-mdb-ripple="true"
            data-mdb-ripple-color="light"
            className="mt-5 ml-2 inline-block px-6 py-2.5 bg-blue-600 text-white font-medium text-xs leading-tight uppercase rounded shadow-md hover:bg-blue-700 hover:shadow-lg hover:scale-110 focus:bg-blue-700 focus:shadow-lg focus:outline-none focus:ring-0 active:bg-blue-900 active:-translate-y-1 active:shadow-lg transform-all duration-150 ease-in-out"
            onClick={handlePreviewModalClose}
          >
            Close
          </button>
        </Box>
      </Modal>
    </div>
  );
};

export default VoucherColumnWiseEdit;
