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
  Modal,
  CircularProgress,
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
import {
  isExpenseRow,
  processExpenseVouchers,
} from "./expenseVoucherLogic";

const VoucherColumnWiseEdit = (props) => {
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
  }
  if (!localStorage.getItem("userInfo")) {
    navigate("/");
  }

  // const { setShowPanel, setShowNavbar } = useStateContext();
  // useEffect(() => {
  //   setShowPanel(props.panelShow);
  //   setShowNavbar(props.navbarShow);
  //   // eslint-disable-next-line react-hooks/exhaustive-deps
  // }, []);

  const { register } = useForm();
  const vouchNoInpRef = useRef(null);

  const [dateFrom, setDateFrom] = useState(dayjs());
  const [dateTo, setDateTo] = useState(dayjs());

  const [voucherTypeOutput, setVoucherTypeOutput] = useState([{ Name: "JV" }]);
  const [accountHeadOptions, setAccountHeadOptions] = useState([]);
  const [accountHeadFromOptions, setAccountHeadFromOptions] = useState([]);
  const [accountHeadFromOutput, setAccountHeadFromOutput] = useState([]);
  const [accountHeadToOutput, setAccountHeadToOutput] = useState(null);

  const [voucherDetailRows, setVoucherDetailRows] = useState([]);
  const [rowSelection, setRowSelection] = useState({});

  const brFeatures = JSON.parse(localStorage.getItem("brFeature"));

  const autoCompResStyles = (theme) => ({
    popper: {
      maxWidth: "fit-content",
      fontSize: "12px",
    },
  });

  const PopperMy = function (props) {
    return <Popper {...props} style={autoCompResStyles.popper} />;
  };

  //  NEW: loading states (Requirement #1 & #2)
  const [isGridLoading, setIsGridLoading] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false); // for Change button (includes delete flow)

  //  Voucher Preview modal state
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
          setAccountHeadFromOptions(data);
        });
    },
    [userInfo.CompanyId, userInfo?.UserToken]
  );

  useEffect(() => {
    const allowed = new Set(
      (accountHeadFromOptions || []).map((o) => o.AccountsId)
    );
    setAccountHeadFromOutput((prev) =>
      (Array.isArray(prev) ? prev : []).filter((s) => allowed.has(s.AccountsId))
    );
  }, [accountHeadFromOptions]);

  //  IMPORTANT CHANGE (Requirement #2):
  //    - Do NOT auto-fetch on filter changes
  //    - Fetch only when user clicks "Load"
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

    setVoucherDetailRows([]);
    setIsGridLoading(true); //  loader on grid + load button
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
        // ponytail: keep only posted rows; API has no Posted filter param
        setVoucherDetailRows(
          Array.isArray(data) ? data.filter((r) => r.Posted === true) : []
        );
        setRowSelection({});
      })
      .catch((e) => {
        console.error(e);
        setVoucherDetailRows([]);
        setRowSelection({});
      })
      .finally(() => {
        setIsGridLoading(false);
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

  function groupVoucherInfos(voucherInfos = []) {
    const byVoucher = new Map();

    for (const row of voucherInfos) {
      const vId = row.VoucherId;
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
        VoucherDetailId: row.VoucherDetailId,
        VoucherId: vId,
        AccountsId: row.AccountsId,
        BalanceType: row.BalanceType ?? "",
        Debit: row.Debit ? Number(row.Debit) : 0,
        Credit: row.Credit ? Number(row.Credit) : 0,
        accGroupName: row.AccGroupName ?? "",
        identificationType: row.IdentificationType ?? "",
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

    const lines = [
      "Voucher Processing Report",
      "The following vouchers could not be processed. Each entry lists the voucher and the reason it was rejected.",
      "",
    ];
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

  function processVouchers_v4(
    voucherInfoArray = [],
    selectedVoucherDetailIds = []
  ) {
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

      for (let i = 0; i < working.length; i++) {
        const row = working[i];
        if (selectedSet.has(String(row.VoucherDetailId))) {
          matches.add(i);
          deletedDebit += row.Debit;
          deletedCredit += row.Credit;
        }
      }

      if (matches.size === 0) return cloned;

      //  NEW RULE (already in your code): selecting ALL rows of a voucher is INVALID
      if (matches.size === working.length) {
        invalidVouchers.push({
          VoucherId: voucher.VoucherId,
          InValidMessage: `All accountsHead of a voucher is selected of "${voucher.VoucherNo}", so these accounts head cannot get deleted.`,
        });
        return voucher;
      }

      const remaining = working.filter((_, idx) => !matches.has(idx));
      const remainingDebitRows = remaining.filter((r) => r.Debit > 0);
      const remainingCreditRows = remaining.filter((r) => r.Credit > 0);

      const netDebitToReduce = Math.max(0, deletedDebit - deletedCredit);
      const netCreditToReduce = Math.max(0, deletedCredit - deletedDebit);

      const reasons = [];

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
        return voucher;
      }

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

      const remDeb = working.filter((r) => r.Debit > 0);
      const remCre = working.filter((r) => r.Credit > 0);

      if (netDebitToReduce > 0 && remCre.length === 1)
        remCre[0].Credit -= netDebitToReduce;
      if (netCreditToReduce > 0 && remDeb.length === 1)
        remDeb[0].Debit -= netCreditToReduce;

      return { ...cloned, VoucherDetails: working };
    });

    return { revisedVouchers, invalidVouchers };
  }

  //  helper: map your row -> .NET VoucherDetail model shape
  const toVoucherDetailModel = (r) => ({
    VoucherDetailId: r?.VoucherDetailId,
    VoucherId: r?.VoucherId,
    AccountsId: r?.AccountsId,
    BalanceType: r?.BalanceType ?? "",
    Debit: Number(r?.Debit || 0),
    Credit: Number(r?.Credit || 0),
  });

  //  Delete by selected voucherDetail rows
  const handleAccountHeadVoucherDetailRowsDelete = (selectedDetailRows) => {
    const selected = Array.isArray(selectedDetailRows) ? selectedDetailRows : [];
    if (selected.length === 0) {
      toast.error("Select at least one VoucherDetail row from the grid.");
      return;
    }

    setIsActionLoading(true); //  disable Change button + show spinner

    const selectedVoucherDetailIds = selected.map((r) =>
      String(r.VoucherDetailId)
    );
    const voucherIds = _.uniq(selected.map((r) => String(r.VoucherId))).join(",");

    fetch(
      `${window.API_BASE_URL}/API/VoucherEdit/Get_DetailRowsByVoucherIds?companyId=${userInfo.CompanyId}&voucherIds=${
        voucherIds || "0"
      }`,
      { headers: { Authorization: `Bearer ${userInfo?.UserToken || ""}` } }
    )
      .then((res) => res.json())
      .then((data) => {
        const voucherInfoArray = JSON.parse(
          JSON.stringify([...(Array.isArray(data) ? data : [])])
        );
        const nested = groupVoucherInfos(voucherInfoArray);

        const selectedIdSet = new Set(selectedVoucherDetailIds.map(String));

        // Feature gate: expense-specific rules apply only when ExpenseWithRestriction is on.
        // When off, expense rows behave like any other row -> everything uses v4 (old behavior).
        const expenseRestrictionOn = !!brFeatures?.ExpenseWithRestriction;

        // Partition: vouchers with >=1 SELECTED expense row -> new tiered logic;
        // the rest -> existing v4 logic. (Expense presence keys off the selected rows.)
        const expenseVouchers = [];
        const plainVouchers = [];
        for (const v of nested) {
          const hasSelectedExpense =
            expenseRestrictionOn &&
            (v.VoucherDetails || []).some(
              (d) => selectedIdSet.has(String(d.VoucherDetailId)) && isExpenseRow(d)
            );
          (hasSelectedExpense ? expenseVouchers : plainVouchers).push(v);
        }

        const plainRes = processVouchers_v4(plainVouchers, selectedVoucherDetailIds);
        const expRes = processExpenseVouchers(expenseVouchers, selectedVoucherDetailIds);

        const revisedVouchers = [
          ...(plainRes.revisedVouchers || []),
          ...(expRes.revisedVouchers || []),
        ];
        const invalidVouchers = [
          ...(plainRes.invalidVouchers || []),
          ...(expRes.invalidVouchers || []),
        ];
        const voucherIdsToDelete = expRes.voucherIdsToDelete || [];

        // Build payload from VALID vouchers only (invalid vouchers are excluded entirely).
        const invalidIdSet = new Set(
          (invalidVouchers || []).map((v) => String(v.VoucherId))
        );
        const revisedVoucherDetails = (revisedVouchers || [])
          .filter((v) => !invalidIdSet.has(String(v?.VoucherId))) // drop invalid vouchers
          .filter((v) => !v?.__emptied) // emptied vouchers go via VoucherIdsToDelete
          .flatMap((v) => v?.VoucherDetails || [])
          .map((d) => ({
            VoucherDetailId: d?.VoucherDetailId,
            VoucherId: d?.VoucherId,
            AccountsId: d?.AccountsId,
            BalanceType: d?.BalanceType ?? "",
            Debit: Number(d?.Debit || 0),
            Credit: Number(d?.Credit || 0),
          }));

        const sendingObj = {
          VoucherDetail: revisedVoucherDetails,
          VoucherIdsToDelete: voucherIdsToDelete.length
            ? voucherIdsToDelete.join(",")
            : null,
          UserInfos: userInfo,
        };

        // POST the valid deletions, then show success + refresh the grid.
        const postValidDeletion = () =>
          axios
            .post(
              `${window.API_BASE_URL}/API/VoucherEdit/DeleteVoucherAccountHeads`,
              sendingObj,
              { headers: { Authorization: `Bearer ${userInfo?.UserToken || ""}` } }
            )
            .then((res) => {
              if (res) {
                Swal.fire({
                  title: `Selected voucher detail rows got Deleted Successfully`,
                  showDenyButton: false,
                  icon: "success",
                  showCancelButton: false,
                  confirmButtonText: "OK",
                  denyButtonText: ``,
                });

                setRowSelection({});
                //  optional: refresh grid data (only if already loaded before)
                fetchDetailRowsByFilter();
              }
            });

        const hasValidToSend =
          revisedVoucherDetails.length > 0 || voucherIdsToDelete.length > 0;

        // All selected vouchers valid -> proceed straight to POST.
        if (invalidVouchers.length === 0) {
          return postValidDeletion();
        }

        // Every selected voucher is invalid -> nothing to send. Download the report
        // and inform the user instead of showing a false success.
        if (!hasValidToSend) {
          downloadInvalidVouchersTxt(invalidVouchers, nested);
          Swal.fire({
            title: "No eligible vouchers to process",
            text: "All of your selected vouchers are invalid or ineligible for this operation. A file listing each voucher and the reason it could not be processed has been downloaded for your review.",
            icon: "error",
            confirmButtonText: "OK",
          });
          return null;
        }

        // Some (but not all) vouchers invalid -> ask the user how to proceed.
        return Swal.fire({
          title: "Some vouchers are invalid",
          text: "Some of your selected vouchers are ineligible or invalid. Do you still want to continue for those which are eligible and valid?",
          icon: "warning",
          width: 680,
          showConfirmButton: true,
          confirmButtonText: "Yes",
          showDenyButton: true,
          denyButtonText: "Yes and See Problems",
          showCancelButton: true,
          cancelButtonText: "Close",
          // "See problems first" downloads the errors file WITHOUT closing the dialog.
          footer:
            '<button id="vce-see-problems" class="swal2-styled" style="background-color:#f0ad4e;">See problems first</button>',
          didOpen: () => {
            const actions = Swal.getActions();
            const seeBtn = document.getElementById("vce-see-problems");

            // Pull "See problems first" into the main action row so all buttons align.
            if (actions && seeBtn) actions.appendChild(seeBtn);
            if (actions) {
              actions.style.flexWrap = "nowrap";
              actions.style.gap = "6px";
            }

            // Compact all buttons so they fit on one line.
            [
              Swal.getConfirmButton(),
              Swal.getDenyButton(),
              Swal.getCancelButton(),
              seeBtn,
            ]
              .filter(Boolean)
              .forEach((b) => {
                b.style.fontSize = "12px";
                b.style.padding = "7px 12px";
                b.style.margin = "0";
              });

            if (seeBtn) {
              seeBtn.addEventListener("click", () =>
                downloadInvalidVouchersTxt(invalidVouchers, nested)
              );
            }
          },
        }).then((result) => {
          if (result.isConfirmed) {
            // Yes -> send valid ones only
            return postValidDeletion();
          }
          if (result.isDenied) {
            // Yes and See Problems -> download errors + send valid ones only
            downloadInvalidVouchersTxt(invalidVouchers, nested);
            return postValidDeletion();
          }
          // Close / dismissed -> do nothing
          return null;
        });
      })
      .catch((e) => {
        console.error(e);
      })
      .finally(() => {
        setIsActionLoading(false);
      });
  };

  //  Change by selected voucherDetail rows
  const changeVoucherAccountHeads = (selectedDetailRows) => {
    const selected = Array.isArray(selectedDetailRows) ? selectedDetailRows : [];
    if (selected.length === 0) {
      toast.error("Select at least one VoucherDetail row from the grid.");
      return;
    }

    const sendingObj = {
      VoucherDetail: selected.map(toVoucherDetailModel),
      AccountsIdTo: accountHeadToOutput?.AccountsId,
      AccountsIdToBalanceType: accountHeadToOutput?.BalanceType,
      UserInfos: userInfo,
    };

    // If no "to" -> treat as delete
    if (!sendingObj.AccountsIdTo) {
      handleAccountHeadVoucherDetailRowsDelete(selected);
      return;
    }

    setIsActionLoading(true); //  disable Change button + show spinner

    axios
      .post(`${window.API_BASE_URL}/API/VoucherEdit/ChangeVoucherAccountHeads`, sendingObj, {
        headers: { Authorization: `Bearer ${userInfo?.UserToken || ""}` },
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
          //  optional: refresh grid data (only if already loaded before)
          fetchDetailRowsByFilter();
        }
      })
      .catch((e) => {
        console.error(e);
      })
      .finally(() => {
        setIsActionLoading(false);
      });
  };

  const columns = useMemo(
    () => [
      {
        accessorKey: "VoucherNo",
        header: "Voucher No",
        size: 220,

        GroupedCell: ({ cell, row }) => {
          const vNo = cell.getValue() ?? "";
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
      {
        accessorKey: "Date",
        header: "Date",
        size: 110,
        // group by calendar day (ignore any time component)
        getGroupingValue: (row) =>
          row?.Date ? dayjs(row.Date).format("YYYY/MM/DD") : "",
        Cell: ({ cell }) => {
          const v = cell.getValue();
          return v ? dayjs(v).format("DD/MM/YYYY") : "";
        },
        GroupedCell: ({ cell }) => {
          const v = cell.getValue();
          return v ? dayjs(v).format("DD/MM/YYYY") : "";
        },
      },
      {
        accessorKey: "AccountsName",
        header: "Accounts Name",
        size: 220,
        Cell: ({ cell }) => {
          const text = cell.getValue() ?? "";
          return (
            <Tooltip title={text}>
              <span
                style={{
                  display: "block",
                  maxWidth: "200px",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {text}
              </span>
            </Tooltip>
          );
        },
      },
      { accessorKey: "Debit", header: "Debit",size: 110 },
      { accessorKey: "Credit", header: "Credit",size: 110 },
      {
        accessorKey: "Particulars",
        header: "Particulars",
        // size: 280,
        Cell: ({ cell }) => {
          const text = cell.getValue() ?? "";
          return (
            <Tooltip title={text}>
              <span
                style={{
                  display: "block",
                  maxWidth: "260px",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {text}
              </span>
            </Tooltip>
          );
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const selectedOriginalRows = useMemo(() => {
    const keys = Object.keys(rowSelection || {}).filter((k) => rowSelection[k]);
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

    const onlySelectedAccounts = Array.from(totalMap.values()).filter(
      (x) => x.selectedDebit !== 0 || x.selectedCredit !== 0
    );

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
            <div className="block rounded-lg shadow-lg bg-white dark:bg-secondary-dark-bg text-center">
              <div className="py-3 'bg-white text-xl dark:text-gray-200 text-start px-6 border-b border-gray-300">
                Voucher Batch  Wise Edit
              </div>

              <div className="px-6 pb-4 text-start grid grid-cols-4 gap-4 mt-2">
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
                        onChange={(e, selected) => setVoucherTypeOutput([...selected])}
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
                        isOptionEqualToValue={(o, v) => o.AccountsId === v.AccountsId}
                        getOptionLabel={(o) =>
                          typeof o === "string" ? o : o?.AccountsName ?? ""
                        }
                        onChange={(e, selected) => setAccountHeadFromOutput([...selected])}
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

                      {/*  NEW: Load button (Requirement #2) */}
                      <div className="col-span-3 mt-2 flex justify-start">
                        <button
                          type="button"
                          data-mdb-ripple="true"
                          data-mdb-ripple-color="light"
                          disabled={isGridLoading || isActionLoading}
                          className={`inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white font-medium text-xs leading-tight rounded shadow-md
                            hover:bg-blue-700 hover:shadow-lg hover:scale-110 focus:bg-blue-700 focus:shadow-lg focus:outline-none focus:ring-0
                            active:bg-blue-900 active:-translate-y-1 active:shadow-lg transform-all duration-150 ease-in-out
                            ${(isGridLoading || isActionLoading) ? "opacity-60 cursor-not-allowed hover:scale-100" : ""}`}
                          onClick={fetchDetailRowsByFilter}
                        >
                          {isGridLoading ? (
                            <>
                              Please wait
                              <CircularProgress size={16} color="inherit" />
                            </>
                          ) : (
                            "Load"
                          )}
                        </button>
                      </div>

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
                            grouping: ["Date", "VoucherNo"],
                            isLoading: isGridLoading, //  loader spinner in grid (Requirement #1)
                          }}
                          enableGrouping
                          initialState={{
                            density: "compact",
                            grouping: ["Date", "VoucherNo"],
                            expanded: true,
                          }}
                          muiTableContainerProps={{ sx: { maxHeight: "55vh" } }}
                          muiTableHeadCellProps={{
                            sx: { fontWeight: "Bold", fontSize: "13px" },
                          }}


                          //  HIDE “Grouped by …” and “Selected …” in toolbar
                          // enableToolbarInternalActions={false}
                          // renderTopToolbarCustomActions={() => null}
                          // renderToolbarInternalActions={() => null}
                          // renderBottomToolbarCustomActions={() => null}
                          // renderBottomToolbar={() => null}
                          muiToolbarAlertBannerProps={{ sx: { display: "none" } }}
                          muiTopToolbarProps={{ sx: { "& .MuiAlert-root": { display: "none" } } }}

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

              <div className="py-3 px-6 border-t text-start border-gray-300 text-gray-600">
                <div className="flex gap-x-3">
                  <button
                    type="button"
                    data-mdb-ripple="true"
                    data-mdb-ripple-color="light"
                    disabled={isGridLoading || isActionLoading} //  disabled while loading (Requirement #1)
                    className={`inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white font-medium text-xs leading-tight uppercase rounded shadow-md
                      hover:bg-blue-700 hover:shadow-lg hover:scale-110 focus:bg-blue-700 focus:shadow-lg focus:outline-none focus:ring-0
                      active:bg-blue-900 active:-translate-y-1 active:shadow-lg transform-all duration-150 ease-in-out
                      ${(isGridLoading || isActionLoading) ? "opacity-60 cursor-not-allowed hover:scale-100" : ""}`}
                    onClick={() => changeVoucherAccountHeads(selectedOriginalRows)}
                  >
                    {isActionLoading ? (
                      <>
                        Please wait
                        <CircularProgress size={16} color="inherit" />
                      </>
                    ) : (
                      "Change"
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        "You are not permitted to view this page"
      )}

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
