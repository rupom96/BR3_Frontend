import React from 'react';
import axios from 'axios';
import { useState, useEffect, useCallback, useRef } from 'react';
import * as _ from 'lodash';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import produce from "immer";
import {
    Autocomplete,
    Box,
    Button,
    Checkbox,
    FormControlLabel,
    Grid,
    Radio,
    RadioGroup,
    TextField,
    Slider,
    Select,
    MenuItem,
    IconButton,
    Tooltip,
    Stack
} from "@mui/material";
import { Delete, Edit } from '@mui/icons-material';

import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs from 'dayjs';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';


import { useForm, Controller } from "react-hook-form";

import Popper from "@material-ui/core/Popper";

import { useStateContext } from '../../contexts/ContextProvider';
// import muiStyleCustom from '../muiStyleCustom';
import { redirect, useNavigate } from 'react-router-dom';

const VoucherColumnWiseEdit = (props) => {
    // ---[show/hide panel,navbar]---
    const navigate = useNavigate();

    const { voucherToEdit, setVoucherToEdit, jvToEdit, setJvToEdit, contraVouchToEdit, setContraVouchToEdit, debitVouchToEdit, setDebitVouchToEdit, creditVouchToEdit, setCreditVouchToEdit, vouchAgtVouchToEdit, setVouchAgtVouchToEdit } = useStateContext();
    setJvToEdit(0);
    setContraVouchToEdit(0);
    setDebitVouchToEdit(0);
    setCreditVouchToEdit(0);
    setVouchAgtVouchToEdit(0);

    var userInfo = { Name: '', LocationId: '' };
    if (localStorage.getItem("userInfo")) {
        userInfo = JSON.parse(localStorage.getItem("userInfo"));
        console.log("Session User");
        console.log(userInfo);
    }
    if (!(localStorage.getItem("userInfo"))) {
        navigate('/');
    }

    const { setShowPanel, setShowNavbar } = useStateContext();
    useEffect(() => {
        setShowPanel(props.panelShow);
        setShowNavbar(props.navbarShow);
    }, [])



    const { register, getValues, reset, control, setValue } = useForm();
    // const referenceRef = useRef(null);
    // const descriptionRef = useRef(null);
    const vouchNoInpRef = useRef(null);

    // ---[datepicker states]---

    const [dateFrom, setDateFrom] = useState(dayjs());
    const [dateTo, setDateTo] = useState(dayjs());

    const [voucherNumberOptions, setVoucherNumberOptions] = useState([]);

    const [voucherDetailRows, setVoucherDetailRows] = useState([]);

    const [voucherNumber, setVoucherNumber] = useState([]);

    const [voucherTypeOutput, setVoucherTypeOutput] = useState([{ Name: 'JV' }]);
    const [accountHeadOptions, setAccountHeadOptions] = useState([]);
    const [accountHeadFromOptions, setAccountHeadFromOptions] = useState([]);

    const [accountHeadFromOutput, setAccountHeadFromOutput] = useState([]);
    const [accountHeadToOutput, setAccountHeadToOutput] = useState(null);

    var brFeatures = JSON.parse(localStorage.getItem("brFeature"));

    ////-----------------auto comp list style-----------------
    const autoCompResStyles = (theme) => ({
        popper: {
            maxWidth: "fit-content",
            fontSize: "12px"
        }
    });

    const PopperMy = function (props) {
        return <Popper {...props} style={autoCompResStyles.popper} />;
    };

    useEffect(() => {
        if (dateTo && dateFrom && voucherTypeOutput) {
            console.log("1st if e dhukse");

            if (dateFrom.diff(dateTo) <= 0) {
                console.log("2nd if e dhukse");
                let dto = dayjs(dateTo).format('YYYY/MM/DD') + " 23:59";
                let dfrom = dayjs(dateFrom).format('YYYY/MM/DD') + " 00:00";

                // join multiple types if your API supports it
                const types = voucherTypeOutput.map(s => s.Name).join(',');

                // const accountIds = accountHeadFromOutput.map(s => s.AccountsId).join(',');

                // join multiple accountsHeadId if your API supports it
                const accountHeadStr = accountHeadFromOutput.map(s => s.AccountsId).join(',');
                console.log("accHead is not a  fucntion");
                console.log(accountHeadStr);



                var sendInfo = { DateTo: dto, DateFrom: dfrom, VoucherType: types, LocationId: userInfo.LocationId, CompanyId: userInfo.CompanyId }
                console.log(sendInfo);
                fetch(`${window.API_BASE_URL}/API/VoucherEdit/Get_DetailRowsByFilter?dateTo=${dto}&dateFrom=${dfrom}&vocuherType=${types || 'All'}&accountsIds=${accountHeadStr || 'ALL'}&locationId=${userInfo.LocationId}&companyId=${userInfo.CompanyId}`,{
                    headers: {
                        'Authorization': `Bearer ${userInfo?.UserToken || ''}`
                    }
                })
                    .then(res =>
                        res.json()
                        // console.log(res);
                    )
                    .then((data) => {
                        console.log(data);

                        //setVoucherNumberOptions(data);
                        setVoucherDetailRows(data);
                    })
                
            }
            else { 
                //setVoucherNumberOptions([]) 
                setVoucherDetailRows([]);
            }
        }
        else { 
            //setVoucherNumberOptions([]);
            setVoucherDetailRows([]); 
        }

    }, [])

    useEffect(() => {
      fetch(`${window.API_BASE_URL}/API/VoucherEdit/Get_AccountHead?companyId=${userInfo.CompanyId}&locationId=${userInfo.LocationId}`,{
            headers: {
                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
            }
        })
            .then(res =>
                res.json()
                // console.log(res);
            )
            .then((data) => {
                console.log("Fetched data AllAccountHead.....................");
                console.log(data);
                setAccountHeadOptions(data);
            })

        getVoucherHeadFromOptions(voucherNumber);
        
    }, [])

    useEffect(() => {
        const allowed = new Set((accountHeadFromOptions || []).map(o => o.AccountsId));
        setAccountHeadFromOutput(prev =>
            (Array.isArray(prev) ? prev : []).filter(s => allowed.has(s.AccountsId))
        );
    }, [accountHeadFromOptions]);
    


    const getVoucherHeadFromOptions = (selectedVouchers) => {
    // const [accountHeadOptions, setAccountHeadOptions] = useState([]);
        const selectedAllAsVoucherNo = Array.isArray(selectedVouchers) &&
        selectedVouchers.some(o => o?.VoucherId === 0);
		
		
		 const voucherIds= selectedAllAsVoucherNo? voucherNumberOptions.map(s => s.VoucherId).join(',') : selectedVouchers.map(s => s.VoucherId).join(',')


        fetch(`${window.API_BASE_URL}/API/VoucherEdit/Get_AccountHeadsOfSomeVouchers?companyId=${userInfo.CompanyId}&voucherIds=${voucherIds || '0'}`,{
            headers: {
                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
            }
        })
            .then(res =>
                res.json()
                // console.log(res);
            )
            .then((data) => {
                console.log("Fetched data AllAccountHead.....................");
                console.log(data);
                setAccountHeadFromOptions(data);
                // setAccountHeadFromOutput([]);
            })
    }


    function groupVoucherInfos(voucherInfos = []) {
        const byVoucher = new Map();

        for (const row of voucherInfos) {
            const vId = row.VoucherId; // GUID as string
            if (!byVoucher.has(vId)) {
            byVoucher.set(vId, {
                VoucherId: vId,
                VoucherNo: row.VoucherNo ?? '',
                VoucherDetails: []
            });
            }

            const group = byVoucher.get(vId);

            // keep the latest non-empty VoucherNo if they appear multiple times
            if (row.VoucherNo && !group.VoucherNo) group.VoucherNo = row.VoucherNo;

            // push the detail row (exclude VoucherNo — belongs to the header)
            group.VoucherDetails.push({
            VoucherDetailId: row.VoucherDetailId, // GUID string
            VoucherId: vId,                       // GUID string
            AccountsId: row.AccountsId,           // numeric
            BalanceType: row.BalanceType ?? '',
            Debit: row.Debit ? Number(row.Debit) : 0,
            Credit: row.Credit ? Number(row.Credit) : 0
            });
        }

        // Optional: sort details per voucher
        for (const v of byVoucher.values()) {
            v.VoucherDetails.sort((a, b) =>
            a.VoucherDetailId.localeCompare(b.VoucherDetailId)
            );
        }

        return Array.from(byVoucher.values());
    }

    function downloadInvalidVouchersTxt(invalidVouchers, allVouchers) {
        if (!invalidVouchers || invalidVouchers.length === 0) return;

        // Build lines
        const lines = ["Voucher errors:\n"];
        invalidVouchers.forEach((inv, idx) => {
            // Find VoucherNo for this VoucherId
            const voucher = allVouchers.find(v => v.VoucherId === inv.VoucherId);
            const voucherNo = voucher ? voucher.VoucherNo : inv.VoucherId;
            lines.push(`${idx + 1}. ${voucherNo} - ${inv.InValidMessage}`);
        });

        // Build text blob
        const blob = new Blob([lines.join("\n")], { type: "text/plain" });
        const url = URL.createObjectURL(blob);

        // Trigger download
        const link = document.createElement("a");
        link.href = url;
        link.download = "voucher_errors.txt";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }

    function processVouchers_v3(voucherInfoArray = [], accountsIds = []) {
        const deleteSet = new Set((accountsIds || []).map(n => Number(n)).filter(v => !Number.isNaN(v)));

        const invalidVouchers = [];
        const revisedVouchers = voucherInfoArray.map(voucher => {
            // clone & normalize numbers
            const cloned = {
            ...voucher,
            VoucherDetails: (voucher.VoucherDetails || []).map(d => ({
                ...d,
                Debit: Number(d.Debit || 0),
                Credit: Number(d.Credit || 0)
            }))
            };

            const working = cloned.VoucherDetails.map(r => ({ ...r }));
            const matches = new Set();
            let deletedDebit = 0;
            let deletedCredit = 0;

            // 1) Find matching rows & sum deletions
            for (let i = 0; i < working.length; i++) {
            const row = working[i];
            if (deleteSet.has(Number(row.AccountsId))) {
                matches.add(i);
                deletedDebit  += row.Debit;
                deletedCredit += row.Credit;
            }
            }

            // No matches -> return as-is
            if (matches.size === 0) return cloned;

            // 2) Compute "remaining after deletion" view (no mutations yet)
            const remaining = working.filter((_, idx) => !matches.has(idx));
            const remainingDebitRows  = remaining.filter(r => r.Debit  > 0);
            const remainingCreditRows = remaining.filter(r => r.Credit > 0);

            // 3) Net the difference
            const netDebitToReduce  = Math.max(0, deletedDebit  - deletedCredit); // reduce CREDIT by this
            const netCreditToReduce = Math.max(0, deletedCredit - deletedDebit);  // reduce DEBIT  by this

            const reasons = [];

            // 4) Validate ONLY if adjustment is required
            if (netDebitToReduce > 0) {
            // need exactly one credit row to reduce, and at least one debit row to remain
            if (remainingCreditRows.length === 0) {
                reasons.push(`Invalid because no remaining credit row exists to reduce by ${netDebitToReduce} in voucher "${voucher.VoucherNo}".`);
            } else if (remainingCreditRows.length > 1) {
                reasons.push(`Invalid because multiple remaining credit rows exist; cannot decide which to reduce by ${netDebitToReduce} in voucher "${voucher.VoucherNo}".`);
            } else if (remainingCreditRows[0].Credit < netDebitToReduce) {
                reasons.push(`Invalid because required credit reduction (${netDebitToReduce}) exceeds available credit (${remainingCreditRows[0].Credit}) in voucher "${voucher.VoucherNo}".`);
            }
            if (remainingDebitRows.length === 0) {
                reasons.push(`Invalid because deleting the target rows leaves no remaining debit row in voucher "${voucher.VoucherNo}".`);
            }
            }

            if (netCreditToReduce > 0) {
            // need exactly one debit row to reduce, and at least one credit row to remain
            if (remainingDebitRows.length === 0) {
                reasons.push(`Invalid because no remaining debit row exists to reduce by ${netCreditToReduce} in voucher "${voucher.VoucherNo}".`);
            } else if (remainingDebitRows.length > 1) {
                reasons.push(`Invalid because multiple remaining debit rows exist; cannot decide which to reduce by ${netCreditToReduce} in voucher "${voucher.VoucherNo}".`);
            } else if (remainingDebitRows[0].Debit < netCreditToReduce) {
                reasons.push(`Invalid because required debit reduction (${netCreditToReduce}) exceeds available debit (${remainingDebitRows[0].Debit}) in voucher "${voucher.VoucherNo}".`);
            }
            if (remainingCreditRows.length === 0) {
                reasons.push(`Invalid because deleting the target rows leaves no remaining credit row in voucher "${voucher.VoucherNo}".`);
            }
            }

            if (reasons.length) {
            invalidVouchers.push({ VoucherId: voucher.VoucherId, InValidMessage: reasons.join(' ') });
            return voucher; // unchanged
            }

            // 5) Apply changes
            // 5a) Nullify matched rows
            for (const idx of matches) {
            const r = working[idx];
            working[idx] = {
                VoucherDetailId: r.VoucherDetailId,
                VoucherId: "00000000-0000-0000-0000-000000000000",
                AccountsId: 0,
                BalanceType: '',
                Debit: 0,
                Credit: 0
            };
            }

            // 5b) Apply netted adjustment (if any)
            const remDeb = working.filter(r => r.Debit  > 0);
            const remCre = working.filter(r => r.Credit > 0);

            if (netDebitToReduce > 0 && remCre.length === 1) {
            remCre[0].Credit -= netDebitToReduce;
            }
            if (netCreditToReduce > 0 && remDeb.length === 1) {
            remDeb[0].Debit  -= netCreditToReduce;
            }

            return { ...cloned, VoucherDetails: working };
        });

        return { revisedVouchers, invalidVouchers };
    }



    const handleAccountHeadVoucherDetailRowsDelete = () => {
        const selectedAllAsVoucherNo = Array.isArray(voucherNumber) &&
        voucherNumber.some(o => o?.VoucherId === 0);
		
		
		 const voucherIds= selectedAllAsVoucherNo? voucherNumberOptions.map(s => s.VoucherId).join(',') : voucherNumber.map(s => s.VoucherId).join(',')

        fetch(`${window.API_BASE_URL}/API/VoucherEdit/Get_DetailRowsByVoucherIds?companyId=${userInfo.CompanyId}&voucherIds=${voucherIds || '0'}`,{
            headers: {
                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
            }
        })
            .then(res =>
                res.json()
                // console.log(res);
            )
            .then((data) => {
                console.log("Fetched data Voucher,VocuherDetail.....................");
                console.log(data);
                
                const voucherInfoArray= JSON.parse(JSON.stringify([...data]));

                // see chatGPT pro

                // 1. then need to make api to get voucherDetail rows
                // 2.then need to update and delete voucherDetailRows and delete posted transaction and again insert posted transaction

                const nested = groupVoucherInfos(voucherInfoArray);  // handles GUID strings

                console.log("Nested GroupBy Voucher Master -->");
                console.log(nested);

                const ids = (accountHeadFromOutput || []).map(x => Number(x.AccountsId));

                const { revisedVouchers, invalidVouchers } = processVouchers_v3(nested, [...ids]);

                console.log("revisedVocuhers--- jeita pathabo backend e");
                console.log(revisedVouchers);

                console.log("invalidVouchers--->");
                console.log(invalidVouchers);

                if(invalidVouchers.length===0){

                    var sendingObj={
                        Voucher: revisedVouchers,
                        UserInfos: userInfo
                    }


                    //send to update voucherDetail and delete voucherDetail
                    axios.post(`${window.API_BASE_URL}/API/VoucherEdit/DeleteVoucherAccountHeads`, sendingObj,{
                        headers: {
                            'Authorization': `Bearer ${userInfo?.UserToken || ''}`
                        }
                    })
                        .then(res => {
                            console.log("insert er axios!!")
                            if (res) {
                                console.log(res);


                                //Saved Successfully Notification....
                                Swal.fire({
                                    title: `Selected vouchers' heads got Deleted Successfully`,
                                    showDenyButton: false,
                                    icon: 'success',
                                    showCancelButton: false,
                                    confirmButtonText: 'OK',
                                    denyButtonText: ``,
                                }).then((result) => {
                                    /* Read more about isConfirmed, isDenied below */
                                    if (result.isConfirmed) {
                                        // setVoucherNumber(res.data);
                                    }
                                })
                                //clear all fields
                               setVoucherNumber([]);

                               //refetch VoucherNo
                                const dto = `${dayjs(dateTo).format('YYYY/MM/DD')} 23:59`;
                                const dfrom = `${dayjs(dateFrom).format('YYYY/MM/DD')} 00:00`;

                                // join multiple types if your API supports it
                                const types = voucherTypeOutput.map(s => s.Name).join(',');

                                // join multiple accountsHeadId if your API supports it
                                const accountHeadStr = accountHeadFromOutput.map(s => s.AccountsId).join(',');
                                console.log("accHead is not a  fucntion");
                                console.log(accountHeadStr);


                                fetch(
                                `${window.API_BASE_URL}/API/VoucherEdit/Get_VoucherNoColumnWiseEdit?` +
                                `dateTo=${dto}&dateFrom=${dfrom}&` +
                                // NOTE: your original code had "vocuherType" (typo?) — keep if API expects that
                                `vocuherType=${types || 'All'}&` + `accountsIds=${accountHeadStr || 'ALL'}&` +
                                `locationId=${userInfo.LocationId}&companyId=${userInfo.CompanyId}`,
                                { headers: { Authorization: `Bearer ${userInfo?.UserToken || ''}` } }
                                )
                                .then(r => r.json())
                                .then(setVoucherNumberOptions);
                            }
                        })
                }
                else{
                    // Download file if there are errors
                    toast.error("Check the voucher_errors txt file to see the error log!")
                    downloadInvalidVouchersTxt(invalidVouchers, nested);
                }

            })
    }


    const changeVoucherAccountHeads = () => {

        const selectedAllAsVoucherNo = Array.isArray(voucherNumber) &&
        voucherNumber.some(o => o?.VoucherId === 0);

        let sendingObj= {
            VoucherIds: selectedAllAsVoucherNo? voucherNumberOptions?.map(s => s.VoucherId).join(',') : voucherNumber?.map(s => s.VoucherId).join(','),
            AccountsIdTo: accountHeadToOutput?.AccountsId,
            AccountsIdToBalanceType: accountHeadToOutput?.BalanceType,
            AccountsIdsFrom: accountHeadFromOutput?.map(s => s.AccountsId).join(','),
            UserInfos: userInfo
        }   


        if(!sendingObj.VoucherIds){
            toast.error("Select certain vouchers or all");
            return false;
        }
       
        if(!sendingObj.AccountsIdsFrom){
            toast.error("Select accountHeadFrom");
            return false;
        }

        if(!sendingObj.AccountsIdTo){ //maane accountsIdTo nai
        //    toast.error("Select accountHeadTo");
        //    return false;
        handleAccountHeadVoucherDetailRowsDelete();
        }
        else{ //maane accountsIdTo ache
            axios.post(`${window.API_BASE_URL}/API/VoucherEdit/ChangeVoucherAccountHeads`, sendingObj,{
                        headers: {
                            'Authorization': `Bearer ${userInfo?.UserToken || ''}`
                        }
                    })
                        .then(res => {
                            console.log("insert er axios!!")
                            if (res) {
                                console.log(res);


                                //Saved Successfully Notification....
                                Swal.fire({
                                    title: `Selected vouchers' heads got changed Successfully`,
                                    showDenyButton: false,
                                    icon: 'success',
                                    showCancelButton: false,
                                    confirmButtonText: 'OK',
                                    denyButtonText: ``,
                                }).then((result) => {
                                    /* Read more about isConfirmed, isDenied below */
                                    if (result.isConfirmed) {
                                        // setVoucherNumber(res.data);
                                    }
                                })
                                //clear all fields
                               setVoucherNumber([]);

                               //refetch VoucherNo
                                const dto = `${dayjs(dateTo).format('YYYY/MM/DD')} 23:59`;
                                const dfrom = `${dayjs(dateFrom).format('YYYY/MM/DD')} 00:00`;

                                // join multiple types if your API supports it
                                const types = voucherTypeOutput.map(s => s.Name).join(',');

                                // join multiple accountsHeadId if your API supports it
                                const accountHeadStr = accountHeadFromOutput.map(s => s.AccountsId).join(',');
                                console.log("accHead is not a  fucntion");
                                console.log(accountHeadStr);


                                fetch(
                                `${window.API_BASE_URL}/API/VoucherEdit/Get_VoucherNoColumnWiseEdit?` +
                                `dateTo=${dto}&dateFrom=${dfrom}&` +
                                // NOTE: your original code had "vocuherType" (typo?) — keep if API expects that
                                `vocuherType=${types || 'All'}&` + `accountsIds=${accountHeadStr || 'ALL'}&` +
                                `locationId=${userInfo.LocationId}&companyId=${userInfo.CompanyId}`,
                                { headers: { Authorization: `Bearer ${userInfo?.UserToken || ''}` } }
                                )
                                .then(r => r.json())
                                .then(setVoucherNumberOptions);
                            }
                        })
        }

        

    }


    return (
        // return wrapper div
        <div className='mt-16 md:mt-2'>
            {brFeatures.EditPermissionOfPostedVouchers? (<div className="m-2 flex justify-center">
                <div className="block w-11/12 ">

                    {/* Main Card */}
                    <div className="block rounded-lg shadow-lg bg-white dark:bg-secondary-dark-bg  text-center">
                        {/* Main Card header */}
                        <div className="py-3 'bg-white text-xl dark:text-gray-200 text-start px-6 border-b border-gray-300">
                            Edit Voucher
                        </div>
                        {/* Main Card header--/-- */}

                        {/* Main Card body */}
                        <div className=" px-6 pb-4 text-start grid grid-cols-4 gap-4 mt-2">

                            <div className="col-span-4">

                                <form className='' >
                                    <div className='w-full grid-cols-3 grid gap-x-4 gap-y-1'>
                                        <LocalizationProvider dateAdapter={AdapterDayjs}>
                                            <DatePicker
                                                label="From"
                                                // inputFormat="DD/MM/YYYY HH:MM" blockletter HH means hours in 24h format, small letter hh means 12h format. dd/mm/yyyy value varies if DD/MM/YYY check urself. for am/pm= a, AM/PM= A
                                                //visit https://day.js.org/docs/en/parse/string-format for datetime formats
                                                inputFormat="DD/MM/YYYY"
                                                renderInput={(params) =>
                                                    <TextField
                                                        sx={{ width: '100%', marginTop: 1 }}
                                                        {...params}
                                                        {...register("dateFrom")}
                                                        // defaultValue={voucherDateState}
                                                        InputProps={{ ...params.InputProps, style: { fontSize: 13 } }}
                                                        InputLabelProps={{
                                                            ...params.InputLabelProps, style: { fontSize: 14 },

                                                        }}
                                                        variant="standard"
                                                        size="small"
                                                    />}
                                                value={dateFrom}
                                                onChange={(newValue) => {
                                                    console.log(voucherTypeOutput);
                                                    setDateFrom(newValue);
                                                    if (newValue && dateTo && voucherTypeOutput) {
                                                        if (newValue.diff(dateTo) <= 0) {
                                                            let dfrom = dayjs(newValue).format('YYYY/MM/DD') + " 00:00";
                                                            let dto = dayjs(dateTo).format('YYYY/MM/DD') + " 23:59";

                                                            // join multiple types if your API supports it
                                                            const types = voucherTypeOutput.map(s => s.Name).join(',');

                                                            // join multiple accountsHeadId if your API supports it
                                                            const accountHeadStr = accountHeadFromOutput.map(s => s.AccountsId).join(',');
                                                            console.log("accHead is not a  fucntion");
                                                            console.log(accountHeadStr);

                                                            var sendInfo = { DateTo: dto, DateFrom: dfrom, VoucherType: types, LocationId: userInfo.LocationId, CompanyId: userInfo.CompanyId }
                                                            console.log(sendInfo);
                                                            fetch(`${window.API_BASE_URL}/API/VoucherEdit/Get_VoucherNoColumnWiseEdit?dateTo=${dto}&dateFrom=${dfrom}&vocuherType=${types || 'All'}&accountsIds=${accountHeadStr || 'ALL'}&locationId=${userInfo.LocationId}&companyId=${userInfo.CompanyId}`,{
                                                                headers: {
                                                                    'Authorization': `Bearer ${userInfo?.UserToken || ''}`
                                                                }
                                                            })
                                                                .then(res =>
                                                                    res.json()
                                                                    // console.log(res);
                                                                )
                                                                .then((data) => {
                                                                    console.log(data);
                                                                    setVoucherNumberOptions(data);
                                                                })

                                                            console.log("fetch call hobe from dateFrom");

                                                        }
                                                        else { setVoucherNumberOptions([]) }
                                                    }
                                                    else { setVoucherNumberOptions([]) }
                                                }}
                                            />
                                        </LocalizationProvider>

                                        <LocalizationProvider dateAdapter={AdapterDayjs}>
                                            <DatePicker
                                                label="To"
                                                // inputFormat="DD/MM/YYYY HH:MM" blockletter HH means hours in 24h format, small letter hh means 12h format. dd/mm/yyyy value varies if DD/MM/YYY check urself. for am/pm= a, AM/PM= A
                                                //visit https://day.js.org/docs/en/parse/string-format for datetime formats
                                                inputFormat="DD/MM/YYYY"

                                                renderInput={(params) =>
                                                    <TextField
                                                        sx={{ width: '100%', marginTop: 1 }}
                                                        {...params}
                                                        {...register("dateTo")}
                                                        // defaultValue={voucherDateState}
                                                        InputProps={{ ...params.InputProps, style: { fontSize: 13 } }}
                                                        InputLabelProps={{
                                                            ...params.InputLabelProps, style: { fontSize: 14 },

                                                        }}
                                                        variant="standard"
                                                        size="small"
                                                    />}
                                                value={dateTo}
                                                onChange={(newValue) => {

                                                    console.log("date Changed");
                                                    console.log(newValue);
                                                    console.log(dateFrom.diff(newValue));

                                                    setDateTo(newValue);
                                                    if (newValue && dateFrom && voucherTypeOutput) {
                                                        if (dateFrom.diff(newValue) <= 0) {
                                                            let dto = dayjs(newValue).format('YYYY/MM/DD') + " 23:59";
                                                            let dfrom = dayjs(dateFrom).format('YYYY/MM/DD') + " 00:00";

                                                            console.log(dto);
                                                            // join multiple types if your API supports it
                                                            const types = voucherTypeOutput.map(s => s.Name).join(',');

                                                            // join multiple accountsHeadId if your API supports it
                                                            const accountHeadStr = accountHeadFromOutput.map(s => s.AccountsId).join(',');
                                                            console.log("accHead is not a  fucntion");
                                                            console.log(accountHeadStr);

                                                            var sendInfo = { DateTo: dto, DateFrom: dfrom, VoucherType: types, LocationId: userInfo.LocationId, CompanyId: userInfo.CompanyId }
                                                            console.log(sendInfo);
                                                            fetch(`${window.API_BASE_URL}/API/VoucherEdit/Get_VoucherNoColumnWiseEdit?dateTo=${dto}&dateFrom=${dfrom}&vocuherType=${types || 'All'}&accountsIds=${accountHeadStr || 'ALL'}&locationId=${userInfo.LocationId}&companyId=${userInfo.CompanyId}`,{
                                                                headers: {
                                                                    'Authorization': `Bearer ${userInfo?.UserToken || ''}`
                                                                }
                                                            })
                                                                .then(res =>
                                                                    res.json()
                                                                    // console.log(res);
                                                                )
                                                                .then((data) => {
                                                                    console.log(data);
                                                                    setVoucherNumberOptions(data);
                                                                })

                                                            console.log("fetch call hobe from dateFrom");

                                                        }
                                                        else { setVoucherNumberOptions([]) }
                                                    }
                                                    else { setVoucherNumberOptions([]) }
                                                }}
                                            />
                                        </LocalizationProvider>

                                        {/* <Autocomplete
                                        multiple
                                            id="JVtype"
                                            clearOnEscape
                                            size="small"

                                            options={[{ Name: 'All' },{ Name: 'JV' },{Name: 'CV'},{Name: 'DV'},{Name: 'CNR'}]}
                                            // defaultValue={(locationOutput) ? locationOutput : { Name: "", LocationId: "" }}
                                            // value={ }

                                            // defaultValue={{ Name: 'JV' }}
                                            getOptionLabel={(option) => (option.Name) ? option.Name : ""}

                                            onChange={(e, selectedOption) => {
                                                console.log(selectedOption);
                                                setVoucherTypeOutput(selectedOption);
                                                if (dateTo && dateFrom && selectedOption) {
                                                    console.log("1st if e dhukse");

                                                    if (dateFrom.diff(dateTo) <= 0) {
                                                        console.log("2nd if e dhukse");

                                                        let dto = dayjs(dateTo).format('YYYY/MM/DD') + " 23:59";
                                                        let dfrom = dayjs(dateFrom).format('YYYY/MM/DD') + " 00:00";

                                                        var sendInfo = { DateTo: dto, DateFrom: dfrom, VoucherType: selectedOption.Name, LocationId: userInfo.LocationId, CompanyId: userInfo.CompanyId }
                                                        console.log(sendInfo);
                                                        fetch(`${window.API_BASE_URL}/API/VoucherEdit/Get_VoucherNoColumnWiseEdit?dateTo=${dto}&dateFrom=${dfrom}&vocuherType=${selectedOption.Name}&locationId=${userInfo.LocationId}&companyId=${userInfo.CompanyId}`,{
                                                            headers: {
                                                                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
                                                            }
                                                        })
                                                            .then(res =>
                                                                res.json()
                                                                // console.log(res);
                                                            )
                                                            .then((data) => {
                                                                console.log(data);
                                                                setVoucherNumberOptions(data);
                                                            })
                                                        console.log("fetch call hobe from VoucherType");
                                                    }
                                                    else { setVoucherNumberOptions([]) }
                                                }
                                                else { setVoucherNumberOptions([]) }
                                                // setLocationOutput(selectedOption);
                                            }}
                                            renderInput={(params) => (
                                                <TextField
                                                    sx={{ width: '100%', marginTop: 1 }}
                                                    {...params}
                                                    {...register("JVtype")}

                                                    InputProps={{ ...params.InputProps, style: { fontSize: 13 } }}
                                                    InputLabelProps={{
                                                        ...params.InputLabelProps, style: { fontSize: 14 },

                                                    }}
                                                    // onChange={(newValue) => {
                                                    //     console.log("autocomp Changed")
                                                    // }}
                                                    label="Voucher Type" variant="standard" />
                                            )}
                                        /> */}

                                        <Autocomplete
                                            multiple
                                            disableCloseOnSelect
                                            id="JVtype"
                                            clearOnEscape
                                            size="small"
                                            options={[{ Name: 'JV' }, { Name: 'CV' }, { Name: 'DV' }, { Name: 'CNR' }]}
                                            // defaultValue={[{ Name: 'All' }]}                      // <- important for multiple
                                            value={voucherTypeOutput}                         
                                            isOptionEqualToValue={(o, v) => o.Name === v.Name}
                                            getOptionLabel={(o) => (typeof o === 'string' ? o : o?.Name ?? '')}
                                            onChange={(e, selected) => {
                                                console.log("Hello yo---->");
                                                console.log(selected);

                                                setVoucherTypeOutput([...selected]);       // selected is an ARRAY now
                                                

                                                if (dateTo && dateFrom) {
                                                if (dayjs(dateFrom).diff(dayjs(dateTo)) <= 0) {
                                                    const dto = `${dayjs(dateTo).format('YYYY/MM/DD')} 23:59`;
                                                    const dfrom = `${dayjs(dateFrom).format('YYYY/MM/DD')} 00:00`;

                                                    // join multiple types if your API supports it
                                                    const types = selected.map(s => s.Name).join(',');
                                                    // join multiple accountsHeadId if your API supports it
                                                    const accountHeadStr = accountHeadFromOutput.map(s => s.AccountsId).join(',');
                                                    console.log("accHead is not a  fucntion");
                                                    console.log(accountHeadStr);

                                                    fetch(
                                                    `${window.API_BASE_URL}/API/VoucherEdit/Get_VoucherNoColumnWiseEdit?` +
                                                    `dateTo=${dto}&dateFrom=${dfrom}&` +
                                                    // NOTE: your original code had "vocuherType" (typo?) — keep if API expects that
                                                    `vocuherType=${types || 'All'}&` + `accountsIds=${accountHeadStr || 'ALL'}&` +
                                                    `locationId=${userInfo.LocationId}&companyId=${userInfo.CompanyId}`,
                                                    { headers: { Authorization: `Bearer ${userInfo?.UserToken || ''}` } }
                                                    )
                                                    .then(r => r.json())
                                                    .then(setVoucherNumberOptions);
                                                } else {
                                                    setVoucherNumberOptions([]);
                                                }
                                                } else {
                                                setVoucherNumberOptions([]);
                                                }
                                            }}
                                            renderInput={(params) => (
                                                <TextField
                                                sx={{ width: '100%', mt: 1 }}
                                                {...params}
                                                InputProps={{ ...params.InputProps, style: { fontSize: 13 } }}
                                                InputLabelProps={{ ...params.InputLabelProps, style: { fontSize: 14 } }}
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
                                            className='col-span-3'
                                            options={accountHeadFromOptions}
                                            // defaultValue={[{ Name: 'All' }]}                      // <- important for multiple
                                            value={accountHeadFromOutput}                         
                                            isOptionEqualToValue={(o, v) => o.AccountsId === v.AccountsId}
                                            getOptionLabel={(o) => (typeof o === 'string' ? o : o?.AccountsName ?? '')}
                                            onChange={(e, selected) => {
                                                console.log("Hello yo---->");
                                                console.log(selected);

                                                setAccountHeadFromOutput([...selected]);       // selected is an ARRAY now
                                                

                                                if (dateTo && dateFrom) {
                                                if (dayjs(dateFrom).diff(dayjs(dateTo)) <= 0) {
                                                    const dto = `${dayjs(dateTo).format('YYYY/MM/DD')} 23:59`;
                                                    const dfrom = `${dayjs(dateFrom).format('YYYY/MM/DD')} 00:00`;

                                                    // join multiple types if your API supports it
                                                    const types = voucherTypeOutput.map(s => s.Name).join(',');

                                                    // join multiple accountsHeadId if your API supports it
                                                    const accountHeadStr = selected.map(s => s.AccountsId).join(',');
                                                    console.log("accHead is not a  fucntion");
                                                    console.log(accountHeadStr);


                                                    fetch(
                                                    `${window.API_BASE_URL}/API/VoucherEdit/Get_VoucherNoColumnWiseEdit?` +
                                                    `dateTo=${dto}&dateFrom=${dfrom}&` +
                                                    // NOTE: your original code had "vocuherType" (typo?) — keep if API expects that
                                                    `vocuherType=${types || 'All'}&` + `accountsIds=${accountHeadStr || 'ALL'}&` +
                                                    `locationId=${userInfo.LocationId}&companyId=${userInfo.CompanyId}`,
                                                    { headers: { Authorization: `Bearer ${userInfo?.UserToken || ''}` } }
                                                    )
                                                    .then(r => r.json())
                                                    .then(setVoucherNumberOptions);
                                                } else {
                                                    setVoucherNumberOptions([]);
                                                }
                                                } else {
                                                setVoucherNumberOptions([]);
                                                }
                                            }}
                                            renderInput={(params) => (
                                                <TextField
                                                sx={{ width: '100%', mt: 1 }}
                                                {...params}
                                                InputProps={{ ...params.InputProps, style: { fontSize: 13 } }}
                                                InputLabelProps={{ ...params.InputLabelProps, style: { fontSize: 14 } }}
                                                label="AccountsHeads From"
                                                variant="standard"
                                                />
                                            )}
                                        />

                                        <Autocomplete
                                            id="AccountHeadTo"
                                            clearOnEscape
                                            size="small"
                                            className='col-span-3'
                                            options={accountHeadOptions}
                                            // defaultValue={(locationOutput) ? locationOutput : { Name: "", LocationId: "" }}
                                            value={accountHeadToOutput}

                                            // defaultValue={locationOutput?.Name ? locationOutput?.Name : ''}
                                            getOptionLabel={(option) => (option.AccountsName) ? option.AccountsName : ""}

                                            onChange={(e, selected) => {
                                                console.log("Hello yo---->");
                                                console.log(selected);
                                                setAccountHeadToOutput(selected);       // selected is an ARRAY now
                                                
                                            }}
                                            // defaultValue={top100Films[2]}
                                            renderInput={(params) => (
                                                <TextField
                                                    sx={{ width: '100%', marginTop: 1 }}
                                                    {...params}
                                                    //{...register("AccountHeadTo")}

                                                    InputProps={{ ...params.InputProps, style: { fontSize: 13 } }}
                                                    InputLabelProps={{
                                                        ...params.InputLabelProps, style: { fontSize: 14 },

                                                    }}
                                                    onChange={(newValue) => {
                                                        console.log("autocomp Changed")
                                                    }}
                                                    label="Account Head To" variant="standard" />
                                            )}
                                        />


                                        <Autocomplete
                                            multiple
                                            disableCloseOnSelect
                                            id="VoucherNo"
                                            clearOnEscape
                                            size="small"
                                            className='col-span-3'
                                            options={[{VoucherId: 0, VoucherNo:'ALL'},...voucherNumberOptions] || []}
                                            // defaultValue={[{ Name: 'All' }]}                      // <- important for multiple
                                            value={voucherNumber}                         
                                            isOptionEqualToValue={(o, v) => o.VoucherId === v.VoucherId}
                                            getOptionLabel={(o) => (typeof o === 'string' ? o : o?.VoucherNo ?? '')}
                                            onChange={(e, selected) => {
                                                console.log("Hello yo---->");
                                                console.log(selected);
                                                const selectedIncludesAll=  selected.some(w=> w.VoucherId===0 || w.VoucherNo==='ALL');
                                                if(selectedIncludesAll){
                                                    let tempObj= {VoucherId: 0, VoucherNo:'ALL'};
                                                    setVoucherNumber([tempObj])
                                                    getVoucherHeadFromOptions([tempObj]);
                                                }
                                                else{
                                                    setVoucherNumber([...selected]);       // selected is an ARRAY now
                                                    getVoucherHeadFromOptions([...selected]);
                                                }
                                                
                                                
                                            }}
                                            renderInput={(params) => (
                                                <TextField
                                                sx={{ width: '100%', mt: 1 }}
                                                {...params}
                                                InputProps={{ ...params.InputProps, style: { fontSize: 13 } }}
                                                InputLabelProps={{ ...params.InputLabelProps, style: { fontSize: 14 } }}
                                                label="Voucher No."
                                                variant="standard"
                                                />
                                            )}
                                        />

                                    </div>
                                </form>
                            </div>

                        </div>
                        {/* Main Card Body--/-- */}

                        {/* Main Card footer */}
                        <div className="py-3 px-6 border-t text-start border-gray-300 text-gray-600">
                            <div className="flex gap-x-3">
                                <button
                                    type="button"
                                    data-mdb-ripple="true"
                                    data-mdb-ripple-color="light"
                                    className="inline-block px-6 py-2.5 bg-blue-600 text-white font-medium text-xs leading-tight uppercase rounded shadow-md hover:bg-blue-700 hover:shadow-lg hover:scale-110 focus:bg-blue-700 focus:shadow-lg focus:outline-none focus:ring-0 active:bg-blue-900  active:-translate-y-1 active:shadow-lg transform-all duration-150 ease-in-out"
                                    onClick={changeVoucherAccountHeads}
                                >Change</button>
                                

                                {/* <button
                                    type="button"
                                    data-mdb-ripple="true"
                                    data-mdb-ripple-color="light"
                                    className="inline-block px-6 py-2.5 bg-blue-600 text-white font-medium text-xs leading-tight uppercase rounded shadow-md hover:bg-blue-700 hover:shadow-lg hover:scale-110 focus:bg-blue-700 focus:shadow-lg focus:outline-none focus:ring-0 active:bg-blue-900  active:-translate-y-1 active:shadow-lg transform-all duration-150 ease-in-out"
                                    onClick={() => { }}
                                >Clear</button> */}

                            </div>

                        </div>
                        {/* Main Card footer--/-- */}
                    </div>
                    {/* Main Card--/-- */}

                </div>
            </div>) : 'You are not permitted to view this page'}
            

        </div >
        // return wrapper div--/--
    )
}

export default VoucherColumnWiseEdit