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
import './EMISetup.css';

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

const EMISetup = (props) => {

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


    const [gridEmiData, setGridEmiData] = useState([]);
    const [gridEmiDataPrev, setGridEmiDataPrev] = useState([]);

    const [bankOpts, setBankOpts] = useState([]);
    const [selectedBank, setSelectedBank] = useState({ BankName: '', BankId: '' });
    const [deletedEmiRows, setDeletedEmiRows] = useState([]);

    const { register, getValues, reset, control, setValue } = useForm();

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
        setGridEmiData(emptyRowsEmiTable);
    }, [])


    ////////////////--------------[functions]-------------------///////////////


    const getBankOpts = () => {
        fetch(`${window.API_BASE_URL}/API/EmiSetup/Get_BanksFromBankByCompanyId?companyId=${userInfo.CompanyId}`,{
            headers: {
                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
            }
        })
            .then(res =>
                res.json()
            )
            .then((data) => {
                // data.unshift({ BankName: 'None', BankId: null });
                console.log('bank opts : ', data);
                setBankOpts(data);
            })
    }

    const getEMITableData = (bank) => {
        fetch(`${window.API_BASE_URL}/API/EmiSetup/Get_CardEMIDeductionRowsByBankId?bankId=${bank.BankId}`,{
            headers: {
                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
            }
        })
            .then(res =>
                res.json()
            )
            .then((data) => {
                setDeletedEmiRows([]);
                setGridEmiDataPrev(data);
                let copyOfData = JSON.parse(JSON.stringify(data));

                console.log("copyOfData----->");
                console.log(copyOfData);

                let emptyRowsTemp = [];
                if (copyOfData.length > 4) {
                    emptyRowsTemp.push({ Name: null, NoOfInstallment: null, DeductionRate: null, EMIBankId: bank.BankId });
                } else {
                    for (let i = 0; i < 5 - copyOfData.length; i++) {
                        emptyRowsTemp.push({ Name: null, NoOfInstallment: null, DeductionRate: null, EMIBankId: bank.BankId });
                    }
                }

                setGridEmiData([...copyOfData, ...emptyRowsTemp]);
            })
    }



    const handleChangeEMIDuration = (value, rowIndex) => {


        if (rowIndex == gridEmiData.length - 1) {
            gridEmiData.push({ Name: null, NoOfInstallment: null, DeductionRate: null, EMIBankId: selectedBank.BankId })
        }


        if (value > 0) {
            let ifThisDurationExistsIndex = gridEmiData.findIndex(obj => obj.NoOfInstallment == value);
            if (ifThisDurationExistsIndex > -1 && ifThisDurationExistsIndex != rowIndex) {
                toast.error(`EMI Duration '${value}' already exists in row no: ${ifThisDurationExistsIndex + 1}, You can update that!`);
                gridEmiData[rowIndex].NoOfInstallment = gridEmiData[rowIndex].NoOfInstallment ? gridEmiData[rowIndex].NoOfInstallment : 0;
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
            gridEmiData.push({ Name: null, NoOfInstallment: null, DeductionRate: null, EMIBankId: selectedBank.BankId })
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
            gridEmiData.push({ Name: null, NoOfInstallment: null, DeductionRate: null, EMIBankId: selectedBank.BankId })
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


    const handleSaveEmiBtn = () => {

        if (!selectedBank?.BankId) {
            toast.error("You have to select a bank first!");
            return;
        }

        let dataB4Edit = JSON.parse(JSON.stringify(gridEmiDataPrev));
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



    const testFunc = () => {

        //TEST Function..................................

    }

    const saveAxiosEMItb = (dataToSend) => {
        axios.post(`${window.API_BASE_URL}/API/EmiSetup/Save_CardEMIDeductionRows`, dataToSend, {
            headers: {
                'Authorization': `Bearer ${userInfo?.UserToken || ''}`
            }
        })
            .then(res => {
                console.log("insert er axios!!")
                if (res?.data) {
                    toast.success(`EMI infos have been successfully saved for ${selectedBank.BankName}!`);
                    getEMITableData(selectedBank);
                }
                else {
                    toast.error('Error!!');
                    toast.error(`Something Wrong while saving in backend!! Error: ${res?.data}, StatusCode: ${res?.statusText}`);
                }
            })
    }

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
                            EMI Setup
                        </div>
                        {/* Main Card header--/-- */}

                        {/* Main Card body */}
                        <div className=" px-6 pb-4 text-start md:min-h-[30vh] grid grid-cols-4 gap-0 mt-7">


                            {/* <fieldset className="border border-solid border-gray-300 col-span-4 px-3 pt-1 pb-3 dark:text-slate-50"> */}
                            {/* <legend className="text-sm">Voucher Table</legend> */}

                            <Autocomplete
                                id="bank"
                                clearOnEscape
                                size="small"

                                options={bankOpts}
                                // defaultValue={(locationOutput) ? locationOutput : { Name: "", LocationId: "" }}
                                // defaultValue={{ LocationId: null, Name: 'All Location' }}
                                // defaultValue={locationOutput?.Name ? locationOutput?.Name : ''}
                                getOptionLabel={(option) => (option.BankName) ? option.BankName : ""}

                                onChange={(e, selectedOption) => {
                                    console.log("Selected Option 'BANK':-->  ");
                                    console.log(selectedOption);
                                    if (selectedOption?.BankId) {
                                        setSelectedBank(selectedOption);
                                        getEMITableData(selectedOption);
                                    }
                                    else {
                                        setGridEmiData(emptyRowsEmiTable);
                                        setGridEmiDataPrev([]);
                                    }

                                }}
                                renderInput={(params) => (
                                    <TextField
                                        sx={{ width: '100%', marginTop: 1 }}
                                        {...params}
                                        {...register("bank")}

                                        InputProps={{ ...params.InputProps, style: { fontSize: 13 } }}
                                        InputLabelProps={{
                                            ...params.InputLabelProps, style: { fontSize: 14 },

                                        }}
                                        // onChange={(newValue) => {
                                        //     console.log("autocomp Changed");

                                        // }}
                                        label="Select Bank Name" variant="outlined" />
                                )}
                            />

                            <div className=" grid md:grid-cols-3 grid-cols-1 gap-x-4 gap-y-1 col-span-4 pb-3">

                                {/* material-table */}

                                {/* <div className='col-span-3 max-w-full'> */}

                                <div className='col-span-3 modifiedEditTable'>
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

                                {/* </div> */}

                            </div>

                        </div>
                        {/* Main Card Body--/-- */}

                        {/* Main Card footer */}
                        <div className="py-3 px-6 border-t text-start border-gray-300 text-gray-600">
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
                                    onClick={() => { }}
                                >Clear</button>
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

        </div >
        // return wrapper div--/--
    )
}

export default EMISetup