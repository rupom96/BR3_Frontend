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



    //columnVisibility state, ei state er moto kon kon column er hid/show true/false kina record thake and record change kore code theke hide/unhide kora jay

    const [columnVisibility, setColumnVisibility] = useState(sessionColumnVisibility);

    const [columnPinning, setColumnPinning] = useState(sessionColumnPinning);

    const [emiModalOpen, setEmiModalOpen] = useState(false);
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
                                changeBankAttribute(parseFloat(e.target.value), cell.row.index, 'CreditCardChargeP');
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
                            .map(({ BankId, BankName, CreditCardChargeP, POSMachineChargeP, CashBackAmount, CompanyId }) => JSON.stringify({ BankId, BankName, CreditCardChargeP, POSMachineChargeP, CashBackAmount, CompanyId })), JSON.stringify))
                    .map(entry => JSON.parse(entry));

                //saving the data of paymentMode table before any edit
                let paymentModeTb = data.map(({ PaymentModeName, SubPaymentModeName, BankName, BankId, CompanyId }) => ({ PaymentModeName, SubPaymentModeName, BankName, BankId, CompanyId }));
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

    const handleSelectBank = (selectedOption, rowIndex) => {


        if (!selectedOption.BankId) {
            gridPaymentData[rowIndex].BankId = null;
            gridPaymentData[rowIndex].BankName = null;
            gridPaymentData[rowIndex].CreditCardChargeP = null;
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
                    const { CreditCardChargeP, POSMachineChargeP, CashBackAmount, BankEMIDetails, CompanyId } = data;
                    const processedData = { CreditCardChargeP, POSMachineChargeP, CashBackAmount, BankEMIDetails, CompanyId };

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
                            console.log(gridPaymentData[existsInPaymentGridAlreadyIndex].CreditCardChargeP);

                            gridPaymentData[rowIndex].CreditCardChargeP = gridPaymentData[existsInPaymentGridAlreadyIndex].CreditCardChargeP;
                            gridPaymentData[rowIndex].POSMachineChargeP = gridPaymentData[existsInPaymentGridAlreadyIndex].POSMachineChargeP;
                            gridPaymentData[rowIndex].CashBackAmount = gridPaymentData[existsInPaymentGridAlreadyIndex].CashBackAmount;
                        }
                        else { //taar mane unique array te ase, kintu grid e nei,,, emon hole uniqueArray er info new info diye update o kore dei, aar frontend grid eo db theke ana fresh data boshai
                            const indexOfUniqueBankArray = bankExpenseTbDb.findIndex(obj => obj.BankId == selectedOption.BankId);
                            bankExpenseTbDb.splice(indexOfUniqueBankArray, 1);

                            bankExpenseTbDb.push({ BankId: selectedOption.BankId, BankName: selectedOption.BankName, CreditCardChargeP: processedData.CreditCardChargeP, POSMachineChargeP: processedData.POSMachineChargeP, CashBackAmount: processedData.CashBackAmount, CompanyId: processedData.CompanyId })

                            setBankExpenseTbDb([...bankExpenseTbDb]);

                            gridPaymentData[rowIndex].CreditCardChargeP = processedData.CreditCardChargeP;
                            gridPaymentData[rowIndex].POSMachineChargeP = processedData.POSMachineChargeP;
                            gridPaymentData[rowIndex].CashBackAmount = processedData.CashBackAmount;
                        }


                    }
                    else { //maane uniqueBankArray tei nei.. tar maane ofcourse main paymentGrid eo nei... tai uniqueBank array teo ana data boshabo and paymentGrid eo boshabo
                        bankExpenseTbDb.push({ BankId: selectedOption.BankId, BankName: selectedOption.BankName, CreditCardChargeP: processedData.CreditCardChargeP, POSMachineChargeP: processedData.POSMachineChargeP, CashBackAmount: processedData.CashBackAmount, CompanyId: processedData.CompanyId })

                        setBankExpenseTbDb([...bankExpenseTbDb]);

                        gridPaymentData[rowIndex].CreditCardChargeP = processedData.CreditCardChargeP;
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

    const updateBtnChangedRows = () => {

        let paymentModeRowsToUpdate = [];
        let bankRowsToUpdate = [];

        let paymentArrFromGrid = gridPaymentData.map(({ PaymentModeName, SubPaymentModeName, BankName, BankId, CompanyId }) => ({ PaymentModeName, SubPaymentModeName, BankName, BankId, CompanyId }));
        let bankArrFromGrid = Array.from(
            new Set(
                gridPaymentData
                    .filter(({ BankId }) => BankId)
                    .map(({ BankId, BankName, CreditCardChargeP, POSMachineChargeP, CashBackAmount, CompanyId }) => JSON.stringify({ BankId, BankName, CreditCardChargeP, POSMachineChargeP, CashBackAmount, CompanyId })), JSON.stringify))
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

        </div >
        // return wrapper div--/--
    )
}

export default PaymentSetup