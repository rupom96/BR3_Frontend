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
    Typography,
    Button,
    Checkbox,
    Input,
    InputLabel,
    InputAdornment,
    FormControl,
    Modal,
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

import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs from 'dayjs';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';


import { useForm, Controller } from "react-hook-form";
import './MultiVouchAgtVouch.css';

// material table
import MaterialReactTable, { MRT_ColumnDef } from 'material-react-table';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';

import Popper from "@material-ui/core/Popper";


import { useStateContext } from '../../contexts/ContextProvider';
// import muiStyleCustom from '../muiStyleCustom';
import { redirect, useNavigate } from 'react-router-dom';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import BorderColorIcon from '@mui/icons-material/BorderColor';
import ModeEditOutlineIcon from '@mui/icons-material/ModeEditOutline';

import Paper from '@mui/material/Paper';
import { styled } from '@mui/material/styles';

import Card from '@mui/material/Card';
import CardActions from '@mui/material/CardActions';
import CardContent from '@mui/material/CardContent';
import VoucherPreview from '../../components/VoucherPreview/VoucherPreview';
import { ExportToCsv } from 'export-to-csv';
import SpinnerLoader from '../../components/SpinnerLoader';

// ponytail: users type thousand separators; strip them so the numeric compare/parse below works
const stripCommas = (v) => String(v ?? '').replace(/,/g, '');

const MultiVouchAgtVouch = (props) => {

    const [loaderSpinnerForThisPage, setLoaderSpinnerForThisPage] =
        useState(false);

    const { voucherToEdit, setVoucherToEdit, jvToEdit, setJvToEdit, contraVouchToEdit, setContraVouchToEdit, debitVouchToEdit, setDebitVouchToEdit, creditVouchToEdit, setCreditVouchToEdit, vouchAgtVouchToEdit, setVouchAgtVouchToEdit } = useStateContext();


    //CHECK if userInfo is availaible, if not, redirect to login
    const navigate = useNavigate();
    if (!(localStorage.getItem("userInfo"))) {
        navigate('/');
    }

    // ---[show/hide panel,navbar]---
    const { setShowPanel, setShowNavbar } = useStateContext();
    useEffect(() => {
        setShowPanel(props.panelShow);
        setShowNavbar(props.navbarShow);
    }, [])

    console.log(vouchAgtVouchToEdit);

    //---------------------------------[session/local storage er kaaj kormo]-----------------------------------

    var userInfo = { Name: '', LocationId: '' };
    if (localStorage.getItem("userInfo")) {
        userInfo = JSON.parse(localStorage.getItem("userInfo"));
        console.log("Session User");
        console.log(userInfo);
    }

    var sessionColumnVisibility = JSON.parse(sessionStorage.getItem(
        'multiVouchAgtVouch_ColumnVisibility_table_1',
    ));
    if (localStorage.getItem("multiVouchAgtVouch_ColumnVisibility_table_1")) {
        sessionColumnVisibility = JSON.parse(localStorage.getItem("multiVouchAgtVouch_ColumnVisibility_table_1"));
        console.log("Session MultiVouchPage table1 colVisibility");
        console.log(sessionColumnVisibility);
    }
    else {
        sessionColumnVisibility = {};
    }


    var sessionColumnPinning = JSON.parse(sessionStorage.getItem(
        'multiVouchAgtVouch_ColumnPinning_table_1',
    ));
    if (localStorage.getItem("multiVouchAgtVouch_ColumnPinning_table_1")) {
        sessionColumnPinning = JSON.parse(localStorage.getItem("multiVouchAgtVouch_ColumnPinning_table_1"));
        console.log("Session MultiVouchPage table1 colPinning");
        console.log(sessionColumnPinning);
    }
    else {
        sessionColumnPinning = {};
    }
    //---------------------------------[session/local storage er kaaj kormo, end]-----------------------------------

    const { register, getValues, reset, control, setValue } = useForm();

    const [locationOpts, setLocationOpts] = useState([]);
    const [locationOutput, setLocationOutput] = useState({ Name: userInfo.LocationName, LocationId: userInfo.LocationId });

    const [paymentModeOpts, setPaymentModeOpts] = useState([]);
    const [paymentModeOutput, setPaymentModeOutput] = useState({ Name: 'All Payment Mode' });

    const [subPaymentModeOpts, setSubPaymentModeOpts] = useState([]);
    const [subPaymentModeOutput, setSubPaymentModeOutput] = useState({ Name: 'All Sub Payment Mode' });

    const [authorizationNoOpts, setAuthorizationNoOpts] = useState([]);
    const [authorizationNoOutput, setAuthorizationNoOutput] = useState({ AuthorizationNo: 'All' });

    const [gridVoucherData, setGridVoucherData] = useState([]);


    const [dateFrom, setDateFrom] = useState(dayjs());
    const [dateTo, setDateTo] = useState(dayjs());
    const [dateForNewVouchers, setDateForNewVouchers] = useState(dayjs());

    const [accountsHeadOpts, setAccountsHeadOpts] = useState([]);

    const [selectedTotalAmount, setSelectedTotalAmount] = useState(0.00);
    const [voucherToPreview, setVoucherToPreview] = useState({ VoucherNo: '', VoucherId: '' });

    //selection state for material-react-table
    const [rowSelection, setRowSelection] = useState({});

    const [reCalculateAmount, setReCalculateAmount] = useState(false);

    //columnVisibility state, ei state er moto kon kon column er hid/show true/false kina record thake and record change kore code theke hide/unhide kora jay
    const tempColumnVisibility = localStorage.getItem(
        'multiVouchAgtVouch_ColumnVisibility_table_1',
    );
    // console.log('Page load hoise and multiVouchAgtVouch_ColumnVisibility_table_1: ' + tempColumnVisibility);
    // const [columnVisibility, setColumnVisibility] = useState(tempColumnVisibility ? JSON.parse(tempColumnVisibility) : {});
    const [columnVisibility, setColumnVisibility] = useState(sessionColumnVisibility);


    //columnPinning state, ei state er moto kon kon column er pinned taar record thake and record change kore code thekeo pin/unpin kora jay
    // const tempColumnPinning = localStorage.getItem(
    //     'multiVouchAgtVouch_ColumnPinning_table_1',
    // );
    // const [columnPinning, setColumnPinning] = useState(JSON.parse(tempColumnPinning));
    const [columnPinning, setColumnPinning] = useState(sessionColumnPinning);


    //render 1st bar chole naki cholena taar var
    // var isFirstRender = true;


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

    const voucherTableColumns = [

        {
            accessorKey: 'VoucherNo',
            header: 'Voucher No.',
            // enableSorting: false,
            // enableColumnActions: false,
            enableGlobalFilter: columnVisibility?.VoucherNo, //maane, jodi column ta keo hide kore dey, oita diye global search hobena
            // Cell: ({ cell, column, table }) => {
            //     let cellStyle;
            //     if (gridVoucherData[cell.row.index]?.CounterHeadId) {
            //         cellStyle = { fontSize: 13 };
            //     }
            //     else {
            //         cellStyle = { fontSize: 13, color: 'red' };
            //     }
            //     return (
            //         <TextField
            //             sx={{ width: '100%' }}
            //             value={(cell.getValue()) ? cell.getValue() : ""}
            //             tabIndex="-1"
            //             InputProps={{ style: { fontSize: 13 }, disableUnderline: true, readOnly: true }}
            //             variant="standard" size="small" />)

            // }
            Cell: ({ cell, column, table }) => {
                let cellStyle;
                if (gridVoucherData[cell.row.index]?.CounterHeadId) {
                    cellStyle = { fontSize: 13 };
                }
                else {
                    cellStyle = { fontSize: 13, color: 'red' };
                }
                return (
                    <button
                        type="button"
                        data-mdb-ripple="true"
                        data-mdb-ripple-color="light"
                        className={cellStyle}
                        onClick={() => handlePreviewModalOpen(gridVoucherData[cell.row.index]?.VoucherId, gridVoucherData[cell.row.index]?.VoucherNo)}
                    >{(cell.getValue()) ? cell.getValue() : ""}</button>)

            }
        },
        {
            accessorKey: 'Description', //access nested data with dot notation
            header: 'Voucher Description',
            enableGlobalFilter: columnVisibility?.Description, //maane, jodi column ta keo hide kore dey, oita diye global search hobena
            // enableSorting: false,
            // enableColumnActions: false,
            Cell: ({ cell, column, table }) => {

                let cellStyle;
                if (gridVoucherData[cell.row.index]?.CounterHeadId) {
                    cellStyle = { fontSize: 13 };
                }
                else {
                    cellStyle = { fontSize: 13, color: 'red' };
                }

                return (
                    <TextField
                        sx={{ width: '100%' }}
                        value={(cell.getValue()) ? cell.getValue() : ""}
                        tabIndex="-1"
                        InputProps={{ style: { fontSize: 13 }, disableUnderline: true, readOnly: true }}
                        variant="standard" size="small" />
                )
            }
        },
        {
            accessorKey: 'ExistingHeadName', //access nested data with dot notation
            header: 'Exisiting Head',
            enableGlobalFilter: columnVisibility?.ExistingHeadName, //maane, jodi column ta keo hide kore dey, oita diye global search hobena
            // enableSorting: false,
            // enableColumnActions: false,
            Cell: ({ cell, column, table }) => {

                let cellStyle;
                if (gridVoucherData[cell.row.index]?.CounterHeadId) {
                    cellStyle = { fontSize: 13 };
                }
                else {
                    cellStyle = { fontSize: 13, color: 'red' };
                }

                return (
                    <TextField
                        sx={{ width: '100%' }}
                        value={(cell.getValue()) ? cell.getValue() : ""}
                        tabIndex="-1"
                        InputProps={{ style: { fontSize: 13 }, disableUnderline: true, readOnly: true }}
                        variant="standard" size="small" />
                )
            }
        },
        {
            accessorKey: 'CounterHeadName', //access nested data with dot notation
            header: 'Transfer To',
            enableGlobalFilter: columnVisibility?.CounterHeadName, //maane, jodi column ta keo hide kore dey, oita diye global search hobena
            // enableSorting: false,
            // enableColumnActions: false,
            Cell: ({ cell }) => {

                let cellStyle;
                if (gridVoucherData[cell.row.index]?.CounterHeadId) {
                    cellStyle = { fontSize: 13 };
                }
                else {
                    cellStyle = { fontSize: 13, color: 'red' };
                }

                return (
                    <Autocomplete
                        id=""
                        PopperComponent={PopperMy}
                        clearOnEscape
                        disableClearable
                        freeSolo
                        size="small"
                        options={accountsHeadOpts}
                        value={(gridVoucherData[cell.row.index]?.CounterHeadId) ? { Name: gridVoucherData[cell.row.index].CounterHeadName, AccountsId: gridVoucherData[cell.row.index].CounterHeadId } : { Name: "", AccountsId: "" }}
                        onChange={(e, selectedOption) => {
                            handleAccountHeadSelect(cell.row.index, selectedOption);
                        }}
                        sx={{ width: '100%' }}
                        getOptionLabel={(option) => ((option.Name) ? option.Name : "")}
                        renderOption={(props, option) => (
                            <List {...props} key={option.AccountsId}>
                                <ListItem>
                                    <ListItemText primary={option.Name}
                                    />
                                </ListItem>
                            </List>
                        )}
                        renderInput={(params) =>
                            <TextField
                                sx={{ width: "100%" }}
                                {...params}
                                inputRef={(node) => {
                                    if (node) {
                                        node.value = cell.getValue();
                                    }
                                }}

                                InputProps={{ ...params.InputProps, style: { ...cellStyle }, disableUnderline: true }}
                                //InputProps={{ ...params.InputProps, disableUnderline: true }}

                                variant="standard"
                                size="small"
                            />}
                    />)
            },
        },

        {
            accessorKey: 'ExistingParticulars', //access nested data with dot notation
            header: 'Existing Particulars',
            enableGlobalFilter: columnVisibility?.ExistingParticulars, //maane, jodi column ta keo hide kore dey, oita diye global search hobena
            // enableSorting: false,
            // enableColumnActions: false,
            Cell: ({ cell, column, table }) => {
                let cellStyle;
                if (gridVoucherData[cell.row.index]?.CounterHeadId) {
                    cellStyle = { fontSize: 13 };
                }
                else {
                    cellStyle = { fontSize: 13, color: 'red' };
                }

                return (
                    <TextField sx={{ width: '100%' }}
                        variant="standard" size="small"
                        inputRef={node => {
                            if (node) {
                                node.value = cell.getValue()
                            }
                        }}
                        onBlur={(e) => {

                            gridVoucherData[cell.row.index].ExistingParticulars = e.target.value;
                            setGridVoucherData([...gridVoucherData]);
                            // setReCalculateAmount((prev) => !prev);


                        }}
                        InputProps={{ style: { fontSize: 13 }, disableUnderline: true, readOnly: false }}
                    />

                )
            },


        },
        {
            accessorKey: 'CounterParticulars', //access nested data with dot notation
            header: 'Transfer Particulars',
            enableGlobalFilter: columnVisibility?.CounterParticulars, //maane, jodi column ta keo hide kore dey, oita diye global search hobena
            // enableSorting: false,
            // enableColumnActions: false,
            Cell: ({ cell, column, table }) => {
                let cellStyle;
                if (gridVoucherData[cell.row.index]?.CounterHeadId) {
                    cellStyle = { fontSize: 13 };
                }
                else {
                    cellStyle = { fontSize: 13, color: 'red' };
                }

                return (
                    <TextField sx={{ width: '100%' }}
                        variant="standard" size="small"
                        inputRef={node => {
                            if (node) {
                                node.value = cell.getValue()
                            }
                        }}
                        onBlur={(e) => {
                            gridVoucherData[cell.row.index].CounterParticulars = e.target.value;
                            setGridVoucherData([...gridVoucherData]);
                        }}
                        InputProps={{ style: { fontSize: 13 }, disableUnderline: true, readOnly: false }}
                    />

                )
            },


        },

        {
            accessorKey: 'Amount', //access nested data with dot notation
            header: 'Amount(BDT)',
            enableGlobalFilter: columnVisibility?.Amount, //maane, jodi column ta keo hide kore dey, oita diye global search hobena
            // enableSorting: false,
            // enableColumnActions: false,
            Cell: ({ cell, column, table }) => {
                let cellStyle;
                if (gridVoucherData[cell.row.index]?.CounterHeadId) {
                    cellStyle = { fontSize: 13 };
                }
                else {
                    cellStyle = { fontSize: 13, color: 'red' };
                }

                return (
                    <TextField sx={{ width: '100%' }}
                        variant="standard" size="small"
                        inputRef={node => {
                            if (node) {
                                node.value = cell.getValue()
                            }
                        }}
                        onBlur={(e) => {
                            e.target.value = stripCommas(e.target.value); // drop the commas the user typed
                            // if (e.target.value > 0) {
                            let tempValue = e.target.value ? e.target.value : 0;
                            gridVoucherData[cell.row.index].Amount = parseFloat((tempValue)).toFixed(2);
                            setGridVoucherData([...gridVoucherData]);
                            setReCalculateAmount((prev) => !prev);

                            // setdebitCreditWatch((prev) => !prev);
                            // }

                        }}
                        InputProps={{ style: { fontSize: 13 }, disableUnderline: true, readOnly: false }}
                    />

                )
            },


        },
        {
            accessorKey: 'CollectionMode', //access nested data with dot notation
            header: 'Payment Mode',
            enableGlobalFilter: columnVisibility?.CollectionMode, //maane, jodi column ta keo hide kore dey, oita diye global search hobena
            // enableSorting: false,
            // enableColumnActions: false,
            Cell: ({ cell, column, table }) => {
                let cellStyle;
                if (gridVoucherData[cell.row.index]?.CounterHeadId) {
                    cellStyle = { fontSize: 13 };
                }
                else {
                    cellStyle = { fontSize: 13, color: 'red' };
                }

                return (
                    <TextField
                        sx={{ width: '100%' }}
                        value={(cell.getValue()) ? cell.getValue() : ""}
                        tabIndex="-1"
                        InputProps={{ style: { fontSize: 13 }, disableUnderline: true, readOnly: true }}
                        variant="standard" size="small" />)
            }
        },
        {
            accessorKey: 'SubCollectionMode', //access nested data with dot notation
            header: 'Sub Payment Mode',
            enableGlobalFilter: columnVisibility?.SubCollectionMode, //maane, jodi column ta keo hide kore dey, oita diye global search hobena
            // enableSorting: false,
            // enableColumnActions: false,
            Cell: ({ cell, column, table }) => {
                let cellStyle;
                if (gridVoucherData[cell.row.index]?.CounterHeadId) {
                    cellStyle = { fontSize: 13 };
                }
                else {
                    cellStyle = { fontSize: 13, color: 'red' };
                }

                return (
                    <TextField
                        sx={{ width: '100%' }}
                        value={(cell.getValue()) ? cell.getValue() : ""}
                        tabIndex="-1"
                        InputProps={{ style: { fontSize: 13 }, disableUnderline: true, readOnly: true }}
                        variant="standard" size="small" />)
            }
        },
        {
            accessorKey: 'LocationName', //access nested data with dot notation
            header: 'Location',
            enableGlobalFilter: columnVisibility?.LocationName, //maane, jodi column ta keo hide kore dey, oita diye global search hobena
            // enableSorting: false,
            // enableColumnActions: false,
            Cell: ({ cell, column, table }) => {
                let cellStyle;
                if (gridVoucherData[cell.row.index]?.CounterHeadId) {
                    cellStyle = { fontSize: 13 };
                }
                else {
                    cellStyle = { fontSize: 13, color: 'red' };
                }

                return (
                    <TextField
                        sx={{ width: '100%' }}
                        value={(cell.getValue()) ? cell.getValue() : ""}
                        tabIndex="-1"
                        InputProps={{ style: { fontSize: 13 }, disableUnderline: true, readOnly: true }}
                        variant="standard" size="small" />)
            }
        },
        {
            accessorKey: 'AuthorizationNo', //access nested data with dot notation
            header: 'Authorization No.',
            enableGlobalFilter: columnVisibility?.AuthorizationNo, //maane, jodi column ta keo hide kore dey, oita diye global search hobena
            // enableSorting: false,
            // enableColumnActions: false,
            Cell: ({ cell, column, table }) => {
                let cellStyle;
                if (gridVoucherData[cell.row.index]?.CounterHeadId) {
                    cellStyle = { fontSize: 13 };
                }
                else {
                    cellStyle = { fontSize: 13, color: 'red' };
                }

                return (
                    <TextField
                        sx={{ width: '100%' }}
                        value={(cell.getValue()) ? cell.getValue() : ""}
                        tabIndex="-1"
                        InputProps={{ style: { fontSize: 13 }, disableUnderline: true, readOnly: true }}
                        variant="standard" size="small" />)
            }
        },
        {
            accessorKey: 'BuyerName', //access nested data with dot notation
            header: 'Buyer Name',
            enableGlobalFilter: columnVisibility?.BuyerName, //maane, jodi column ta keo hide kore dey, oita diye global search hobena
            // enableSorting: false,
            // enableColumnActions: false,
            Cell: ({ cell, column, table }) => {
                let cellStyle;
                if (gridVoucherData[cell.row.index]?.CounterHeadId) {
                    cellStyle = { fontSize: 13 };
                }
                else {
                    cellStyle = { fontSize: 13, color: 'red' };
                }

                return (
                    <TextField
                        sx={{ width: '100%' }}
                        value={(cell.getValue()) ? cell.getValue() : ""}
                        tabIndex="-1"
                        InputProps={{ style: { fontSize: 13 }, disableUnderline: true, readOnly: true }}
                        variant="standard" size="small" />)
            }
        },
        {
            accessorKey: 'BuyerPhone', //access nested data with dot notation
            header: 'Buyer Phone',
            enableGlobalFilter: columnVisibility?.BuyerPhone, //maane, jodi column ta keo hide kore dey, oita diye global search hobena
            // getSortingFn
            // enableSorting: false,
            // enableColumnActions: false,
            Cell: ({ cell, column, table }) => {
                let cellStyle;
                if (gridVoucherData[cell.row.index]?.CounterHeadId) {
                    cellStyle = { fontSize: 13 };
                }
                else {
                    cellStyle = { fontSize: 13, color: 'red' };
                }

                return (
                    <TextField
                        sx={{ width: '100%' }}
                        value={(cell.getValue()) ? cell.getValue() : ""}
                        tabIndex="-1"
                        InputProps={{ style: { fontSize: 13 }, disableUnderline: true, readOnly: true }}
                        variant="standard" size="small" />)
            }

        },
        {
            accessorKey: 'Remarks', //access nested data with dot notation
            header: 'Collection Remarks',
            enableGlobalFilter: columnVisibility?.Remarks, //maane, jodi column ta keo hide kore dey, oita diye global search hobena
            // enableSorting: true,
            // enableColumnActions: true,
            Cell: ({ cell, column, table }) => {
                let cellStyle;
                if (gridVoucherData[cell.row.index]?.CounterHeadId) {
                    cellStyle = { fontSize: 13 };
                }
                else {
                    cellStyle = { fontSize: 13, color: 'red' };
                }

                return (
                    <TextField
                        sx={{ width: '100%' }}
                        value={(cell.getValue()) ? cell.getValue() : ""}
                        tabIndex="-1"
                        InputProps={{ style: { fontSize: 13 }, disableUnderline: true, readOnly: true }}
                        variant="standard" size="small" />)
            }
        },

        {
            accessorKey: 'CollectedAmount', //access nested data with dot notation
            header: 'Collected Amount',
            enableGlobalFilter: columnVisibility?.CollectedAmount, //maane, jodi column ta keo hide kore dey, oita diye global search hobena
            // enableSorting: false,
            // enableColumnActions: false,
            Cell: ({ cell, column, table }) => {
                let cellStyle;
                if (gridVoucherData[cell.row.index]?.CounterHeadId) {
                    cellStyle = { fontSize: 13 };
                }
                else {
                    cellStyle = { fontSize: 13, color: 'red' };
                }

                return (
                    <TextField
                        sx={{ width: '100%' }}
                        value={(cell.getValue()) ? cell.getValue() : ""}
                        tabIndex="-1"
                        InputProps={{ style: { fontSize: 13 }, disableUnderline: true, readOnly: true }}
                        variant="standard" size="small" />)
            }
        }
    ]

    useEffect(() => {

        //----------------[Loading Location]-------------------------//
        fetch(`${window.API_BASE_URL}/API/MultiVouchAgtVouch/Get_Location?companyId=${userInfo.CompanyId}`,{
            headers: {
                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
            }
        })
            .then(res =>
                res.json()
            )
            .then((data) => {
                console.log(data);
                setLocationOpts([{ LocationId: 0, Name: 'All Location' }, ...data]);
            })

        //----------------[Loading Account Heads(Cash and bank, esara kisu load kothao hobeona ei page e)]-------------------------//
        fetch(`${window.API_BASE_URL}/API/MultiVouchAgtVouch/Get_AccHeadByCashBank?companyId=${userInfo.CompanyId}`,{
            headers: {
                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
            }
        })
            .then(res =>
                res.json()
            )
            .then((data) => {
                console.log('ALL acounts head(all na actually, all cash bank ei page e)');

                console.log(data);
                let accHead = [];
                for (let i = 0; i < data.length; i++) {
                    let temp = { Name: data[i].Name, AccountsId: data[i].AccountsId };
                    accHead.push(temp);
                }
                setAccountsHeadOpts(accHead);
            })


        //----------------[Loading Payment Modes]---------------------//
        fetch(`${window.API_BASE_URL}/API/MultiVouchAgtVouch/Get_PaymentModeOpts?companyId=${userInfo.CompanyId}&locationId=${locationOutput.LocationId}`,{
            headers: {
                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
            }
        })
            .then(res =>
                res.json()
                // console.log(res);
            )
            .then((data) => {
                console.log('Payment Mode Options');
                console.log([{ Name: 'All Payment Mode' }, ...data]);
                setPaymentModeOpts([{ Name: 'All Payment Mode' }, ...data]);
            })

        //----------------[Loading Sub Payment Modes]---------------------//
        fetch(`${window.API_BASE_URL}/API/MultiVouchAgtVouch/Get_SubPaymentModeOpts?companyId=${userInfo.CompanyId}&locationId=${locationOutput.LocationId}&parentPaymentModeName=${paymentModeOutput.Name}`,{
            headers: {
                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
            }
        })
            .then(res =>
                res.json()
                // console.log(res);
            )
            .then((data) => {
                console.log('Payment Mode Options');
                console.log([{ Name: 'All Payment Mode' }, ...data]);
                setSubPaymentModeOpts([{ Name: 'All Payment Mode' }, ...data]);
            })

        //----------------[Loading Authorization Numbers]---------------------//
        fetch(`${window.API_BASE_URL}/API/MultiVouchAgtVouch/Get_AuthorizationNoOpts`,{
            headers: {
                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
            }
        })
            .then(res =>
                res.json()
                // console.log(res);
            )
            .then((data) => {
                console.log('Authorization No Options');
                console.log([{ AuthorizationNo: 'All' }, ...data]);
                setAuthorizationNoOpts([{ AuthorizationNo: 'All' }, ...data]);
            })

        //----------------[Loading grid data on filter values]---------------------//
        getDataForVoucherGrid();

    }, [])

    //eita location dropdown select korle call hobe, jodi oitar value change kora hoy
    useEffect(() => {

        let locationTemp = locationOutput?.LocationId ? locationOutput.LocationId : 0;

        fetch(`${window.API_BASE_URL}/API/MultiVouchAgtVouch/Get_PaymentModeOpts?companyId=${userInfo.CompanyId}&locationId=${locationTemp}`,{
            headers: {
                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
            }
        })
            .then(res =>
                res.json()
                // console.log(res);
            )
            .then((data) => {
                console.log('Payment Mode Options');
                console.log([{ PaymentModeId: 0, Name: 'All Payment Mode' }, ...data]);
                setPaymentModeOutput({ PaymentModeId: 0, Name: 'All Payment Mode' });
                setPaymentModeOpts([{ PaymentModeId: 0, Name: 'All Payment Mode' }, ...data]);
            })
        setRowSelection({});

    }, [locationOutput?.LocationId])

    useEffect(() => {

        let locationTemp = locationOutput?.LocationId ? locationOutput.LocationId : 0;
        let paymentModeTemp = paymentModeOutput?.Name ? paymentModeOutput?.Name : null;


        fetch(`${window.API_BASE_URL}/API/MultiVouchAgtVouch/Get_SubPaymentModeOpts?companyId=${userInfo.CompanyId}&locationId=${locationTemp}&parentPaymentModeName=${paymentModeTemp}`,{
            headers: {
                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
            }
        })
            .then(res =>
                res.json()
                // console.log(res);
            )
            .then((data) => {
                console.log('Sub Payment Mode Options');
                console.log([{ PaymentModeId: 0, Name: 'All Sub Payment Mode' }, ...data]);
                setSubPaymentModeOutput({ subPaymentModeId: 0, Name: 'All Sub Payment Mode' });
                setSubPaymentModeOpts([{ PaymentModeId: 0, Name: 'All Sub Payment Mode' }, ...data]);
            })
        setRowSelection({});

    }, [locationOutput?.LocationId, paymentModeOutput?.Name])

    //eita je kono ekta filter field change korle call hobe

    useEffect(() => {
        getDataForVoucherGrid();
        setRowSelection({});
    }, [locationOutput?.LocationId, dateTo, dateFrom, paymentModeOutput?.Name, subPaymentModeOutput?.Name, authorizationNoOutput?.AuthorizationNo])

    //je kono row select korle calculation hobe
    useEffect(() => {
        let indexArray = Object.keys(rowSelection).map(Number);
        console.log("selected indexes");
        console.log(indexArray);

        let totalAmount = 0;
        if (indexArray.length > 0) {
            for (let i = 0; i < indexArray.length; i++) {
                totalAmount = parseFloat(totalAmount + parseFloat(gridVoucherData[indexArray[i]].Amount));
            }
        }
        else if (indexArray.length == 0) {
            totalAmount = 0.00;
        }
        totalAmount = parseFloat(totalAmount).toFixed(2);
        setSelectedTotalAmount(totalAmount);
    }, [rowSelection, reCalculateAmount])



    //load table states from local storage
    // useEffect(() => {

    //     if (!isFirstRender) return;

    //     console.log("page load e call hoitese, state e dhukanor khela from session")
    //     console.log("isFirstRender");
    //     console.log(isFirstRender);

    //     const tempColumnVisibility = JSON.parse(sessionStorage.getItem(
    //         'multiVouchAgtVouch_ColumnVisibility_table_1',
    //     ));
    //     console.log("page on load e session useEffect e call kore session pachsi of VISISBILITY");
    //     console.log(tempColumnVisibility);

    //     const tempColumnPinning = JSON.parse(sessionStorage.getItem(
    //         'multiVouchAgtVouch_ColumnPinning_table_1',
    //     ));

    //     console.log("page on load e session useEffect e call kore session pachsi of PINNING");
    //     console.log(tempColumnPinning);

    //     if (tempColumnVisibility) {
    //         setColumnVisibility({ ...tempColumnVisibility });
    //     }
    //     else {
    //         setColumnVisibility({});

    //     }
    //     if (tempColumnPinning) {
    //         setColumnPinning({ ...tempColumnPinning });
    //     }
    //     else {
    //         setColumnPinning({});

    //     }

    //     isFirstRender = false;
    // }, []);

    //column pinning change korle eida trigger hoy
    useEffect(() => {
        console.log('columnPinning state');
        console.log(columnPinning);
        localStorage.setItem('multiVouchAgtVouch_ColumnPinning_table_1', JSON.stringify(columnPinning));
    }, [columnPinning]);

    //column visibility change korle eida trigger hoy
    useEffect(() => {
        console.log('columnVisibility state');
        console.log(columnVisibility);
        localStorage.setItem('multiVouchAgtVouch_ColumnVisibility_table_1', JSON.stringify(columnVisibility));
    }, [columnVisibility]);


    //page on unmount state

    useEffect(() => {
        // This code will run when the component is mounted

        // Specify a cleanup function to be executed when the component is unmounted
        return () => {
            // This code will run when the component is unmounted or when the page is closed
            console.log('Component unmounted or page closed');
            // saveUserPreferenceToBackend();
            // You can put your cleanup logic here
        };
    }, []);



    /////////////////////////---Browser on close triggers below functions----//////////////////////////////

    useEffect(() => {
        // Register a beforeunload event listener
        window.addEventListener('beforeunload', handleBeforeUnload);

        return () => {
            // Unregister the event listener when the component is unmounted
            // window.removeEventListener('beforeunload', handleBeforeUnload);
        };
    }, []);

    const handleBeforeUnload = (event) => {
        // Prevent the default browser confirmation message
        event.preventDefault();
        // You can save your data to the backend here using a fetch or AJAX request
        // saveUserPreferenceToBackend();

        let userPreference = localStorage.getItem("multiVouchAgtVouch_ColumnVisibility_table_1");
        console.log('multiVouchAgtVouch_ColumnVisibility_table_1: ' + userPreference);

        let sendingObj = { UserPreferenceString: userPreference };
        let userInfo = JSON.parse(localStorage.getItem("userInfo"));
        axios.post(`${window.API_BASE_URL}/API/MultiVouchAgtVouch/Send_UserPreference`, sendingObj,{
            headers: {
                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
            }
        })
            .then(res => {
                if (res) {
                    console.log("done user preference axios")
                }
            })

        // Optionally, provide a message to the user
        event.returnValue = 'Are you sure you want to leave this page? Your data may not be saved.';
    };


    ///////////////////////---||----Browser on close triggers below functions------//////////////////////////////



    ////////////////--------------[functions]-------------------///////////////

    const getDataForVoucherGrid = () => {
        let dfrom = dayjs(dateFrom).format('YYYY/MM/DD') + " 00:00";
        let dto = dayjs(dateTo).format('YYYY/MM/DD') + " 23:59";

        let locationTemp = locationOutput?.LocationId ? locationOutput.LocationId : 0;
        let paymentTemp = paymentModeOutput?.Name ? paymentModeOutput.Name : '';
        let subPaymentTemp = subPaymentModeOutput?.Name ? subPaymentModeOutput.Name : '';
        let authorizationNoTemp = authorizationNoOutput?.AuthorizationNo ? authorizationNoOutput.AuthorizationNo : '';

        setLoaderSpinnerForThisPage(true);
        fetch(`${window.API_BASE_URL}/API/MultiVouchAgtVouch/Get_PostedVouchersNoInterim?dateTo=${dto}&dateFrom=${dfrom}&locationId=${locationTemp}&paymentMode=${paymentTemp}&subPaymentMode=${subPaymentTemp}&authorizationNo=${authorizationNoTemp}&companyId=${userInfo?.CompanyId}`,{
            headers: {
                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
            }
        })
            .then(res =>
                res.json()
                // console.log(res);
            )
            .then((data) => {
                console.log('Main Table all data');
                console.log(data);
                setGridVoucherData(data);
                setLoaderSpinnerForThisPage(false);
            })
    }

    const handleAccountHeadSelect = (index, selectedOption) => {

        if (selectedOption) {
            let prevTableDataOld = _.cloneDeep(gridVoucherData);

            prevTableDataOld[index].CounterHeadId = selectedOption.AccountsId;
            prevTableDataOld[index].CounterHeadName = selectedOption.Name;

            setGridVoucherData([...prevTableDataOld]);
            // setdebitCreditWatch((prev) => !prev);
            console.log(gridVoucherData);
        }
    };

    //check how many times a value occured in an array
    const countOccurrences = (array, targetValue) =>
        array.reduce((count, currentItem) =>
            currentItem.VoucherNo === targetValue ? count + 1 : count, 0);

    const saveSelectedRows = () => {

        let axiosFlag = true;

        let selectedIndexes = Object.keys(rowSelection).map(Number);
        const selectedRows = selectedIndexes.map(index => {
            gridVoucherData[index].RowNo = index + 1; //row number boshano silona boshay nitesi
            return gridVoucherData[index]
        });


        let voucherFullData = {
            MultiVouchAgtVouchers: selectedRows,
            AllVoucherDate: dayjs(dateForNewVouchers).format('YYYY/MM/DD hh:mm A'),
            UserInfos: userInfo
        };


        //kono accountHead or Amount nei emon ase kina shegula ekshathe pai-->

        const indices = selectedRows.reduce(
            (result, currentObject, currentIndex) => {
                if (!currentObject.CounterHeadId) {
                    result.noHeadIndices.push(currentObject.RowNo);
                }
                if ((parseFloat(currentObject.Amount).toFixed(2) == 0.00)) {
                    result.noAmountIndices.push(currentObject.RowNo);
                }
                return result;
            },
            { noHeadIndices: [], noAmountIndices: [] }
        );

        //kono accountHead nei emon thakle
        if (indices?.noHeadIndices.length > 0) {
            let concatedNoheadIndices = indices?.noHeadIndices.join(',');
            toast.error(`"Transfer To" field is empty for row no: ${concatedNoheadIndices}`);
            axiosFlag = false;
        }

        //kono amount nei emon thakle
        if (indices?.noAmountIndices.length > 0) {
            let concatedNoAmountIndices = indices?.noAmountIndices.join(',');
            toast.error(`"Amount" field is empty for row no: ${concatedNoAmountIndices}`);
            axiosFlag = false;
        }

        //kono multiple appeared voucher er shob gula selected ase kina
        const uniqueSelectedArrayOfVouchNo = Array.from(new Set(selectedRows.map(item => item.VoucherNo)))
            .map(VoucherNo => selectedRows.find(item => item.VoucherNo == VoucherNo));

        let voucherNosNotAllSelected = [];
        for (let i = 0; i < uniqueSelectedArrayOfVouchNo.length; i++) {

            let selectedArrayOccurance = countOccurrences(selectedRows, uniqueSelectedArrayOfVouchNo[i].VoucherNo);
            let voucherDataTbOccurance = countOccurrences(gridVoucherData, uniqueSelectedArrayOfVouchNo[i].VoucherNo);

            if (selectedArrayOccurance != voucherDataTbOccurance) {
                voucherNosNotAllSelected.push(uniqueSelectedArrayOfVouchNo[i].VoucherNo);
            }
        }

        console.log(uniqueSelectedArrayOfVouchNo);

        console.log("selected Rows");
        console.log(selectedRows);

        if (voucherNosNotAllSelected.length > 0 && axiosFlag) {
            let vouchersConcated = voucherNosNotAllSelected.join(',');

            Swal.fire({
                title: `Are you sure to generate vouchers without selecting all?`,
                text: `You haven't selected all rows of voucherNo: ${vouchersConcated}. Those remaining rows of those vouchers will not be shown again for another "Voucher Against Voucher" process! Proceed?`,
                showDenyButton: true,
                icon: 'question',
                showCancelButton: false,
                confirmButtonText: 'Yes, I am!',
                denyButtonText: `No, I'm Not!`,
            }).then((result) => {
                /* Read more about isConfirmed, isDenied below */
                if (result.isConfirmed) {

                    axiosSaveSelectedVouchers(voucherFullData);

                }
                else {
                    axiosFlag = false;
                    //kisui hobena
                }
            })
        }
        //maane same voucher er shob gula selected emon
        else if (voucherNosNotAllSelected.length == 0 && axiosFlag) {
            axiosSaveSelectedVouchers(voucherFullData);
        }

    };


    const axiosSaveSelectedVouchers = (voucherFullData) => {
        setLoaderSpinnerForThisPage(true);
        axios.post(`${window.API_BASE_URL}/API/MultiVouchAgtVouch/CreateMultiVav`, voucherFullData,{
            headers: {
                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
            }
        })
            .then(res => {
                console.log("insert er axios!!")
                if (res?.data == 'Success') {
                    console.log("DONE er axios!!");
                    console.log(res);
                    setLoaderSpinnerForThisPage(false);
                    Swal.fire({
                        title: `Vouchers have been generated against your selected vouchers successfully!`,
                        showDenyButton: false,
                        icon: 'success',
                        showCancelButton: false,
                        confirmButtonText: 'OK',
                        denyButtonText: ``,
                    }).then((result) => {
                        /* Read more about isConfirmed, isDenied below */
                        if (result.isConfirmed) {

                        }
                    })
                    getDataForVoucherGrid();
                    setRowSelection({});
                }
                else {
                    setLoaderSpinnerForThisPage(false);
                    toast.error('Error!!');
                    toast.error(`Something Wrong while saving in backend!! Error: ${res?.data}, StatusCode: ${res?.statusText}`);

                }
            })
    }


    //voucher preview codes
    const [vouchPreviewModalOpen, setVouchPreviewModalOpen] = useState(false);
    const handlePreviewModalOpen = (VoucherId, VoucherNo) => {
        setVoucherToPreview({ VoucherNo: VoucherNo, VoucherId: VoucherId });

        setVouchPreviewModalOpen(true);
    };
    const handlePreviewModalClose = () => {
        setShowPanel(true);
        setShowNavbar(true);
        setVouchPreviewModalOpen(false);
    }

    const prevVouchSelectionModalstyle = {
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: '98%',
        overflow: 'scroll',
        maxHeight: '98%',
        bgcolor: 'background.paper',
        border: '2px solid #000',
        boxShadow: 24,
        p: 4,
    };


    //optionally access the underlying virtualizer instance
    const rowVirtualizerInstanceRef = useRef(null);

    const [isLoading, setIsLoading] = useState(true);
    const [sorting, setSorting] = useState([]);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            // getDataForVoucherGrid();
            setGridVoucherData(gridVoucherData);
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        //scroll to the top of the table when the sorting changes
        try {
            rowVirtualizerInstanceRef.current?.scrollToIndex?.(0);
        } catch (error) {
            console.log(error);
        }
    }, [sorting]);

    /////////////////EXCEL CSV/////////////////////////////


    const handleExportData = () => {

        console.log('handleExportData');

        console.log('gridVoucherData');
        console.log(gridVoucherData);

        console.log('columnVisibility');
        console.log(columnVisibility);

        //--------[Getting the hidden columns as property names in an array]----------
        const falsePropertiesArr = Object.keys(columnVisibility).filter(property => columnVisibility[property] === false);
        console.log('falsePropertiesArr');
        console.log(falsePropertiesArr);

        console.log('voucherTableColumns');
        console.log(voucherTableColumns);

        //--------[Getting the arrayOFColumn(headers of excel) for xcel like: [{accessorKey: 'VoucherNo',header: 'Voucher No',},{accessorKey: 'VoucherDescription', header: 'Voucher Description',}, where the columns aren't hidden]----------
        let visibleMultiVouchAgtVouchTbColXcel = voucherTableColumns
            .filter(column => !falsePropertiesArr.includes(column.accessorKey))
            .map(({ accessorKey, header }) => ({ accessorKey, header }));

        console.log('visibleMultiVouchAgtVouchTbColXcel');
        console.log(visibleMultiVouchAgtVouchTbColXcel);

        //--------[Getting the data of excel without those columns which are hidden ]----------
        let multiVouchAgtVouchTbXCEL = gridVoucherData.map(item => {
            return Object.keys(item).reduce((acc, key) => {
                if (visibleMultiVouchAgtVouchTbColXcel.some(column => column.accessorKey === key)) {
                    acc[key] = item[key];
                }
                return acc;
            }, {});
        });

        console.log("multiVouchAgtVouchTbXCEL");
        console.log(multiVouchAgtVouchTbXCEL);

        //--------[ekhon, ei exportToCsv library te shalar header (visibleMultiVouchAgtVouchTbColXcel array r ki) e jevabe property j sequence e declared thake, exactly oi sequence e per obj er property o thatkte hobe. Mane column declared for xcel ase mone kor [{header: 'Voucher No', accessorKey: 'VoucherNo'}, {header: 'Buyer Number', accessorKey: 'BuyerNumber'}] ei sequence e. excel er data o shea khetre hobe exactly same sequence e. like [{VoucherNo: 123, BuyerNumber: 49 },{VoucherNo: 456, BuyerNumber: 60 }]. Unfortunately jodi [{BuyerNumber: 49, VoucherNo: 123,  },{BuyerNumber: 60, VoucherNo: 456}] dei tahole  VoucherNo header name er niche value boshbe '49', '60'..... tai sort out kore nitesi jaate exactly property gula same sequence e boshe ]---------

        let multiVouchAgtVouchTbXCELSorted = multiVouchAgtVouchTbXCEL.map(item => {
            const sortedItem = {};
            visibleMultiVouchAgtVouchTbColXcel.forEach(column => {
                sortedItem[column.accessorKey] = item[column.accessorKey];
            });
            return sortedItem;
        });

        console.log("multiVouchAgtVouchTbXCELSorted");
        console.log(multiVouchAgtVouchTbXCELSorted);

        //---[csv er settings]---
        const csvOptions = {
            fieldSeparator: ',',
            quoteStrings: '"',
            decimalSeparator: '.',
            showLabels: true,
            useBom: true,
            useKeysAsHeaders: false,
            headers: visibleMultiVouchAgtVouchTbColXcel.map((c) => c.header),
        };
        const csvExporter = new ExportToCsv(csvOptions);
        csvExporter.generateCsv(multiVouchAgtVouchTbXCELSorted);
    };

    /////////////////EXCEL CSV--------END-----------/////////////////////////////

    ////////////////--------------[HTML/XML]-------------------///////////////
    return (
        // return wrapper div
        <div className='mt-16 md:mt-2'>

            <div className="m-2 flex justify-center">
                <div className="block w-11/12 ">

                    {/* Main Card */}
                    <div className="block rounded-lg shadow-lg bg-white dark:bg-secondary-dark-bg  text-center">
                        {/* Main Card header */}
                        <div className="py-3 bg-white text-xl dark:text-gray-200 text-start px-6 border-b border-gray-300">
                            Multi Voucher Against Voucher
                        </div>
                        {/* Main Card header--/-- */}

                        {/* Main Card body */}
                        <div className=" px-6 pb-4 text-start md:min-h-[60vh] grid grid-cols-4 gap-4 mt-2">

                            <fieldset className="md:col-span-4 col-span-4 border border-solid border-gray-300 px-3 pt-1 pb-3 dark:text-slate-50">
                                <legend className="text-sm">Filter Criteria</legend>

                                <form className='' >
                                    <div className='w-full grid-cols-3 grid gap-x-4 gap-y-1'>
                                        <LocalizationProvider dateAdapter={AdapterDayjs}>
                                            <DatePicker
                                                label="Date From"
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
                                                    setDateFrom(newValue);
                                                }}
                                            />
                                        </LocalizationProvider>

                                        <LocalizationProvider dateAdapter={AdapterDayjs}>
                                            <DatePicker
                                                label="Date To"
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
                                                    setDateTo(newValue);
                                                }}
                                            />
                                        </LocalizationProvider>

                                        <Autocomplete
                                            id="location"
                                            clearOnEscape
                                            size="small"

                                            options={locationOpts}
                                            // defaultValue={(locationOutput) ? locationOutput : { Name: "", LocationId: "" }}
                                            value={locationOutput}
                                            // readOnly={true}
                                            // defaultValue={locationOutput?.Name ? locationOutput?.Name : ''}
                                            getOptionLabel={(option) => (option.Name) ? option.Name : ""}

                                            onChange={(e, selectedOption) => {
                                                console.log("LOCATION SELECTED OPTION---->RUPOM");

                                                console.log(selectedOption);
                                                setLocationOutput(selectedOption);
                                            }}
                                            renderInput={(params) => (
                                                <TextField
                                                    sx={{ width: '100%', marginTop: 1 }}
                                                    {...params}
                                                    {...register("location")}

                                                    InputProps={{ ...params.InputProps, style: { fontSize: 13 } }}
                                                    InputLabelProps={{
                                                        ...params.InputLabelProps, style: { fontSize: 14 },

                                                    }}
                                                    // onChange={(newValue) => {
                                                    //     setLocationOutput(newValue);
                                                    // }}
                                                    label="Location" variant="standard" />
                                            )}
                                        />

                                        <Autocomplete
                                            id="paymentMode"
                                            clearOnEscape
                                            size="small"

                                            options={paymentModeOpts}
                                            // defaultValue={(locationOutput) ? locationOutput : { Name: "", LocationId: "" }}
                                            value={paymentModeOutput}
                                            // readOnly={true}
                                            // defaultValue={locationOutput?.Name ? locationOutput?.Name : ''}
                                            getOptionLabel={(option) => (option.Name) ? option.Name : ""}

                                            onChange={(e, selectedOption) => {
                                                setPaymentModeOutput(selectedOption);
                                            }}
                                            renderInput={(params) => (
                                                <TextField
                                                    sx={{ width: '100%', marginTop: 1 }}
                                                    {...params}
                                                    {...register("paymentMode")}

                                                    InputProps={{ ...params.InputProps, style: { fontSize: 13 } }}
                                                    InputLabelProps={{
                                                        ...params.InputLabelProps, style: { fontSize: 14 },

                                                    }}
                                                    // onChange={(newValue) => {
                                                    //     setPaymentModeOutput(newValue);
                                                    // }}
                                                    label="Payment Mode" variant="standard" />
                                            )}
                                        />

                                        <Autocomplete
                                            id="paymentMode"
                                            clearOnEscape
                                            size="small"

                                            options={subPaymentModeOpts}
                                            // defaultValue={(locationOutput) ? locationOutput : { Name: "", LocationId: "" }}
                                            value={subPaymentModeOutput}
                                            // readOnly={true}
                                            // defaultValue={locationOutput?.Name ? locationOutput?.Name : ''}
                                            getOptionLabel={(option) => (option.Name) ? option.Name : ""}

                                            onChange={(e, selectedOption) => {
                                                setSubPaymentModeOutput(selectedOption);
                                            }}
                                            renderInput={(params) => (
                                                <TextField
                                                    sx={{ width: '100%', marginTop: 1 }}
                                                    {...params}
                                                    {...register("subPaymentMode")}

                                                    InputProps={{ ...params.InputProps, style: { fontSize: 13 } }}
                                                    InputLabelProps={{
                                                        ...params.InputLabelProps, style: { fontSize: 14 },

                                                    }}
                                                    // onChange={(newValue) => {
                                                    //     setPaymentModeOutput(newValue);
                                                    // }}
                                                    label="Sub Payment Mode" variant="standard" />
                                            )}
                                        />

                                        <Autocomplete
                                            id="authorizationNo"
                                            clearOnEscape
                                            size="small"

                                            options={authorizationNoOpts}
                                            // defaultValue={(locationOutput) ? locationOutput : { Name: "", LocationId: "" }}
                                            value={authorizationNoOutput}
                                            // readOnly={true}
                                            // defaultValue={locationOutput?.Name ? locationOutput?.Name : ''}
                                            getOptionLabel={(option) => (option.AuthorizationNo) ? option.AuthorizationNo : ""}

                                            onChange={(e, selectedOption) => {
                                                setAuthorizationNoOutput(selectedOption);
                                            }}
                                            renderInput={(params) => (
                                                <TextField
                                                    sx={{ width: '100%', marginTop: 1 }}
                                                    {...params}
                                                    {...register("authorizationNo")}

                                                    InputProps={{ ...params.InputProps, style: { fontSize: 13 } }}
                                                    InputLabelProps={{
                                                        ...params.InputLabelProps, style: { fontSize: 14 },

                                                    }}
                                                    // onChange={(newValue) => {
                                                    //     console.log("autocomp Changed")
                                                    // }}
                                                    label="Authorization No." variant="standard" />
                                            )}
                                        />

                                    </div>
                                </form>

                            </fieldset>



                            {/* <fieldset className="border border-solid border-gray-300 col-span-4 px-3 pt-1 pb-3 dark:text-slate-50"> */}
                            {/* <legend className="text-sm">Voucher Table</legend> */}

                            <div className=" grid md:grid-cols-3 grid-cols-1 gap-x-4 gap-y-1 col-span-4">

                                {/* material-table */}

                                <div className='col-span-3 max-w-full'>
                                    {/* {renderVar ? */}
                                    <div className='modifiedEditTable'>
                                        <MaterialReactTable
                                            columns={voucherTableColumns}
                                            data={gridVoucherData}
                                            onColumnVisibilityChange={setColumnVisibility}
                                            onColumnPinningChange={setColumnPinning}
                                            // editingMode="table"
                                            // enableEditing
                                            enablePagination={false}
                                            enableColumnOrdering
                                            // enableGlobalFilter={false}
                                            // enableColumnFilters={false}
                                            enableDensityToggle={false}
                                            initialState={{ density: 'compact' }}
                                            enableStickyHeader
                                            enableStickyFooter
                                            enableColumnResizing
                                            enableRowSelection
                                            onRowSelectionChange={setRowSelection}

                                            enableRowNumbers
                                            enablePinning //columnPinning

                                            rowNumberMode="original" //default

                                            muiTableContainerProps={{ sx: { maxHeight: '380px' } }} //ekhane table er data height
                                            muiTableHeadCellProps={{
                                                //simple styling with the `sx` prop, works just like a style prop in this example
                                                sx: {
                                                    fontWeight: 'Bold',
                                                    fontSize: '13px',
                                                },
                                                // align: 'left',
                                            }}
                                            enableRowVirtualization
                                            onSortingChange={setSorting}
                                            state={{ rowSelection, isLoading, sorting, columnVisibility, columnPinning }}
                                            rowVirtualizerInstanceRef={rowVirtualizerInstanceRef} //optional
                                            rowVirtualizerProps={{
                                                overscan: 5, //adjust the number or rows that are rendered above and below the visible area of the table
                                                // estimateSize: () => 100, //if your rows are taller than normal, try tweaking this value to make scrollbar size more accurate
                                            }}//optionally customize the virtualizer

                                            renderTopToolbarCustomActions={({ table }) => (
                                                <div className='flex justify-end gap-1'>
                                                    <Tooltip title='Download CSV' arrow>
                                                        <button
                                                            type="button"
                                                            data-mdb-ripple="true"
                                                            data-mdb-ripple-color="light"
                                                            className="inline-block px-[6px] py-1 bg-[#757575] text-white font-medium text-xs leading-tight rounded-full cursor-pointer hover:bg-blue-700 hover:shadow-lg hover:scale-110 focus:bg-blue-700 focus:shadow-lg focus:outline-none focus:ring-0 active:bg-blue-900  active:-translate-y-1 active:shadow-lg transform-all duration-150 ease-in-out"
                                                            onClick={handleExportData}
                                                        ><i className="fas fa-file-excel"></i></button>
                                                    </Tooltip>

                                                </div>

                                            )
                                            }

                                        />
                                    </div>

                                </div>

                            </div>
                            <div className=" col-span-2 ">
                                <LocalizationProvider dateAdapter={AdapterDayjs}>
                                    <DateTimePicker
                                        label="Date of Vouchers*"
                                        // inputFormat="DD/MM/YYYY HH:MM" blockletter HH means hours in 24h format, small letter hh means 12h format. dd/mm/yyyy value varies if DD/MM/YYY check urself. for am/pm= a, AM/PM= A
                                        //visit https://day.js.org/docs/en/parse/string-format for datetime formats
                                        inputFormat="DD/MM/YYYY hh:mm A"
                                        renderInput={(params) =>
                                            <TextField
                                                sx={{ width: '100%', marginTop: 1 }}
                                                {...params}
                                                {...register("dateOfVouchers")}
                                                // defaultValue={voucherDateState}
                                                InputProps={{ ...params.InputProps, style: { fontSize: 13 } }}
                                                InputLabelProps={{
                                                    ...params.InputLabelProps, style: { fontSize: 14 },

                                                }}
                                                variant="standard"
                                                size="small"
                                            />}
                                        value={dateForNewVouchers}
                                        onChange={(newValue) => {
                                            setDateForNewVouchers(newValue);

                                        }}
                                    />
                                </LocalizationProvider>
                            </div>

                            <div className="col-start-4 col-span-1">
                                <Card >
                                    <Typography sx={{ fontSize: 14, textAlign: 'center', fontWeight: 'bold', paddingTop: '7px', paddingBottom: '7px' }} color="text.secondary">
                                        Total Amount: <span className=' text-blue-700' >{selectedTotalAmount}</span>
                                    </Typography>
                                </Card>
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
                                    onClick={() => { saveSelectedRows() }}
                                >Save & Continue</button>
                            </div>

                            {/* <div className="flex gap-x-3">
                                <button
                                    type="button"
                                    data-mdb-ripple="true"
                                    data-mdb-ripple-color="light"
                                    className="inline-block px-6 py-2.5 bg-blue-600 text-white font-medium text-xs leading-tight uppercase rounded shadow-md hover:bg-blue-700 hover:shadow-lg hover:scale-110 focus:bg-blue-700 focus:shadow-lg focus:outline-none focus:ring-0 active:bg-blue-900  active:-translate-y-1 active:shadow-lg transform-all duration-150 ease-in-out"
                                    onClick={() => { saveUserPreferenceToBackend() }}
                                >Test</button>
                            </div> */}

                        </div>
                        {/* Main Card footer--/-- */}
                    </div>
                    {/* Main Card--/-- */}

                </div>
            </div>
            {/* // modals --- out of html normal body/position */}
            <Modal
                open={vouchPreviewModalOpen}
                onClose={handlePreviewModalClose}
                aria-labelledby="modal-modal-title"
                aria-describedby="modal-modal-description"
            >
                <Box sx={prevVouchSelectionModalstyle}>
                    <VoucherPreview panelShow={false} navbarShow={false} voucherToPreview={voucherToPreview} />
                    <button
                        type="button"
                        data-mdb-ripple="true"
                        data-mdb-ripple-color="light"
                        className=" w-[5%] mt-5 ml-20 block py-1.5 bg-blue-600 text-white font-medium text-xs leading-tight rounded shadow-md hover:bg-blue-700 hover:shadow-lg hover:scale-110 focus:bg-blue-700 focus:shadow-lg focus:outline-none focus:ring-0 active:bg-blue-900  active:-translate-y-1 active:shadow-lg transform-all duration-150 ease-in-out"
                        onClick={() => {
                            handlePreviewModalClose();
                        }}
                    >Close
                    </button>
                </Box>
            </Modal>

            <SpinnerLoader loaderSpinnerForThisPage={loaderSpinnerForThisPage}></SpinnerLoader>
        </div >
        // return wrapper div--/--
    )
}

export default MultiVouchAgtVouch