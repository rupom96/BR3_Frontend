import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Button,
  useMediaQuery,
  Box
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { Close } from '@mui/icons-material';



const PageModal = ({
  open,
  onClose,
  title,
  children,
  actions
}) => {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));

  return (
    <Dialog
        open={open}
        onClose={onClose}
        fullScreen={fullScreen}
        keepMounted
        maxWidth={false}
        disableEnforceFocus      // 🔑 let inner dialogs focus
        disableScrollLock
        disableRestoreFocus
        slotProps={{
            root: { sx: { zIndex: 0 } },    // 🔑 stack outer below default (1300)
            backdrop: { sx: { zIndex: 0 } },
        }}
        // Optionally also:
        // disablePortal
        PaperProps={{
            sx: {
            width: { xs: '100%', sm: '95vw', md: '90vw' },
            height: { xs: '100%', sm: '95vh', md: '90vh' },
            m: { xs: 0, sm: 2 },
            borderRadius: { xs: 0, sm: 3 },
            overflow: 'hidden',
            },
        }}
    >
      <DialogTitle
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 2,
          bgcolor: 'background.paper',
          pr: 6,
        }}
      >
        {title}
        <IconButton
          aria-label="close"
          onClick={onClose}
          sx={{ position: 'absolute', right: 8, top: 8 }}
        >
          <Close />
        </IconButton>
      </DialogTitle>

      <DialogContent
        dividers
        sx={{
          p: 0,
          height: '100%',
          overflow: 'auto',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <Box sx={{ flex: 1, minHeight: 0 }}>{children}</Box>
      </DialogContent>

      {actions && (
        <DialogActions
          sx={{
            position: 'sticky',
            bottom: 0,
            zIndex: 2,
            bgcolor: 'background.paper',
          }}
        >
          {actions}
        </DialogActions>
      )}
    </Dialog>
  );
};

export default PageModal;