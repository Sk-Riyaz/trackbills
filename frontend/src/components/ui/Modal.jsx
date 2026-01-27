import { useEffect } from 'react';
import PropTypes from 'prop-types';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import IconButton from '@mui/material/IconButton';
import CloseIcon from '@mui/icons-material/Close';
import { styled } from '@mui/material/styles';

// Styled DialogTitle to include close button
const BootstrapDialogTitle = styled(DialogTitle)(({ theme }) => ({
  margin: 0,
  padding: theme.spacing(2),
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
}));

/**
 * Modal Component
 * 
 * Accessible modal dialog with backdrop and customizable content, now powered by MUI Dialog.
 */
function Modal({
    isOpen,
    onClose,
    title,
    children,
    footer,
    size = 'md', // Mapped to maxWidth prop of MUI Dialog
    showCloseButton = true,
    closeOnBackdrop = true,
    className = '',
    ...rest
}) {
    const maxWidthMapping = {
        'sm': 'xs',
        'md': 'sm',
        'lg': 'md',
        'xl': 'lg',
        'full': 'xl',
    };

    const muiMaxWidth = maxWidthMapping[size] || 'sm';

    return (
        <Dialog
            onClose={onClose}
            open={isOpen}
            maxWidth={muiMaxWidth}
            fullWidth
            disableEscapeKeyDown={!closeOnBackdrop}
            {...rest}
        >
            <BootstrapDialogTitle onClose={onClose}>
                {title}
                {showCloseButton ? (
                    <IconButton
                        aria-label="close"
                        onClick={onClose}
                        sx={{
                            position: 'absolute',
                            right: 8,
                            top: 8,
                            color: (theme) => theme.palette.grey[500],
                        }}
                    >
                        <CloseIcon />
                    </IconButton>
                ) : null}
            </BootstrapDialogTitle>
            <DialogContent dividers>{children}</DialogContent>
            {footer && <DialogActions>{footer}</DialogActions>}
        </Dialog>
    );
}

Modal.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    title: PropTypes.string,
    children: PropTypes.node,
    footer: PropTypes.node,
    size: PropTypes.oneOf(['sm', 'md', 'lg', 'xl', 'full']),
    showCloseButton: PropTypes.bool,
    closeOnBackdrop: PropTypes.bool,
    className: PropTypes.string
};

export default Modal;