import React from 'react';

import { useStateContext } from '../contexts/ContextProvider';
import { PropagateLoader } from 'react-spinners';
import { Box, Modal } from '@mui/material';

const SpinnerLoader = ({ loaderSpinnerForThisPage }) => {

    return (
        <div>
            {/* --------------------------[Making a loader modal]--------------------------------------- */}
            <Modal
                open={loaderSpinnerForThisPage}
                // onClose={handleClose}
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 10000000000,
                }}
            >
                <Box
                    sx={{
                        position: 'relative',
                        width: '100vw', // Set the width of the modal to full screen
                        height: '100vh', // Set the height of the modal to full screen
                        backgroundColor: 'rgba(251, 255, 255, 0)',
                        overflow: 'hidden',
                    }}
                // className="voucherGenModal"
                >
                    <div className="flex justify-center bg-transparent ">
                        <div className="mt-[350px] bg-transparent">
                            <PropagateLoader
                                color="#36d7b7"
                                loading
                                // cssOverride={override}
                                size={30}
                                aria-label="Loading Spinner"
                                data-testid="loader"
                            />
                            <div className="mt-10 ml-[-50px] px-3 text-left text-white bg-slate-700 rounded-full">
                                Please Wait a bit...
                            </div>
                        </div>
                    </div>
                </Box>
            </Modal>
            {/* // modals --- out of html normal body/position */}
        </div>
    );
};

export default SpinnerLoader;
