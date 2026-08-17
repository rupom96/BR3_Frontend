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
import { Delete, Edit } from '@mui/icons-material';

import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs from 'dayjs';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';


import { useForm, Controller } from "react-hook-form";
import './PaymentSetup.css';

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
import SwitchCustom from '../../components/SwitchCustom';

const PaymentSetup = (props) => {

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
        'paymentSetup_ColumnVisibility_table_1',
    ));
    if (localStorage.getItem("paymentSetup_ColumnVisibility_table_1")) {
        sessionColumnVisibility = JSON.parse(localStorage.getItem("paymentSetup_ColumnVisibility_table_1"));
        console.log("Session MultiVouchPage table1 colVisibility");
        console.log(sessionColumnVisibility);
    }
    else {
        sessionColumnVisibility = {};
    }


    var sessionColumnPinning = JSON.parse(sessionStorage.getItem(
        'paymentSetup_ColumnPinning_table_1',
    ));
    if (localStorage.getItem("paymentSetup_ColumnPinning_table_1")) {
        sessionColumnPinning = JSON.parse(localStorage.getItem("paymentSetup_ColumnPinning_table_1"));
        console.log("Session MultiVouchPage table1 colPinning");
        console.log(sessionColumnPinning);
    }
    else {
        sessionColumnPinning = {};
    }
    //---------------------------------[session/local storage er kaaj kormo, end]-----------------------------------

    const { register, getValues, reset, control, setValue } = useForm();

    const [gridPaymentData, setGridPaymentData] = useState([]);
    const [gridEmiData, setGridEmiData] = useState([]);
    const [bankOpts, setBankOpts] = useState([]);

    const [paymentModeTbDb, setPaymentModeTbDb] = useState([]);
    const [bankExpenseTbDb, setBankExpenseTbDb] = useState([]);

    const [deletedEmiRows, setDeletedEmiRows] = useState([]);
    const [currentIndexPaymentBankRowOfEmi, setCurrentIndexPaymentBankRowOfEmi] = useState(null);

    const [switchCustomEditMode, setSwitchCustomEditMode] = useState(false);


    //columnVisibility state, ei state er moto kon kon column er hid/show true/false kina record thake and record change kore code theke hide/unhide kora jay

    const [columnVisibility, setColumnVisibility] = useState(sessionColumnVisibility);

    const [columnPinning, setColumnPinning] = useState(sessionColumnPinning);

    const [emiModalOpen, setEmiModalOpen] = useState(false);
    const [addPaymentModalOpen, setAddPaymentModalOpen] = useState(false);
    const [addSubPaymentModalOpen, setAddSubPaymentModalOpen] = useState(false);

    const [paymentModeOpts, setPaymentModeOpts] = useState([]);
    const [selPaymentModeOpt, setSelPaymentModeOpt] = useState({ Name: "" });

    const [subPaymentModeOpts, setSubPaymentModeOpts] = useState([]);
    const [selSubPaymentModeOpt, setSelSubPaymentModeOpt] = useState({ PaymentModeName: '', SubPaymentModeName: '' });


    const emiModalStyle = {
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        // width: 700,
        bgcolor: 'background.paper',
        border: '2px solid #000',
        boxShadow: 24,
        pt: 1,
        px: 1,
        pb: 1,
    };
    const addPaymentModalStyle = {
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: 300,
        bgcolor: 'background.paper',
        border: '2px solid #000',
        boxShadow: 24,
        pt: 1,
        px: 1,
        pb: 1,
    };
    const addSubPaymentModalStyle = {
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: 300,
        bgcolor: 'background.paper',
        border: '2px solid #000',
        boxShadow: 24,
        pt: 1,
        px: 1,
        pb: 1,
    };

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

    const paymentTableColumns = [
        {
            accessorKey: 'delete', //access nested data with dot notation
            header: '',
            size: 60, //small column
            enableSorting: false,
            enableColumnActions: false,
            enableResizing: false,
            enableColumnFilter: false,
            muiTableHeadCellProps: ({ column }) => ({
                align: 'left',
            }),
            Cell: ({ cell }) =>
            (<Tooltip arrow placement="right" title="Delete">
                <IconButton color="error" onClick={() => handleDeleteRow(cell.row.index)}>
                    <Delete />
                </IconButton>
            </Tooltip>)
        },

        {
            accessorKey: 'RowNo',
            header: '#',
            // enableSorting: false,
            // enableColumnActions: false,
            size: 30, //small column
            enableSorting: false,
            enableColumnActions: false,
            enableResizing: false,
            enableColumnFilter: false,
            enableColumnOrdering: false,
            enableGlobalFilter: false,
            enableColumnFilter: false,
            Cell: ({ cell, column, table }) => {
                //write js here if needed

                return (
                    <TextField
                        sx={{ width: '100%' }}
                        value={cell.row.index + 1}
                        // tabIndex="-1"
                        InputProps={{ style: { fontSize: 13, paddingTop: '5px', paddingBottom: '5px' }, disableUnderline: true, readOnly: true }}
                        variant="standard" size="small" />)

            }
        },

        {
            accessorFn: (row) => row.PaymentModeName ?? '',
            header: 'Payment Mode',
            // enableSorting: false,
            // enableColumnActions: false,
            Cell: ({ cell, column, table }) => {
                //write js here if needed

                return (
                    <TextField
                        sx={{ width: '100%' }}
                        value={(cell.getValue()) ? cell.getValue() : ""}
                        // tabIndex="-1"
                        InputProps={{ style: { fontSize: 13, paddingTop: '5px', paddingBottom: '5px' }, disableUnderline: true, readOnly: true }}
                        variant="standard" size="small" />)

            }
        },
        {
            accessorFn: (row) => row.SubPaymentModeName ?? '',
            header: 'Sub Payment Mode',
            // enableSorting: false,
            // enableColumnActions: false,
            Cell: ({ cell, column, table }) => {

                //write js here if needed


                return (
                    <TextField
                        sx={{ width: '100%' }}
                        value={(cell.getValue()) ? cell.getValue() : ""}
                        // tabIndex="-1"
                        InputProps={{ style: { fontSize: 13, paddingTop: '5px', paddingBottom: '5px' }, disableUnderline: true, readOnly: true }}
                        variant="standard" size="small" />
                )
            }
        },
        {
            // accessorKey: 'BankName', //access nested data with dot notation
            accessorFn: (row) => row.BankName ?? '',
            header: 'Bank',
            // enableSorting: false,
            // enableColumnActions: false,
            Cell: ({ cell, column, table }) => {

                let bankAutoCompVal = gridPaymentData[cell.row.index]?.BankId ? { BankName: gridPaymentData[cell.row.index]?.BankName, BankId: gridPaymentData[cell.row.index]?.BankId } : { BankName: '', BankId: null }

                return (
                    <Autocomplete
                        id=""
                        PopperComponent={PopperMy}
                        clearOnEscape
                        disableClearable
                        freeSolo
                        size="small"
                        options={bankOpts}
                        value={bankAutoCompVal}
                        onChange={(e, selectedOption) => {
                            handleSelectBank(selectedOption, cell.row.index);
                        }}
                        sx={{ width: '100%' }}
                        getOptionLabel={(option) => ((option.BankName) ? option.BankName : "")}
                        renderOption={(props, option) => (
                            <List {...props} key={option.BankId}>
                                <ListItem>
                                    <ListItemText primary={option.BankName}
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

                                InputProps={{ ...params.InputProps, style: { fontSize: 13, paddingTop: '5px', paddingBottom: '5px' }, disableUnderline: true }}
                                //InputProps={{ ...params.InputProps, disableUnderline: true }}

                                variant="standard"
                                size="small"
                            />}
                    />
                )
            }
        },
        {
            // accessorKey: 'CreditCardChargeP', //access nested data with dot notation
            accessorFn: (row) => row.CreditCardChargeP ?? '',
            header: 'Bank Charge(%)',
            // enableSorting: false,
            // enableColumnActions: false,
            Cell: ({ cell }) => {
                let readOnly = gridPaymentData[cell.row.index]?.BankId ? false : true;
                return (
                    <TextField sx={{ width: '100%' }}
                        variant="standard" size="small"
                        inputRef={node => {
                            if (node) {
                                node.value = cell.getValue()
                            }
                        }}
                        onBlur={(e) => {
                            if (parseFloat(e.target.value)) {
                                gridPaymentData[cell.row.index].CreditCardChargeP = e.target.value;
                                setGridPaymentData([...gridPaymentData]);
                            }
                            else {
                                gridPaymentData[cell.row.index].CreditCardChargeP = 0;
                                setGridPaymentData([...gridPaymentData]);
                            }
                        }}
                        InputProps={{ style: { fontSize: 13, paddingTop: '5px', paddingBottom: '5px' }, disableUnderline: true, readOnly: readOnly }}
                    />)
            },
        },

        {
            // accessorKey: 'POSMachineChargeP', //access nested data with dot notation
            accessorFn: (row) => row.POSMachineChargeP ?? '',
            header: 'POS Machine Charge(%)',
            // enableSorting: false,
            // enableColumnActions: false,
            Cell: ({ cell, column, table }) => {
                let readOnly = gridPaymentData[cell.row.index]?.BankId ? false : true;
                return (
                    <TextField sx={{ width: '100%' }}
                        variant="standard" size="small"
                        inputRef={node => {
                            if (node) {
                                node.value = cell.getValue()
                            }
                        }}
                        onBlur={(e) => {
                            if (parseFloat(e.target.value)) {
                                changeBankAttribute(parseFloat(e.target.value), cell.row.index, 'POSMachineChargeP');
                            }

                        }}
                        InputProps={{ style: { fontSize: 13, paddingTop: '5px', paddingBottom: '5px' }, disableUnderline: true, readOnly: readOnly }}
                    />

                )
            },

        },
        {
            // accessorKey: 'CashBackAmount', //access nested data with dot notation
            accessorFn: (row) => row.CashBackAmount ?? '',
            header: 'Cash Back Amount',
            // enableSorting: false,
            // enableColumnActions: false,
            Cell: ({ cell, column, table }) => {

                let readOnly = gridPaymentData[cell.row.index]?.BankId ? false : true;

                return (
                    <TextField sx={{ width: '100%' }}
                        variant="standard" size="small"
                        inputRef={node => {
                            if (node) {
                                node.value = cell.getValue();
                            }
                        }}
                        onBlur={(e) => {
                            if (parseFloat(e.target.value)) {
                                changeBankAttribute(parseFloat(e.target.value), cell.row.index, 'CashBackAmount');
                            }
                        }}
                        InputProps={{ style: { fontSize: 13, paddingTop: '5px', paddingBottom: '5px' }, disableUnderline: true, readOnly: readOnly }}
                    />)
            },
        },
        {
            accessorKey: 'BankEMIDetails', //access nested data with dot notation
            header: 'EMI Details',
            // enableSorting: false,
            // enableColumnActions: false,
            enableGlobalFilter: false,
            enableSorting: false,
            // enableColumnActions: false,
            // enableResizing: false,
            enableColumnFilter: false,
            size: 110, //small column

            muiTableBodyCellProps: ({ column }) => ({
                align: 'justify',
            }),
            Cell: ({ cell, column, table }) => {
                let cellStyle = "inline-block px-4 py-1.5 bg-slate-500 text-white font-medium text-xs leading-tight rounded-2xl shadow-md hover:bg-blue-700 hover:shadow-lg hover:scale-110  focus:shadow-lg focus:outline-none focus:ring-0 active:bg-blue-900  active:-translate-y-1 active:shadow-lg transform-all duration-150 ease-in-out";

                return (
                    <div className={'visible flex justify-center'}>
                        <button
                            type="button"
                            data-mdb-ripple="true"
                            data-mdb-ripple-color="light"
                            className={cellStyle}
                            onClick={() => { clickingClickHereBtn(cell.row.index) }}
                        >Click Here</button>
                    </div>
                )
            },
        }
    ]


    const emiTableColumns = [

        {
            accessorKey: 'NoOfInstallment', //access nested data with dot notation
            header: 'EMI Duration(in months)',
            // enableSorting: false,
            // enableColumnActions: false,
            Cell: ({ cell, column, table }) => {
                return (
                    <TextField sx={{ width: '100%' }}
                        variant="standard" size="small"
                        inputRef={node => {
                            if (node) {
                                node.value = cell.getValue();
                            }
                        }}
                        onBlur={(e) => {
                            handleChangeEMIDuration(parseInt(e.target.value), cell.row.index);
                        }}
                        InputProps={{ style: { fontSize: 13 }, disableUnderline: true, readOnly: false }}
                    />)
            },
        },
        {
            accessorKey: 'DeductionRate', //access nested data with dot notation
            header: 'EMI Charge(%)',
            // enableSorting: false,
            // enableColumnActions: false,
            Cell: ({ cell, column, table }) => {
                return (
                    <TextField sx={{ width: '100%' }}
                        variant="standard" size="small"
                        inputRef={node => {
                            if (node) {
                                node.value = cell.getValue();
                            }
                        }}
                        onBlur={(e) => {
                            handleChangeEMICharge(parseFloat(e.target.value), cell.row.index);
                        }}
                        InputProps={{ style: { fontSize: 13 }, disableUnderline: true, readOnly: false }}
                    />)
            },
        },
        {
            accessorKey: 'Name',
            header: 'EMI Name',
            // enableSorting: false,
            // enableColumnActions: false,

            Cell: ({ cell, column, table }) => {
                //write js here if needed

                return (
                    <TextField sx={{ width: '100%' }}
                        variant="standard" size="small"
                        inputRef={node => {
                            if (node) {
                                node.value = cell.getValue();
                            }
                        }}
                        onBlur={(e) => {
                            handleChangeEMIName(e.target.value, cell.row.index);
                        }}
                        InputProps={{ style: { fontSize: 13 }, disableUnderline: true, readOnly: false }}
                    />
                )

            }
        },
        {
            accessorKey: 'delete', //access nested data with dot notation
            header: '',
            size: 50, //small column
            enableSorting: false,
            enableColumnActions: false,
            enableResizing: false,
            enableColumnFilter: false,
            muiTableHeadCellProps: ({ column }) => ({
                align: 'left',
            }),
            Cell: ({ cell }) => {
                return (
                    <Tooltip className={(gridEmiData[cell.row.index]?.NoOfInstallment) ? 'visible' : 'invisible'} arrow placement="right" title="Delete">
                        <IconButton color="error" onClick={() => handleDeleteEmiRow(cell.row.index)}>
                            <Delete />
                        </IconButton>
                    </Tooltip>
                )
            },
        }

    ]

    const emptyRowsEmiTable = [
        { Name: null, NoOfInstallment: null, DeductionRate: null },
        { Name: null, NoOfInstallment: null, DeductionRate: null },
        { Name: null, NoOfInstallment: null, DeductionRate: null },
        { Name: null, NoOfInstallment: null, DeductionRate: null },
        { Name: null, NoOfInstallment: null, DeductionRate: null }
    ]


    ////////////////--------------[UseEffects]-------------------///////////////

    useEffect(() => {
        getBankOpts();
        getDataForPaymentGrid();
        getPaymentModeOpts();
        getSubPaymentModeOpts();
        setGridEmiData(emptyRowsEmiTable);

        // setGridPaymentData(emptyRowsPaymentTable);
    }, [])


    ////////////////--------------[functions]-------------------///////////////

    const getDataForPaymentGrid = () => {
        fetch(`${window.API_BASE_URL}/API/PaymentSetup/Get_PaymentModeGridData?companyId=${userInfo.CompanyId}`,{
            headers: {
                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
            }
        })
            .then(res =>
                res.json()
            )
            .then((data) => {
                setGridPaymentData([...data]);

                //making unique bank array and saving it in state
                let uniqueBankArray = Array.from(
                    new Set(
                        data
                            .filter(({ BankId }) => BankId)
                            .map(({ BankId, BankName, POSMachineChargeP, CashBackAmount, CompanyId }) => JSON.stringify({ BankId, BankName, POSMachineChargeP, CashBackAmount, CompanyId })), JSON.stringify))
                    .map(entry => JSON.parse(entry));

                //saving the data of paymentMode table before any edit
                let paymentModeTb = data.map(({ PaymentModeName, SubPaymentModeName, BankName, BankId, CreditCardChargeP, CompanyId }) => ({ PaymentModeName, SubPaymentModeName, BankName, BankId, CreditCardChargeP, CompanyId }));
                console.log('record for prev data Payment Mode:');
                console.log(paymentModeTb);

                setBankExpenseTbDb([...uniqueBankArray]);
                setPaymentModeTbDb([...paymentModeTb]);


            })
    }

    const getBankOpts = () => {
        fetch(`${window.API_BASE_URL}/API/PaymentSetup/Get_AllBanksFromBankExpense?companyId=${userInfo.CompanyId}`,{
            headers: {
                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
            }
        })
            .then(res =>
                res.json()
            )
            .then((data) => {
                data.unshift({ BankName: 'None', BankId: null });
                setBankOpts(data);
            })
    }

    const getPaymentModeOpts = () => {
        fetch(`${window.API_BASE_URL}/API/PaymentSetup/Get_PaymentModeOpts?companyId=${userInfo.CompanyId}`,{
            headers: {
                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
            }
        })
            .then(res =>
                res.json()
            )
            .then((data) => {
                setPaymentModeOpts(data);
            })
    }
    const getSubPaymentModeOpts = () => {
        fetch(`${window.API_BASE_URL}/API/PaymentSetup/Get_SubPaymentModeOpts?companyId=${userInfo.CompanyId}`,{
            headers: {
                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
            }
        })
            .then(res =>
                res.json()
            )
            .then((data) => {
                setSubPaymentModeOpts(data);
            })
    }

    const handleSelectBank = (selectedOption, rowIndex) => {


        if (!selectedOption.BankId) {
            gridPaymentData[rowIndex].BankId = null;
            gridPaymentData[rowIndex].BankName = null;
            // gridPaymentData[rowIndex].CreditCardChargeP = null;
            gridPaymentData[rowIndex].POSMachineChargeP = null;
            gridPaymentData[rowIndex].CashBackAmount = null;
            gridPaymentData[rowIndex].BankEMIDetails = [];
            setGridPaymentData([...gridPaymentData]);
        }
        else {
            //ebar getInfo of Bank by Bankid, then oi info unique array te dhukabo jodi na thake, jodi thake then dhukabona
            fetch(`${window.API_BASE_URL}/API/PaymentSetup/Get_BankExpenseInfoByBankId?bankId=${selectedOption.BankId}&companyId=${userInfo.CompanyId}`,{
                headers: {
                    'Authorization': `Bearer ${userInfo?.UserToken || ''}`
                }
            })
                .then(res =>
                    res.json()
                )
                .then((data) => {
                    const { POSMachineChargeP, CashBackAmount, BankEMIDetails, CompanyId } = data;
                    const processedData = { POSMachineChargeP, CashBackAmount, BankEMIDetails, CompanyId };

                    const existsInBankArrayAlready = bankExpenseTbDb.some(obj => obj.BankId == selectedOption.BankId);

                    //niche kisu if else lekha, but oitar upor bankEmiDetails er array(maane modal er table er rows) depend korbena, tai bank change hoilei fresh emiDetails er data aina boshaisi jei jei rows of gridPaymentData te same bank selected ase oi oi row er BankEmiDetails e...
                    gridPaymentData[rowIndex].BankEMIDetails = processedData.BankEMIDetails;
                    for (let i = 0; i < gridPaymentData.length; i++) {
                        if (gridPaymentData[i].BankId == selectedOption.BankId) {
                            gridPaymentData[i].BankEMIDetails = processedData.BankEMIDetails;
                        }
                    }

                    if (existsInBankArrayAlready) {


                        const existsInPaymentGridAlreadyIndex = gridPaymentData.findIndex(obj => obj.BankId == selectedOption.BankId);

                        if (existsInPaymentGridAlreadyIndex > -1) {
                            console.log("dhuksi");
                            console.log(existsInPaymentGridAlreadyIndex);
                            // console.log(gridPaymentData[existsInPaymentGridAlreadyIndex].CreditCardChargeP);

                            // gridPaymentData[rowIndex].CreditCardChargeP = gridPaymentData[existsInPaymentGridAlreadyIndex].CreditCardChargeP;
                            gridPaymentData[rowIndex].POSMachineChargeP = gridPaymentData[existsInPaymentGridAlreadyIndex].POSMachineChargeP;
                            gridPaymentData[rowIndex].CashBackAmount = gridPaymentData[existsInPaymentGridAlreadyIndex].CashBackAmount;
                        }
                        else { //taar mane unique array te ase, kintu grid e nei,,, emon hole uniqueArray er info new info diye update o kore dei, aar frontend grid eo db theke ana fresh data boshai
                            const indexOfUniqueBankArray = bankExpenseTbDb.findIndex(obj => obj.BankId == selectedOption.BankId);
                            bankExpenseTbDb.splice(indexOfUniqueBankArray, 1);

                            bankExpenseTbDb.push({ BankId: selectedOption.BankId, BankName: selectedOption.BankName, POSMachineChargeP: processedData.POSMachineChargeP, CashBackAmount: processedData.CashBackAmount, CompanyId: processedData.CompanyId })

                            setBankExpenseTbDb([...bankExpenseTbDb]);

                            // gridPaymentData[rowIndex].CreditCardChargeP = processedData.CreditCardChargeP;
                            gridPaymentData[rowIndex].POSMachineChargeP = processedData.POSMachineChargeP;
                            gridPaymentData[rowIndex].CashBackAmount = processedData.CashBackAmount;
                        }


                    }
                    else { //maane uniqueBankArray tei nei.. tar maane ofcourse main paymentGrid eo nei... tai uniqueBank array teo ana data boshabo and paymentGrid eo boshabo
                        bankExpenseTbDb.push({ BankId: selectedOption.BankId, BankName: selectedOption.BankName, POSMachineChargeP: processedData.POSMachineChargeP, CashBackAmount: processedData.CashBackAmount, CompanyId: processedData.CompanyId })

                        setBankExpenseTbDb([...bankExpenseTbDb]);

                        // gridPaymentData[rowIndex].CreditCardChargeP = processedData.CreditCardChargeP;
                        gridPaymentData[rowIndex].POSMachineChargeP = processedData.POSMachineChargeP;
                        gridPaymentData[rowIndex].CashBackAmount = processedData.CashBackAmount;
                    }

                    gridPaymentData[rowIndex].BankId = selectedOption.BankId;
                    gridPaymentData[rowIndex].BankName = selectedOption.BankName;
                    setGridPaymentData([...gridPaymentData]);

                })


            //then bankid er against e baki info gula ene ei row er field gulay boshaite hobe, and emi details o boshaite hobe
            // setGridPaymentData([...gridPaymentData]);
        }

    }


    const changeBankAttribute = (value, rowIndex, property) => {
        for (let i = 0; i < gridPaymentData.length; i++) {
            if (gridPaymentData[i].BankId == gridPaymentData[rowIndex].BankId) {
                gridPaymentData[i][property] = value;
            }
        }
        setGridPaymentData([...gridPaymentData]);
    }

    const handleDeleteRow = (index) => {
        console.log("handleDeleteRow");
        console.log(gridPaymentData[index]);
        let rowToDelete = gridPaymentData[index];
        let dataToSend = { PaymentModeName: rowToDelete.PaymentModeName, SubPaymentModeName: rowToDelete.SubPaymentModeName, CompanyId: rowToDelete.CompanyId };


        Swal.fire({
            title: `Are you sure you want to delete this Payment/Sub Payment?`,
            showDenyButton: true,
            icon: 'question',
            showCancelButton: false,
            confirmButtonText: 'Yes, I am!',
            denyButtonText: `No, I'm Not!`,
        }).then((result) => {
            /* Read more about isConfirmed, isDenied below */
            if (result.isConfirmed) {
                axios.post(`${window.API_BASE_URL}/API/PaymentSetup/Delete_PaymentSubPaymentMode`, dataToSend,{
                    headers: {
                        'Authorization': `Bearer ${userInfo?.UserToken || ''}`
                    }
                })
                    .then(res => {
                        // console.log("insert er axios!!")
                        if (res?.data == 'Success') {
                            toast.success(`Payment/Sub Payment Mode has been deleted!`);
                            //then load the table data from backend again
                            getDataForPaymentGrid();
                            getPaymentModeOpts();
                            getSubPaymentModeOpts();
                        }
                        else {
                            toast.error('Error!!');
                            toast.error(`Something Wrong while deleting in backend!! Error: ${res?.data}, StatusCode: ${res?.statusText}`);
                        }
                    })

            }
        })



    }

    const updateBtnChangedRows = () => {

        let paymentModeRowsToUpdate = [];
        let bankRowsToUpdate = [];

        let paymentArrFromGrid = gridPaymentData.map(({ PaymentModeName, SubPaymentModeName, BankName, BankId, CreditCardChargeP, CompanyId }) => ({ PaymentModeName, SubPaymentModeName, BankName, BankId, CreditCardChargeP, CompanyId }));
        let bankArrFromGrid = Array.from(
            new Set(
                gridPaymentData
                    .filter(({ BankId }) => BankId)
                    .map(({ BankId, BankName, POSMachineChargeP, CashBackAmount, CompanyId }) => JSON.stringify({ BankId, BankName, POSMachineChargeP, CashBackAmount, CompanyId })), JSON.stringify))
            .map(entry => JSON.parse(entry));

        for (let i = 0; i < paymentArrFromGrid.length; i++) {
            let gridRow = JSON.stringify(paymentArrFromGrid[i]);
            let tbDbRow = JSON.stringify(paymentModeTbDb[i]);
            if (gridRow != tbDbRow) {
                // somethingToUpdateInPaymentModeFlag=true;
                paymentModeRowsToUpdate.push(paymentArrFromGrid[i]);
            }
        }

        for (let i = 0; i < bankArrFromGrid.length; i++) {
            let gridRow = JSON.stringify(bankArrFromGrid[i]);
            let tempTbDbRow = bankExpenseTbDb.find(obj => obj.BankId == bankArrFromGrid[i].BankId);
            let tbDbRow = JSON.stringify(tempTbDbRow);
            if (gridRow != tbDbRow) {
                bankRowsToUpdate.push(bankArrFromGrid[i]);
            }
        }

        if (bankRowsToUpdate.length == 0 && paymentModeRowsToUpdate == 0) {
            toast.warning("No change to update!")
        }

        if (paymentModeRowsToUpdate.length > 0 && bankRowsToUpdate.length == 0) {
            //ajax
            console.log("Only paymentModeRowsToUpdate ase");
            console.log(paymentModeRowsToUpdate);
            updateAxiosPaymentModeTb(paymentModeRowsToUpdate);
        }
        else if (bankRowsToUpdate.length > 0 && paymentModeRowsToUpdate.length == 0) {
            // ajax
            console.log("Only bankRowsToUpdate ase");
            console.log(bankRowsToUpdate);
            updateAxiosBankExpenseTb(bankRowsToUpdate);

        }
        else if (bankRowsToUpdate.length > 0 && paymentModeRowsToUpdate.length > 0) {
            console.log("bankRowsToUpdate and paymentModeRowsToUpdate ase");
            console.log(bankRowsToUpdate);
            console.log(paymentModeRowsToUpdate);
            updateAxiosBankExpenseAndPaymentModeTb(bankRowsToUpdate, paymentModeRowsToUpdate)
        }
    }

    const clickingClickHereBtn = (rowIndex) => {
        console.log('rowIndex');
        console.log(rowIndex);
        // let tempBankEmiDetArray = [...emptyRowsEmiTable];

        // tempBankEmiDetArray.splice(0, gridPaymentData[rowIndex].BankEMIDetails.length);
        let anEmptyEmiRow = { Name: null, NoOfInstallment: null, DeductionRate: null, EMIBankId: gridPaymentData[rowIndex].BankId }
        let tempGridPaymentDataEMIDetails = JSON.stringify(gridPaymentData[rowIndex].BankEMIDetails);
        let tempBankEmiDetArray = [...JSON.parse(tempGridPaymentDataEMIDetails), anEmptyEmiRow]; //array valo moto clone korlam
        setCurrentIndexPaymentBankRowOfEmi(rowIndex);
        setGridEmiData(tempBankEmiDetArray);
        //setGridEmiData(emptyRowsEmiTable);
        if (gridPaymentData[rowIndex].BankId) {
            setEmiModalOpen(true);
        }
        else {
            toast.error('Please select a Bank first for this row');
        }
    }

    const handleChangeEMIDuration = (value, rowIndex) => {


        if (rowIndex == gridEmiData.length - 1) {
            gridEmiData.push({ Name: null, NoOfInstallment: null, DeductionRate: null, EMIBankId: gridPaymentData[currentIndexPaymentBankRowOfEmi].BankId })
        }


        if (value > 0) {
            let ifThisDurationExistsIndex = gridEmiData.findIndex(obj => obj.NoOfInstallment == value);
            if (ifThisDurationExistsIndex > -1 && ifThisDurationExistsIndex != rowIndex) {
                toast.error(`EMI Duration '${value}' already exists in row no: ${ifThisDurationExistsIndex + 1}, You can update that!`);
                gridEmiData[rowIndex].NoOfInstallment = 0;
            }
            else {
                gridEmiData[rowIndex].NoOfInstallment = value;
            }
        }
        else if (gridEmiData[rowIndex].CardEMIDeductionId && !(value > 0)) {
            // gridEmiData[rowIndex].NoOfInstallment = 0;
        }
        else { //maane id nei and value not greater than 0 then 0 boshaya dimu.. maane notun array te abar duration 0 boshaisi
            gridEmiData[rowIndex].NoOfInstallment = 0;
        }
        setGridEmiData([...gridEmiData]);
    }

    const handleChangeEMICharge = (value, rowIndex) => {
        if (rowIndex == gridEmiData.length - 1) {
            gridEmiData.push({ Name: null, NoOfInstallment: null, DeductionRate: null, EMIBankId: gridPaymentData[currentIndexPaymentBankRowOfEmi].BankId })
        }
        if (value > 0) {
            gridEmiData[rowIndex].DeductionRate = value;
        }
        else {
            gridEmiData[rowIndex].DeductionRate = 0;
        }
        setGridEmiData([...gridEmiData]);
        console.log(gridEmiData);
    }

    const handleChangeEMIName = (value, rowIndex) => {
        if (rowIndex == gridEmiData.length - 1) {
            gridEmiData.push({ Name: null, NoOfInstallment: null, DeductionRate: null, EMIBankId: gridPaymentData[currentIndexPaymentBankRowOfEmi].BankId })
        }
        if (value) {
            gridEmiData[rowIndex].Name = value;
        }
        else {
            gridEmiData[rowIndex].Name = null;
        }
        setGridEmiData([...gridEmiData]);
    }

    const handleDeleteEmiRow = (rowIndex) => {
        let currentEmiRow = gridEmiData[rowIndex];
        console.log("the row im deleting");
        console.log(currentEmiRow);

        if (currentEmiRow.CardEMIDeductionId) {
            deletedEmiRows.push({ CardEMIDeductionId: currentEmiRow.CardEMIDeductionId });
            setDeletedEmiRows([...deletedEmiRows]);
        }
        gridEmiData.splice(rowIndex, 1);
        setGridEmiData([...gridEmiData]);
        console.log("deletedEmiRows");
        console.log(deletedEmiRows);

    }

    const handleEmiModalOnClose = () => {
        setGridEmiData([]);
        setDeletedEmiRows([]);
        setCurrentIndexPaymentBankRowOfEmi(null);

        setEmiModalOpen(false);
    }
    const handleAddPaymentModalOnClose = () => {
        setSwitchCustomEditMode(false);
        setAddPaymentModalOpen(false);
        addEditPaySubpayModalClear();
    }
    const handleAddSubPaymentModalOnClose = () => {
        setSwitchCustomEditMode(false);
        setAddSubPaymentModalOpen(false);
        addEditPaySubpayModalClear();
    }

    const handleSaveEmiBtn = () => {

        let dataB4Edit = JSON.parse(JSON.stringify(gridPaymentData[currentIndexPaymentBankRowOfEmi].BankEMIDetails));
        dataB4Edit.sort((a, b) => a.CardEMIDeductionId - b.CardEMIDeductionId);

        let gridEmiDataCopy = JSON.parse(JSON.stringify(gridEmiData));
        let rowNoThoseDonotHaveEMIDuration = [];
        let validGridWithoutId = []; //rows to insert in db
        let validGridWithId = []; // rows to update or delete in db

        for (let i = 0; i < gridEmiDataCopy.length; i++) {
            if ((gridEmiDataCopy[i].Name || gridEmiDataCopy[i].DeductionRate) && !(gridEmiDataCopy[i].NoOfInstallment)) {
                rowNoThoseDonotHaveEMIDuration.push(i + 1); //rowNo ta dhukaya ditesi
            }
            else if (gridEmiDataCopy[i].NoOfInstallment && gridEmiDataCopy[i].CardEMIDeductionId) {
                validGridWithId.push(gridEmiDataCopy[i]);
            }
            else if (gridEmiDataCopy[i].NoOfInstallment && !(gridEmiDataCopy[i].CardEMIDeductionId)) {
                validGridWithoutId.push(gridEmiDataCopy[i]);
            }
        }

        if (rowNoThoseDonotHaveEMIDuration.length > 0) {
            let concatedArray = rowNoThoseDonotHaveEMIDuration.join(', ');
            toast.error(`Value of EMI duration must be non-empty or greater than zero, in row no.: ${concatedArray}`);
            return;
        }

        validGridWithId = [...validGridWithId, ...deletedEmiRows];
        validGridWithId.sort((a, b) => a.CardEMIDeductionId - b.CardEMIDeductionId);

        let emiGridRowsToSend = [];

        for (let i = 0; i < validGridWithId.length; i++) {
            let prevRow = JSON.stringify(dataB4Edit[i]);
            let gridRow = JSON.stringify(validGridWithId[i]);

            if (prevRow != gridRow) {
                emiGridRowsToSend.push(validGridWithId[i]);
            }
        }

        if (emiGridRowsToSend.length == 0 && validGridWithoutId.length == 0) {
            toast.error('No changes has been made!!');
            return;
        }

        emiGridRowsToSend = [...emiGridRowsToSend, ...validGridWithoutId];

        console.log('emiGridRowsToSend');
        console.log(emiGridRowsToSend);

        saveAxiosEMItb(emiGridRowsToSend);

    }
    const handleDiscardEmiBtn = () => {
        handleEmiModalOnClose();
    }

    const addEditPaySubpayModalClear = () => {
        // setSwitchCustomEditMode(false);
        setSelPaymentModeOpt({ Name: '' });
        setSelSubPaymentModeOpt({ PaymentModeName: '', SubPaymentModeName: '' });
        reset();
    }

    const switchCustomOnChange = (event) => {
        addEditPaySubpayModalClear();
        console.log('Switch changed:', event.target.checked);
        setSwitchCustomEditMode(event.target.checked);

    }

    const addNewPaymentMode = () => {
        let formData = getValues();
        console.log("addNewPaymentMode Func");
        console.log(` PaymentName: ${formData.paymentModeNameField}`);

        if (!formData.paymentModeNameField) {
            toast.error('Payment Mode Name field can not be empty!');
            return;
        }

        // Check if the value exists in the array (case-insensitive and space-trimmed)
        let paymentNameAlreadyExists = paymentModeOpts.some(opt =>
            opt.Name.trim().toLowerCase() === formData.paymentModeNameField.trim().toLowerCase()
        );
        if (paymentNameAlreadyExists) {
            toast.warning('The entered name already exists, please enter another one!');
            return;
        }

        let dataToSend = { PaymentModeName: formData.paymentModeNameField, CompanyId: userInfo.CompanyId, userInfo: { SecurityUserId: userInfo.SecurityUserId } }
        console.log("dataToSend");
        console.log(dataToSend);

        axios.post(`${window.API_BASE_URL}/API/PaymentSetup/Insert_PaymentModeName`, dataToSend,{
            headers: {
                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
            }
        })
            .then(res => {
                // console.log("insert er axios!!")
                if (res?.data == 'Success') {
                    toast.success(`Payment Mode Added!`);
                    //then load the table data from backend again
                    getDataForPaymentGrid();
                    getPaymentModeOpts();
                    getSubPaymentModeOpts();
                }
                else {
                    toast.error('Error!!');
                    toast.error(`Something Wrong while saving in backend!! Error: ${res?.data}, StatusCode: ${res?.statusText}`);
                }
            })
    }
    const updatePaymentMode = () => {

        let formData = getValues();
        if (!selPaymentModeOpt.Name) {
            toast.error('You have to select a Payment Mode first!');
            return;
        }
        if (!formData.paymentModeRenameField) {
            toast.error('Payment Mode Rename field cannot be empty!');
            return;
        }
        if (selPaymentModeOpt.Name == formData.paymentModeRenameField) {
            toast.error('No changes to update!');
            return;
        }

        // Check if the value exists in the array (case-insensitive and space-trimmed)
        let paymentNameAlreadyExists = paymentModeOpts.some(opt =>
            opt.Name.trim().toLowerCase() === formData.paymentModeRenameField.trim().toLowerCase());
        if (paymentNameAlreadyExists) {
            toast.warning('The entered name already exists, please enter another one!');
            return;
        }

        //TEST Function..................................

        console.log("updatePaymentMode Func");
        console.log(`PrevPaymentName: ${selPaymentModeOpt.Name}, PaymentName ${formData.paymentModeRenameField}`);

        let dataToSend = { Name: formData.paymentModeRenameField, PrevName: selPaymentModeOpt.Name, CompanyId: userInfo.CompanyId }

        axios.post(`${window.API_BASE_URL}/API/PaymentSetup/Update_PaymentModeName`, dataToSend,{
            headers: {
                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
            }
        })
            .then(res => {
                // console.log("insert er axios!!")
                if (res?.data == 'Success') {
                    toast.success(`Payment Mode Updated!`);
                    //then load the table data from backend again
                    getDataForPaymentGrid();
                    getPaymentModeOpts();
                    getSubPaymentModeOpts();
                }
                else {
                    toast.error('Error!!');
                    toast.error(`Something Wrong while saving in backend!! Error: ${res?.data}, StatusCode: ${res?.statusText}`);
                }
            })

    }
    const addNewSubPaymentMode = () => {

        let formData = getValues();

        if (!formData.subPaymentModeNameField) {
            toast.error('Sub Payment Mode Name field cannot be empty!');
            return;
        }
        if (!selPaymentModeOpt.Name) {
            toast.error("Please select a valid Payment Mode!");
            return;
        }
        // Check if the value exists in the array (case-insensitive and space-trimmed)
        let subPaymentNameAlreadyExists = subPaymentModeOpts.some(opt =>
            opt.SubPaymentModeName.trim().toLowerCase() === formData.subPaymentModeNameField.trim().toLowerCase()
        );
        if (subPaymentNameAlreadyExists) {
            toast.warning('The entered name already exists, please enter another one!');
            return;
        }


        console.log("addNewSubPaymentMode Func");
        console.log(` SubPaymentName: ${formData.subPaymentModeNameField}, correspondingPaymentName: ${selPaymentModeOpt.Name}`);

        let dataToSend = { SubPaymentModeName: formData.subPaymentModeNameField, PaymentModeName: selPaymentModeOpt.Name, CompanyId: userInfo.CompanyId, userInfo: { SecurityUserId: userInfo.SecurityUserId } }

        axios.post(`${window.API_BASE_URL}/API/PaymentSetup/Insert_SubPaymentModeName`, dataToSend,{
            headers: {
                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
            }
        })
            .then(res => {
                // console.log("insert er axios!!")
                if (res?.data == 'Success') {
                    toast.success(`Payment Mode Updated!`);
                    //then load the table data from backend again
                    getDataForPaymentGrid();
                    getPaymentModeOpts();
                    getSubPaymentModeOpts();
                }
                else {
                    toast.error('Error!!');
                    toast.error(`Something Wrong while saving in backend!! Error: ${res?.data}, StatusCode: ${res?.statusText}`);
                }
            })

    }
    const updateSubPaymentMode = () => {

        let formData = getValues();

        if (!selSubPaymentModeOpt.SubPaymentModeName) {
            toast.error('You have to select a Sub Payment Mode first!');
            return;
        }
        if (!formData.subPaymentModeRenameField) {
            toast.error('Sub Payment Mode Rename field cannot be empty!');
            return;
        }


        if (selSubPaymentModeOpt.SubPaymentModeName == formData.subPaymentModeRenameField && selSubPaymentModeOpt.PaymentModeName == selPaymentModeOpt.Name) {
            toast.error('No changes to update!');
            return;
        }
        else if (selSubPaymentModeOpt.SubPaymentModeName != formData.subPaymentModeRenameField && selSubPaymentModeOpt.PaymentModeName == selPaymentModeOpt.Name) {
            // Check if the value exists in the array (case-insensitive and space-trimmed)
            let subPaymentNameAlreadyExists = subPaymentModeOpts.some(opt =>
                opt.SubPaymentModeName.trim().toLowerCase() === formData.subPaymentModeRenameField.trim().toLowerCase()
            );
            if (subPaymentNameAlreadyExists) {
                toast.warning('The entered name already exists, please enter another one!');
                return;
            }
        }
        else if (selSubPaymentModeOpt.SubPaymentModeName != formData.subPaymentModeRenameField && selSubPaymentModeOpt.PaymentModeName != selPaymentModeOpt.Name) {
            let subPaymentNameAlreadyExists = subPaymentModeOpts.some(opt =>
                opt.SubPaymentModeName.trim().toLowerCase() === formData.subPaymentModeRenameField.trim().toLowerCase()
            );
            if (subPaymentNameAlreadyExists) {
                toast.warning('The entered name already exists, please enter another one!');
                return;
            }
        }



        //TEST Function..................................

        console.log("updateSubPaymentMode Func");
        console.log(`PrevSubPaymentName: ${selSubPaymentModeOpt?.SubPaymentModeName}, CurrSubPaymentName: ${formData.subPaymentModeRenameField}, correspondingPaymentName: ${selPaymentModeOpt.Name}, prevPaymentName: ${selSubPaymentModeOpt.PaymentModeName}`);

        let dataToSend = { Name: formData.subPaymentModeRenameField, PrevName: selSubPaymentModeOpt?.SubPaymentModeName, ParentName: selPaymentModeOpt.Name, PrevParentName: selSubPaymentModeOpt.PaymentModeName, CompanyId: userInfo.CompanyId }

        axios.post(`${window.API_BASE_URL}/API/PaymentSetup/Update_SubPaymentModeName`, dataToSend,{
            headers: {
                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
            }
        })
            .then(res => {
                // console.log("insert er axios!!")
                if (res?.data == 'Success') {
                    toast.success(`Payment Mode Updated!`);
                    //then load the table data from backend again
                    getDataForPaymentGrid();
                    getPaymentModeOpts();
                    getSubPaymentModeOpts();
                }
                else {
                    toast.error('Error!!');
                    toast.error(`Something Wrong while saving in backend!! Error: ${res?.data}, StatusCode: ${res?.statusText}`);
                }
            })

    }

    const testFunc = () => {

        //TEST Function..................................

    }

    const updateAxiosPaymentModeTb = (dataToSend) => {
        axios.post(`${window.API_BASE_URL}/API/PaymentSetup/Update_PaymentModeBankIds`, dataToSend,{
            headers: {
                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
            }
        })
            .then(res => {
                // console.log("insert er axios!!")
                if (res?.data == 'Success') {
                    toast.success(`Payment Mode setup has been successfully updated!`);
                    //then load the table data from backend again
                    getDataForPaymentGrid();
                }
                else {
                    toast.error('Error!!');
                    toast.error(`Something Wrong while saving in backend!! Error: ${res?.data}, StatusCode: ${res?.statusText}`);
                }
            })
    }
    const updateAxiosBankExpenseTb = (dataToSend) => {
        axios.post(`${window.API_BASE_URL}/API/PaymentSetup/Update_BankExpenseRows`, dataToSend,{
            headers: {
                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
            }
        })
            .then(res => {
                console.log("insert er axios!!")
                if (res?.data) {
                    toast.success(`Banks' infos have been successfully updated!`);
                    getDataForPaymentGrid();

                }
                else {
                    toast.error('Error!!');
                    toast.error(`Something Wrong while saving in backend!! Error: ${res?.data}, StatusCode: ${res?.statusText}`);
                }
            })
    }
    const updateAxiosBankExpenseAndPaymentModeTb = (dataToSendBank, dataToSendPayment) => {
        axios.post(`${window.API_BASE_URL}/API/PaymentSetup/Update_BankExpenseRows`, dataToSendBank,{
            headers: {
                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
            }
        })
            .then(res => {
                console.log("insert er axios!!")
                if (res?.data) {
                    // toast.success(`Banks' infos have been successfully updated!`);

                    axios.post(`${window.API_BASE_URL}/API/PaymentSetup/Update_PaymentModeBankIds`, dataToSendPayment,{
                        headers: {
                            'Authorization': `Bearer ${userInfo?.UserToken || ''}`
                        }
                    })
                        .then(res => {
                            // console.log("insert er axios!!")
                            if (res?.data == 'Success') {
                                toast.success(`Payment Mode setup and Bank infos have been successfully updated!`);
                                //then load the table data from backend again
                                getDataForPaymentGrid();
                            }
                            else {
                                toast.error('Error!!');
                                toast.error(`Something Wrong while saving Payment in backend!! Error: ${res?.data}, StatusCode: ${res?.statusText}`);
                            }
                        })
                }
                else {
                    toast.error('Error!!');
                    toast.error(`Something Wrong while saving Bank infos in backend!! Error: ${res?.data}, StatusCode: ${res?.statusText}`);
                }
            })
    }

    const getEmiDetailsByBankId = (bankId) => {
        fetch(`${window.API_BASE_URL}/API/PaymentSetup/Get_CardEMIDeductionRowsByBankId?bankId=${bankId}`,{
            headers: {
                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
            }
        })
            .then(res =>
                res.json()
            )
            .then((data) => {
                for (let i = 0; i < gridPaymentData.length; i++) {
                    if (gridPaymentData[i].BankId == bankId) {
                        gridPaymentData[i].BankEMIDetails = data;
                    }
                }
                setGridPaymentData([...gridPaymentData]);
                handleEmiModalOnClose();
            })
    }

    const saveAxiosEMItb = (dataToSend) => {
        axios.post(`${window.API_BASE_URL}/API/PaymentSetup/Save_CardEMIDeductionRows`, dataToSend,{
            headers: {
                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
            }
        })
            .then(res => {
                console.log("insert er axios!!")
                if (res?.data) {
                    toast.success(`EMI infos have been successfully saved for ${gridPaymentData[currentIndexPaymentBankRowOfEmi].BankName}!`);
                    getEmiDetailsByBankId(gridPaymentData[currentIndexPaymentBankRowOfEmi].BankId);
                }
                else {
                    toast.error('Error!!');
                    toast.error(`Something Wrong while saving in backend!! Error: ${res?.data}, StatusCode: ${res?.statusText}`);
                }
            })
    }

    //optionally access the underlying virtualizer instance
    // const rowVirtualizerInstanceRef = useRef(null);

    // const [isLoading, setIsLoading] = useState(true);
    // const [sorting, setSorting] = useState([]);

    // useEffect(() => {
    //     if (typeof window !== 'undefined') {
    //         getDataForPaymentGrid();
    //         setIsLoading(false);
    //     }
    // }, []);

    // useEffect(() => {
    //     //scroll to the top of the table when the sorting changes
    //     try {
    //         rowVirtualizerInstanceRef.current?.scrollToIndex?.(0);
    //     } catch (error) {
    //         console.log(error);
    //     }
    // }, [sorting]);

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
                            Payment Setup
                        </div>
                        {/* Main Card header--/-- */}

                        {/* Main Card body */}
                        <div className=" px-6 pb-4 text-start md:min-h-[30vh] grid grid-cols-4 gap-4 mt-2">


                            {/* <fieldset className="border border-solid border-gray-300 col-span-4 px-3 pt-1 pb-3 dark:text-slate-50"> */}
                            {/* <legend className="text-sm">Voucher Table</legend> */}

                            <div className=" grid md:grid-cols-3 grid-cols-1 gap-x-4 gap-y-1 col-span-4 pb-3">

                                {/* material-table */}

                                {/* <div className='col-span-3 max-w-full'> */}

                                <div className='col-span-3 modifiedEditTable'>
                                    <MaterialReactTable
                                        columns={paymentTableColumns}
                                        data={gridPaymentData}
                                        onColumnVisibilityChange={setColumnVisibility}
                                        onColumnPinningChange={setColumnPinning}
                                        enablePagination={false}
                                        enableColumnOrdering
                                        enableDensityToggle={false}
                                        initialState={{ density: 'compact' }}
                                        enableStickyHeader
                                        enableStickyFooter
                                        enableColumnResizing
                                        // enableRowNumbers
                                        enablePinning //columnPinning

                                        renderTopToolbarCustomActions={({ table }) => (

                                            <div className='flex justify-end gap-1'>
                                                <button
                                                    type="button"
                                                    data-mdb-ripple="true"
                                                    data-mdb-ripple-color="light"
                                                    className="inline-block px-[6px] py-1 bg-[#757575] text-white font-medium text-xs leading-tight rounded-full cursor-pointer hover:bg-blue-700 hover:shadow-lg hover:scale-110 focus:bg-blue-700 focus:shadow-lg focus:outline-none focus:ring-0 active:bg-blue-900  active:-translate-y-1 active:shadow-lg transform-all duration-150 ease-in-out"
                                                    onClick={() => { setAddPaymentModalOpen(true); }}
                                                ><i className="fas fa-plus"></i> Add Payment Mode</button>
                                                <button
                                                    type="button"
                                                    data-mdb-ripple="true"
                                                    data-mdb-ripple-color="light"
                                                    className="inline-block px-[6px] py-1 bg-[#757575] text-white font-medium text-xs leading-tight rounded-full cursor-pointer hover:bg-blue-700 hover:shadow-lg hover:scale-110 focus:bg-blue-700 focus:shadow-lg focus:outline-none focus:ring-0 active:bg-blue-900  active:-translate-y-1 active:shadow-lg transform-all duration-150 ease-in-out"
                                                    onClick={() => { setAddSubPaymentModalOpen(true); }}
                                                ><i className="fas fa-plus"></i> Add Sub-Payment Mode</button>
                                            </div>

                                        )
                                        }
                                        muiTableContainerProps={{ sx: { maxHeight: '450px' } }} //ekhane table er data height
                                        muiTableHeadCellProps={{
                                            //simple styling with the `sx` prop, works just like a style prop in this example
                                            sx: {
                                                fontWeight: 'Bold',
                                                fontSize: '13px',
                                            },
                                            // align: 'left',
                                        }}
                                        // enableRowVirtualization
                                        // onSortingChange={setSorting}
                                        // state={{ isLoading, sorting, columnVisibility, columnPinning }}
                                        state={{ columnVisibility, columnPinning }}

                                    // rowVirtualizerInstanceRef={rowVirtualizerInstanceRef} //optional
                                    // rowVirtualizerProps={{
                                    //     overscan: 10, //adjust the number or rows that are rendered above and below the visible area of the table
                                    //     estimateSize: () => 100, //if your rows are taller than normal, try tweaking this value to make scrollbar size more accurate
                                    // }}//optionally customize the virtualizer

                                    />
                                </div>

                                {/* </div> */}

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
                                    onClick={() => { updateBtnChangedRows() }}
                                >Update</button>
                            </div>

                            {/* <div className="flex gap-x-3">
                                <button
                                    type="button"
                                    data-mdb-ripple="true"
                                    data-mdb-ripple-color="light"
                                    className="inline-block px-6 py-2.5 bg-blue-600 text-white font-medium text-xs leading-tight uppercase rounded shadow-md hover:bg-blue-700 hover:shadow-lg hover:scale-110 focus:bg-blue-700 focus:shadow-lg focus:outline-none focus:ring-0 active:bg-blue-900  active:-translate-y-1 active:shadow-lg transform-all duration-150 ease-in-out"
                                    onClick={() => { testFunc() }}
                                >Test</button>
                            </div> */}

                        </div>
                        {/* Main Card footer--/-- */}
                    </div>
                    {/* Main Card--/-- */}

                </div>
            </div>

            {/* --------------Modals--------------- */}
            <Modal
                open={emiModalOpen}
                onClose={() => { handleEmiModalOnClose() }}
                aria-labelledby="parent-modal-title"
                aria-describedby="parent-modal-description"
            >
                <Box sx={{ ...emiModalStyle }}>
                    <fieldset className="border border-solid border-gray-300 px-3 pt-1 pb-3 dark:text-slate-50">
                        <legend className="text-sm">EMI Details of row#{currentIndexPaymentBankRowOfEmi}</legend>
                        <p style={{ fontSize: '18px', marginTop: '5px' }}>Bank Name: <span className='font-bold'>'{gridPaymentData[currentIndexPaymentBankRowOfEmi]?.BankName ? gridPaymentData[currentIndexPaymentBankRowOfEmi]?.BankName : 'None'}'</span> </p>

                        <div className='modifiedEditTable'>
                            <MaterialReactTable
                                columns={emiTableColumns}
                                data={gridEmiData}
                                enableFullScreenToggle={false}
                                // onColumnVisibilityChange={setColumnVisibility}
                                // onColumnPinningChange={setColumnPinning}
                                enablePagination={false}
                                enableColumnOrdering
                                enableDensityToggle={false}
                                initialState={{ density: 'compact' }}
                                enableStickyHeader
                                enableStickyFooter
                                enableColumnResizing
                                enableRowNumbers
                                // enablePinning //columnPinning
                                rowNumberMode="original" //default
                                muiTableContainerProps={{ sx: { maxHeight: '450px' } }} //ekhane table er data height
                                muiTableHeadCellProps={{
                                    //simple styling with the `sx` prop, works just like a style prop in this example
                                    sx: {
                                        fontWeight: 'Bold',
                                        fontSize: '13px',
                                    },
                                    // align: 'left',
                                }}
                            />
                        </div>

                        <div className="flex gap-x-3 mt-5">
                            <button
                                type="button"
                                data-mdb-ripple="true"
                                data-mdb-ripple-color="light"
                                className="inline-block px-6 py-2.5 bg-blue-600 text-white font-medium text-xs leading-tight uppercase rounded shadow-md hover:bg-blue-700 hover:shadow-lg hover:scale-110 focus:bg-blue-700 focus:shadow-lg focus:outline-none focus:ring-0 active:bg-blue-900  active:-translate-y-1 active:shadow-lg transform-all duration-150 ease-in-out"
                                onClick={() => { handleSaveEmiBtn() }}
                            >Save EMI</button>
                            <button
                                type="button"
                                data-mdb-ripple="true"
                                data-mdb-ripple-color="light"
                                className="inline-block px-6 py-2.5 bg-blue-600 text-white font-medium text-xs leading-tight uppercase rounded shadow-md hover:bg-blue-700 hover:shadow-lg hover:scale-110 focus:bg-blue-700 focus:shadow-lg focus:outline-none focus:ring-0 active:bg-blue-900  active:-translate-y-1 active:shadow-lg transform-all duration-150 ease-in-out"
                                onClick={() => { handleDiscardEmiBtn(); }}
                            >Discard</button>
                        </div>


                    </fieldset>
                </Box>
            </Modal>

            {/* ----[AddPaymentMode Modal ]---- */}
            <Modal
                open={addPaymentModalOpen}
                onClose={() => { handleAddPaymentModalOnClose() }}
                aria-labelledby="parent-modal-title"
                aria-describedby="parent-modal-description"
            >
                <Box sx={{ ...addPaymentModalStyle }}>
                    <fieldset className="border border-solid border-gray-300 px-3 pt-1 pb-3 dark:text-slate-50">
                        <legend className="text-sm">{switchCustomEditMode ? 'Update Payment Mode' : 'Add Payment Mode'}</legend>
                        <div className='flex justify-end mb-5'>
                            <SwitchCustom value={switchCustomEditMode} onChange={(e) => { switchCustomOnChange(e) }} />
                        </div>

                        <div className='mt-1'>

                            {switchCustomEditMode ? (
                                <div name="paymentEditDiv">
                                    <div className='mb-3'>
                                        <Autocomplete
                                            id=""
                                            clearOnEscape
                                            size="small"
                                            sx={{ width: "100%", marginTop: 1 }}
                                            options={paymentModeOpts}
                                            // value={(prodGroupSel) ? prodGroupSel : { ProductGroupId: "", Name: "" }}
                                            getOptionLabel={(option) => (option.Name) ? option.Name : ""}
                                            onChange={(e, selectedOption) => {
                                                if (selectedOption) {
                                                    //tahole renamePaymentField ghore name boshe jaabe
                                                    setSelPaymentModeOpt(selectedOption);
                                                    setValue("paymentModeRenameField", selectedOption.Name);
                                                }
                                                else {
                                                    // setProdGroupSel({ ProductGroupId: '', Name: '' });
                                                }

                                            }}
                                            renderInput={(params) => (
                                                <TextField
                                                    sx={{ width: '100%', marginTop: 1 }}
                                                    {...params}

                                                    InputProps={{ ...params.InputProps, style: { fontSize: 13 } }}
                                                    InputLabelProps={{
                                                        ...params.InputLabelProps, style: { fontSize: 14 },

                                                    }}
                                                    // inputRef={(node) => {
                                                    //   if (node) {
                                                    //     node.value = (prodGroupSel?.ProductGroupName) ? prodGroupSel.ProductGroupName : "";
                                                    //   }
                                                    // }}

                                                    label="Select a Payment Mode" variant="outlined" />
                                            )}
                                        />
                                    </div>
                                    <div>
                                        <Controller
                                            name="paymentModeRenameField"
                                            control={control}
                                            render={({ field }) => (
                                                <TextField
                                                    {...field}
                                                    sx={{ width: '100%' }} InputProps={{ style: { fontSize: 13 } }}
                                                    InputLabelProps={{
                                                        style: { fontSize: 14 },
                                                        shrink: field.value
                                                        // shrink: (field.value ? true : false)

                                                    }}

                                                    id="" label="Rename Payment Mode" variant="outlined" size="small"
                                                />
                                            )}
                                        />
                                    </div>

                                </div>
                            ) : (
                                <div name="paymentAddDiv">
                                    <TextField
                                        {...register("paymentModeNameField")}
                                        id="" variant="outlined" label="Payment Mode Name" size="small"
                                        sx={{ width: '100%' }} InputProps={{ style: { fontSize: 13 } }}
                                        InputLabelProps={{
                                            style: { fontSize: 14 }
                                        }}
                                    />
                                </div>
                            )}

                        </div>

                        <div className="flex gap-x-3 mt-5">
                            <button
                                type="button"
                                data-mdb-ripple="true"
                                data-mdb-ripple-color="light"
                                className="inline-block px-6 py-2.5 bg-blue-600 text-white font-medium text-xs leading-tight uppercase rounded shadow-md hover:bg-blue-700 hover:shadow-lg hover:scale-110 focus:bg-blue-700 focus:shadow-lg focus:outline-none focus:ring-0 active:bg-blue-900  active:-translate-y-1 active:shadow-lg transform-all duration-150 ease-in-out"
                                onClick={() => {
                                    if (switchCustomEditMode) {
                                        updatePaymentMode();
                                    }
                                    else {
                                        addNewPaymentMode();
                                    }
                                }}
                            >{switchCustomEditMode ? 'Update' : 'Add'}</button>
                            <button
                                type="button"
                                data-mdb-ripple="true"
                                data-mdb-ripple-color="light"
                                className="inline-block px-6 py-2.5 bg-blue-600 text-white font-medium text-xs leading-tight uppercase rounded shadow-md hover:bg-blue-700 hover:shadow-lg hover:scale-110 focus:bg-blue-700 focus:shadow-lg focus:outline-none focus:ring-0 active:bg-blue-900  active:-translate-y-1 active:shadow-lg transform-all duration-150 ease-in-out"
                                onClick={() => { handleAddPaymentModalOnClose() }}
                            >Discard</button>
                        </div>


                    </fieldset>
                </Box>
            </Modal>

            {/* ----[AddSubPaymentMode Modal ]---- */}
            <Modal
                open={addSubPaymentModalOpen}
                onClose={() => { handleAddSubPaymentModalOnClose() }}
                aria-labelledby="parent-modal-title"
                aria-describedby="parent-modal-description"
            >
                <Box sx={{ ...addSubPaymentModalStyle }}>
                    <fieldset className="border border-solid border-gray-300 px-3 pt-1 pb-3 dark:text-slate-50">
                        <legend className="text-sm">{switchCustomEditMode ? 'Update Sub-payment Mode' : 'Add Sub-payment Mode'} </legend>

                        <div className=''>
                            <div className='flex justify-end mb-5'>
                                <SwitchCustom onChange={(e) => { switchCustomOnChange(e) }} />
                            </div>


                            {switchCustomEditMode ? (
                                <div name="subPayEditDiv">
                                    <div className='mb-4'>
                                        <Autocomplete
                                            id=""
                                            clearOnEscape
                                            size="small"
                                            sx={{ width: "100%", marginTop: 1 }}
                                            options={subPaymentModeOpts}
                                            value={(selSubPaymentModeOpt) ? selSubPaymentModeOpt : { PaymentModeName: "", SubPaymentModeName: "" }}
                                            getOptionLabel={(option) => (option.SubPaymentModeName) ? option.SubPaymentModeName : ""}
                                            onChange={(e, selectedOption) => {
                                                if (selectedOption) {
                                                    console.log("selectedOption.PaymentModeName");
                                                    console.log(selectedOption.PaymentModeName);
                                                    setSelSubPaymentModeOpt(selectedOption);

                                                    setSelPaymentModeOpt({ Name: selectedOption.PaymentModeName });
                                                    setValue("subPaymentModeRenameField", selectedOption.SubPaymentModeName);
                                                }
                                                else {
                                                    // setProdGroupSel({ ProductGroupId: '', Name: '' });
                                                    setSelSubPaymentModeOpt({ PaymentModeName: '', SubPaymentModeName: '' })
                                                    setSelPaymentModeOpt({ Name: '' });
                                                }

                                            }}
                                            renderInput={(params) => (
                                                <TextField
                                                    sx={{ width: '100%', marginTop: 1 }}
                                                    {...params}

                                                    InputProps={{ ...params.InputProps, style: { fontSize: 13 } }}
                                                    InputLabelProps={{
                                                        ...params.InputLabelProps, style: { fontSize: 14 },

                                                    }}
                                                    // inputRef={(node) => {
                                                    //   if (node) {
                                                    //     node.value = (prodGroupSel?.ProductGroupName) ? prodGroupSel.ProductGroupName : "";
                                                    //   }
                                                    // }}

                                                    label="Select a Sub Payment" variant="outlined" />
                                            )}
                                        />
                                    </div>
                                    <div className='mb-4'>

                                        <Controller
                                            name="subPaymentModeRenameField"
                                            control={control}
                                            render={({ field }) => (
                                                <TextField
                                                    {...field}
                                                    sx={{ width: '100%' }} InputProps={{ style: { fontSize: 13 } }}
                                                    InputLabelProps={{
                                                        style: { fontSize: 14 },
                                                        shrink: field.value
                                                    }}
                                                    id="" variant="outlined" label="Rename Sub Payment" size="small"
                                                />
                                            )}
                                        />

                                    </div>
                                    <div className='mb-4'>
                                        <Autocomplete
                                            id=""
                                            clearOnEscape
                                            size="small"
                                            sx={{ width: "100%", marginTop: 1 }}
                                            value={(selPaymentModeOpt) ? selPaymentModeOpt : { Name: "" }}
                                            options={paymentModeOpts}
                                            // value={(prodGroupSel) ? prodGroupSel : { ProductGroupId: "", Name: "" }}
                                            getOptionLabel={(option) => (option.Name) ? option.Name : ""}
                                            onChange={(e, selectedOption) => {
                                                if (selectedOption) {
                                                    setSelPaymentModeOpt(selectedOption);
                                                }
                                                else {

                                                }

                                            }}
                                            renderInput={(params) => (
                                                <TextField
                                                    sx={{ width: '100%', marginTop: 1 }}
                                                    {...params}

                                                    InputProps={{ ...params.InputProps, style: { fontSize: 13 } }}
                                                    InputLabelProps={{
                                                        ...params.InputLabelProps, style: { fontSize: 14 },

                                                    }}
                                                    // inputRef={(node) => {
                                                    //   if (node) {
                                                    //     node.value = (prodGroupSel?.ProductGroupName) ? prodGroupSel.ProductGroupName : "";
                                                    //   }
                                                    // }}

                                                    label="Corresponding Payment Mode" variant="outlined" />
                                            )}
                                        />
                                    </div>
                                </div>
                            ) : (
                                <div name="subPayAddDiv">
                                    <div className='mb-4'>
                                        <TextField
                                            {...register("subPaymentModeNameField")}
                                            id="" variant="outlined" label="Sub Payment Mode" size="small"
                                            sx={{ width: '100%' }} InputProps={{ style: { fontSize: 13 } }}
                                            InputLabelProps={{
                                                style: { fontSize: 14 }
                                            }}
                                        />
                                    </div>
                                    <div className='mb-4'>
                                        <Autocomplete
                                            id=""
                                            clearOnEscape
                                            size="small"
                                            sx={{ width: "100%", marginTop: 1 }}
                                            options={paymentModeOpts}
                                            value={(selPaymentModeOpt) ? selPaymentModeOpt : { Name: "" }}
                                            getOptionLabel={(option) => (option.Name) ? option.Name : ""}
                                            onChange={(e, selectedOption) => {
                                                if (selectedOption) {
                                                    setSelPaymentModeOpt(selectedOption);
                                                }
                                                else {

                                                }

                                            }}
                                            renderInput={(params) => (
                                                <TextField
                                                    sx={{ width: '100%', marginTop: 1 }}
                                                    {...params}

                                                    InputProps={{ ...params.InputProps, style: { fontSize: 13 } }}
                                                    InputLabelProps={{
                                                        ...params.InputLabelProps, style: { fontSize: 14 },

                                                    }}
                                                    // inputRef={(node) => {
                                                    //   if (node) {
                                                    //     node.value = (prodGroupSel?.ProductGroupName) ? prodGroupSel.ProductGroupName : "";
                                                    //   }
                                                    // }}

                                                    label="Select a Payment Mode" variant="outlined" />
                                            )}
                                        />
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="flex gap-x-3 mt-5">
                            <button
                                type="button"
                                data-mdb-ripple="true"
                                data-mdb-ripple-color="light"
                                className="inline-block px-6 py-2.5 bg-blue-600 text-white font-medium text-xs leading-tight uppercase rounded shadow-md hover:bg-blue-700 hover:shadow-lg hover:scale-110 focus:bg-blue-700 focus:shadow-lg focus:outline-none focus:ring-0 active:bg-blue-900  active:-translate-y-1 active:shadow-lg transform-all duration-150 ease-in-out"
                                onClick={() => {
                                    if (switchCustomEditMode) {
                                        updateSubPaymentMode();
                                    }
                                    else {
                                        addNewSubPaymentMode();
                                    }
                                }}
                            >{switchCustomEditMode ? 'Update' : 'Add'}</button>
                            <button
                                type="button"
                                data-mdb-ripple="true"
                                data-mdb-ripple-color="light"
                                className="inline-block px-6 py-2.5 bg-blue-600 text-white font-medium text-xs leading-tight uppercase rounded shadow-md hover:bg-blue-700 hover:shadow-lg hover:scale-110 focus:bg-blue-700 focus:shadow-lg focus:outline-none focus:ring-0 active:bg-blue-900  active:-translate-y-1 active:shadow-lg transform-all duration-150 ease-in-out"
                                onClick={() => { handleAddSubPaymentModalOnClose() }}
                            >Discard</button>
                        </div>


                    </fieldset>
                </Box>
            </Modal>

        </div >
        // return wrapper div--/--
    )
}

export default PaymentSetup