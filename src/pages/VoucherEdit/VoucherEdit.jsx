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
import PageModal from './PageModal';
import JournalVoucher from '../JournalVoucher/JournalVoucher';
import VoucherAgainstVoucher from '../VoucherAgainstVoucher/VoucherAgainstVoucher';
import ContraVoucher from '../ContraVoucher/ContraVoucher';
import CreditVoucher from '../CreditVoucher/CreditVoucher';
import DebitVoucher from '../DebitVoucher/DebitVoucher';

// "All" accounts head option. Kept outside the component so its identity stays
// stable for the Autocomplete `value` prop / `isOptionEqualToValue`.
const ALL_ACCOUNT = { AccountsName: 'All', AccountsId: 0 };

const VoucherEdit = (props) => {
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

    var brFeatures = {};
    if (localStorage.getItem("brFeature")) {
        brFeatures = JSON.parse(localStorage.getItem("brFeature"));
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

    const [voucherNumber, setVoucherNumber] = useState({ VoucherNo: '', VoucherId: '' });

    const [voucherTypeOutput, setVoucherTypeOutput] = useState({ Name: 'JV' });

    const [accountHeadOptions, setAccountHeadOptions] = useState([ALL_ACCOUNT]);
    const [accountHeadOutput, setAccountHeadOutput] = useState(ALL_ACCOUNT);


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

    // Single place that loads the Voucher No. options. Every filter (From, To,
    // Voucher Type, Accounts Head) calls this with its freshly picked value,
    // because the corresponding state is not updated yet at that point.
    // accId falsy / 0 --> "All", i.e. no accounts head filter is sent.
    const loadVoucherNos = useCallback((dFrom, dTo, vType, accId) => {
        if (!dFrom || !dTo || !vType || dFrom.diff(dTo) > 0) {
            setVoucherNumberOptions([]);
            setVoucherNumber({ VoucherNo: '', VoucherId: '' });
            return;
        }

        let dto = dayjs(dTo).format('YYYY/MM/DD') + " 23:59";
        let dfrom = dayjs(dFrom).format('YYYY/MM/DD') + " 00:00";
        let accParam = (Number(accId) > 0) ? `&accountsId=${accId}` : '';

        var sendInfo = { DateTo: dto, DateFrom: dfrom, VoucherType: vType, AccountsId: accId, LocationId: userInfo.LocationId, CompanyId: userInfo.CompanyId }
        console.log(sendInfo);

        fetch(`${window.API_BASE_URL}/API/VoucherEdit/Get_VoucherNo?dateTo=${dto}&dateFrom=${dfrom}&vocuherType=${vType}&companyId=${userInfo.CompanyId}${accParam}`, {
            headers: {
                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
            }
        })
            .then(res => res.json())
            .then((data) => {
                console.log(data);
                setVoucherNumberOptions(data || []);
                // the previously picked voucher may not be in the new list anymore
                setVoucherNumber({ VoucherNo: '', VoucherId: '' });
            })
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        loadVoucherNos(dateFrom, dateTo, voucherTypeOutput?.Name, accountHeadOutput?.AccountsId);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    // ---[accounts head options for the filter bar]---
    useEffect(() => {
        fetch(`${window.API_BASE_URL}/API/VoucherEdit/Get_AccountHead?companyId=${userInfo.CompanyId}&locationId=${userInfo.LocationId}`, {
            headers: {
                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
            }
        })
            .then(res => res.json())
            .then((data) => {
                setAccountHeadOptions([ALL_ACCOUNT, ...(data || [])]);
            })
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const redirectToEditJV = () => {
        if (!voucherNumber?.VoucherId) {
            toast.error('You must select a voucher no. to edit!');
            return;
        }

        // set the context so JournalVoucher knows what to load
        setJvToEdit(voucherNumber);
        setContraVouchToEdit(0);
        setDebitVouchToEdit(0);
        setCreditVouchToEdit(0);
        setVouchAgtVouchToEdit(0);

        // render the page component directly inside the modal
        openPageInModal('Edit Journal Voucher', <JournalVoucher panelShow={true} navbarShow={true} />);
    }


   const redirectToDebitVoucher = () => {
    if (!voucherNumber?.VoucherId) {
        toast.error('You must select a voucher no. to edit!');
        return;
    }

    setDebitVouchToEdit(voucherNumber);
    setJvToEdit(0);
    setContraVouchToEdit(0);
    setCreditVouchToEdit(0);
    setVouchAgtVouchToEdit(0);

    openPageInModal(
        'Edit Debit Voucher',
        <DebitVoucher
        panelShow={true}
        navbarShow={true}
        />
    );
    };

    const redirectToCreditVoucher = () => {
    if (!voucherNumber?.VoucherId) {
        toast.error('You must select a voucher no. to edit!');
        return;
    }

    setCreditVouchToEdit(voucherNumber);
    setJvToEdit(0);
    setContraVouchToEdit(0);
    setDebitVouchToEdit(0);
    setVouchAgtVouchToEdit(0);

    openPageInModal(
        'Edit Credit Voucher',
        <CreditVoucher
        panelShow={true}
        navbarShow={true}
        />
    );
    };

    const redirectToContraVoucher = () => {
    if (!voucherNumber?.VoucherId) {
        toast.error('You must select a voucher no. to edit!');
        return;
    }

    setContraVouchToEdit(voucherNumber);
    setJvToEdit(0);
    setDebitVouchToEdit(0);
    setCreditVouchToEdit(0);
    setVouchAgtVouchToEdit(0);

    openPageInModal(
        'Edit Contra Voucher',
        <ContraVoucher
        panelShow={true}
        navbarShow={true}
        />
    );
    };

    const redirectToVouchAgtVouch = () => {
    if (!voucherNumber?.VoucherId) {
        toast.error('You must select a voucher no. to edit!');
        return;
    }

    setVouchAgtVouchToEdit(voucherNumber);
    setJvToEdit(0);
    setContraVouchToEdit(0);
    setDebitVouchToEdit(0);
    setCreditVouchToEdit(0);

    openPageInModal(
        'Edit Voucher Against Voucher',
        <VoucherAgainstVoucher
        panelShow={true}
        navbarShow={true}
        />
    );
    };


    const [modalOpen, setModalOpen] = useState(false);
    const [modalTitle, setModalTitle] = useState('');
    const [modalContent, setModalContent] = useState(null);

    const openPageInModal = (title, content) => {
    setModalTitle(title);
    setModalContent(content);
    setModalOpen(true);
    };

    const deleteVoucher = () => {
        if (!voucherNumber?.VoucherId) {
            toast.error('You must select a voucher no. to delete!');
            return;
        }

        Swal.fire({
            title: `Delete voucher "${voucherNumber.VoucherNo}"?`,
            text: 'This removes it from PostedTransaction, VoucherDetail and Voucher. This cannot be undone.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Yes, delete it!',
            cancelButtonText: 'Cancel',
        }).then((result) => {
            if (!result.isConfirmed) return;

            axios.post(`${window.API_BASE_URL}/API/VoucherEdit/Delete_Voucher`, { VoucherId: voucherNumber.VoucherId }, {
                headers: {
                    'Authorization': `Bearer ${userInfo?.UserToken || ''}`
                }
            })
                .then(res => {
                    if (res.data > 0) {
                        toast.success(`Voucher "${voucherNumber.VoucherNo}" deleted successfully`);
                        // drop the deleted voucher from the dropdown and clear selection
                        setVoucherNumberOptions((prev) => prev.filter((v) => v.VoucherId !== voucherNumber.VoucherId));
                        setVoucherNumber({ VoucherNo: '', VoucherId: '' });
                    } else {
                        toast.error(`Delete failed: ${res.data}`);
                    }
                })
                .catch((err) => {
                    console.log(err);
                    toast.error('Delete failed, server error.');
                });
        });
    };

    const closeModal = () => {
    setModalOpen(false);
    setModalContent(null);
    };


    return (
        // return wrapper div
        <div className='mt-16 md:mt-2'>

            <div className="m-2 flex justify-center">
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
                                    <div className='w-full grid-cols-4 grid gap-x-4 gap-y-1'>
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
                                                    loadVoucherNos(newValue, dateTo, voucherTypeOutput?.Name, accountHeadOutput?.AccountsId);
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

                                                    setDateTo(newValue);
                                                    loadVoucherNos(dateFrom, newValue, voucherTypeOutput?.Name, accountHeadOutput?.AccountsId);
                                                }}
                                            />
                                        </LocalizationProvider>

                                        <Autocomplete
                                            id="JVtype"
                                            clearOnEscape
                                            size="small"

                                            options={[{ Name: 'All' },{ Name: 'JV' },{Name: 'CV'},{Name: 'DV'},{Name: 'CNR'}]}
                                            // defaultValue={(locationOutput) ? locationOutput : { Name: "", LocationId: "" }}
                                            // value={ }

                                            defaultValue={{ Name: 'JV' }}
                                            getOptionLabel={(option) => (option.Name) ? option.Name : ""}

                                            onChange={(e, selectedOption) => {
                                                console.log(selectedOption);
                                                setVoucherTypeOutput(selectedOption);
                                                loadVoucherNos(dateFrom, dateTo, selectedOption?.Name, accountHeadOutput?.AccountsId);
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
                                        />

                                        <Autocomplete
                                            id="AccountsHead"
                                            clearOnEscape
                                            size="small"
                                            options={accountHeadOptions}
                                            value={accountHeadOutput}
                                            isOptionEqualToValue={(option, value) => option?.AccountsId === value?.AccountsId}
                                            getOptionLabel={(option) => (option?.AccountsName) ? option.AccountsName : ""}
                                            renderOption={(props, option) => (
                                                <li {...props} key={option.AccountsId}>{option.AccountsName}</li>
                                            )}
                                            onChange={(e, selectedOption) => {
                                                console.log(selectedOption);
                                                // clearing the field falls back to "All"
                                                const picked = selectedOption || ALL_ACCOUNT;
                                                setAccountHeadOutput(picked);
                                                loadVoucherNos(dateFrom, dateTo, voucherTypeOutput?.Name, picked.AccountsId);
                                            }}
                                            renderInput={(params) => (
                                                <TextField
                                                    sx={{ width: '100%', marginTop: 1 }}
                                                    {...params}
                                                    {...register("accountsHead")}

                                                    InputProps={{ ...params.InputProps, style: { fontSize: 13 } }}
                                                    InputLabelProps={{
                                                        ...params.InputLabelProps, style: { fontSize: 14 },

                                                    }}
                                                    label="Accounts Head" variant="standard" />
                                            )}
                                        />

                                        <Autocomplete
                                            id="Voucher No."
                                            clearOnEscape
                                            size="small"
                                            className='col-span-4'
                                            options={voucherNumberOptions}
                                            // defaultValue={(locationOutput) ? locationOutput : { Name: "", LocationId: "" }}
                                            value={voucherNumber}

                                            // defaultValue={locationOutput?.Name ? locationOutput?.Name : ''}
                                            getOptionLabel={(option) => (option.VoucherNo) ? option.VoucherNo : ""}

                                            onChange={(e, selectedOption) => {
                                                console.log(selectedOption);
                                                setVoucherNumber(selectedOption);
                                                // setLocationOutput(selectedOption);
                                            }}
                                            // defaultValue={top100Films[2]}
                                            renderInput={(params) => (
                                                <TextField
                                                    sx={{ width: '100%', marginTop: 1 }}
                                                    {...params}
                                                    {...register("voucherNo")}

                                                    InputProps={{ ...params.InputProps, style: { fontSize: 13 } }}
                                                    InputLabelProps={{
                                                        ...params.InputLabelProps, style: { fontSize: 14 },

                                                    }}
                                                    onChange={(newValue) => {
                                                        console.log("autocomp Changed")
                                                    }}
                                                    label="Voucher No." variant="standard" />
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
                                    onClick={redirectToEditJV}
                                >Edit Journal Voucher</button>
                                <button
                                    type="button"
                                    data-mdb-ripple="true"
                                    data-mdb-ripple-color="light"
                                    className="inline-block px-6 py-2.5 bg-blue-600 text-white font-medium text-xs leading-tight uppercase rounded shadow-md hover:bg-blue-700 hover:shadow-lg hover:scale-110 focus:bg-blue-700 focus:shadow-lg focus:outline-none focus:ring-0 active:bg-blue-900  active:-translate-y-1 active:shadow-lg transform-all duration-150 ease-in-out"
                                    onClick={redirectToDebitVoucher}
                                >Edit Debit Voucher</button>
                                <button
                                    type="button"
                                    data-mdb-ripple="true"
                                    data-mdb-ripple-color="light"
                                    className="inline-block px-6 py-2.5 bg-blue-600 text-white font-medium text-xs leading-tight uppercase rounded shadow-md hover:bg-blue-700 hover:shadow-lg hover:scale-110 focus:bg-blue-700 focus:shadow-lg focus:outline-none focus:ring-0 active:bg-blue-900  active:-translate-y-1 active:shadow-lg transform-all duration-150 ease-in-out"
                                    onClick={redirectToCreditVoucher}
                                >Edit Credit Voucher</button>

                                <button
                                    type="button"
                                    data-mdb-ripple="true"
                                    data-mdb-ripple-color="light"
                                    className="inline-block px-6 py-2.5 bg-blue-600 text-white font-medium text-xs leading-tight uppercase rounded shadow-md hover:bg-blue-700 hover:shadow-lg hover:scale-110 focus:bg-blue-700 focus:shadow-lg focus:outline-none focus:ring-0 active:bg-blue-900  active:-translate-y-1 active:shadow-lg transform-all duration-150 ease-in-out"
                                    onClick={redirectToContraVoucher}
                                >Edit Contra Voucher</button>

                                <button
                                    type="button"
                                    data-mdb-ripple="true"
                                    data-mdb-ripple-color="light"
                                    className="inline-block px-6 py-2.5 bg-blue-600 text-white font-medium text-xs leading-tight uppercase rounded shadow-md hover:bg-blue-700 hover:shadow-lg hover:scale-110 focus:bg-blue-700 focus:shadow-lg focus:outline-none focus:ring-0 active:bg-blue-900  active:-translate-y-1 active:shadow-lg transform-all duration-150 ease-in-out"
                                    onClick={redirectToVouchAgtVouch}
                                >Edit Voucher Against Vocher</button>

                                {brFeatures?.AllowVoucherDeletion && (
                                <button
                                    type="button"
                                    data-mdb-ripple="true"
                                    data-mdb-ripple-color="light"
                                    className="inline-block px-6 py-2.5 bg-red-600 text-white font-medium text-xs leading-tight uppercase rounded shadow-md hover:bg-red-700 hover:shadow-lg hover:scale-110 focus:bg-red-700 focus:shadow-lg focus:outline-none focus:ring-0 active:bg-red-900  active:-translate-y-1 active:shadow-lg transform-all duration-150 ease-in-out"
                                    onClick={deleteVoucher}
                                >Delete</button>
                                )}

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
            </div>

                <PageModal
                open={modalOpen}
                onClose={closeModal}
                title={modalTitle}
                actions={
                    <Button variant="contained" onClick={closeModal}>
                    Close
                    </Button>
                }
                >
                {modalContent}
                </PageModal>

        </div >
        // return wrapper div--/--
    )
}

export default VoucherEdit