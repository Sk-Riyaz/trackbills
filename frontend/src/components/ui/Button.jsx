import PropTypes from 'prop-types';
import MuiButton from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import { styled } from '@mui/material/styles';

// Custom styles for specific button variants, if needed
const CustomButton = styled(MuiButton)(({ theme, ownerState }) => ({
  // Example of custom styles for a 'ghost' variant if you decide to keep it
  // For a full MUI adoption, it's recommended to map all custom variants to MUI's color/variant system
  ...(ownerState.variant === 'ghost' && {
    backgroundColor: 'transparent',
    color: theme.palette.text.primary,
    boxShadow: 'none',
    '&:hover': {
      backgroundColor: theme.palette.action.hover,
      boxShadow: 'none',
    },
  }),
  ...(ownerState.variant === 'link' && {
    backgroundColor: 'transparent',
    color: theme.palette.primary.main,
    boxShadow: 'none',
    textTransform: 'none',
    '&:hover': {
      backgroundColor: 'transparent',
      textDecoration: 'underline',
    },
  }),
}));

/**
 * Button Component
 * 
 * A versatile button component with multiple variants and sizes, now powered by MUI.
 * 
 * @param {Object} props
 * @param {'primary'|'secondary'|'success'|'warning'|'danger'|'info'|'ghost'|'link'} props.variant - Button style variant (mapped to MUI colors or custom)
 * @param {'small'|'medium'|'large'} props.size - Button size (mapped to MUI sizes)
 * @param {boolean} props.disabled - Disabled state
 * @param {boolean} props.loading - Loading state (custom implementation)
 * @param {boolean} props.fullWidth - Full width button
 * @param {React.ReactNode} props.startIcon - Icon to display at the start (MUI equivalent of iconPosition='left')
 * @param {React.ReactNode} props.endIcon - Icon to display at the end (MUI equivalent of iconPosition='right')
 * @param {function} props.onClick - Click handler
 * @param {'button'|'submit'|'reset'} props.type - Button type
 * @param {string} props.className - Additional CSS classes
 * @param {React.ReactNode} props.children - Button content
 */
function Button({
    variant = 'primary',
    size = 'medium',
    disabled = false,
    loading = false,
    fullWidth = false,
    icon,
    iconPosition = 'left', // Keep for backward compatibility if needed, but prefer startIcon/endIcon
    onClick,
    type = 'button',
    className = '',
    children,
    startIcon,
    endIcon,
    ...rest
}) {
    // Map custom variants to MUI colors
    const muiColor = variant === 'ghost' || variant === 'link' ? 'inherit' : variant;
    const muiVariant = variant === 'ghost' || variant === 'link' ? 'text' : 'contained';

    // Determine the icon to render based on loading state or provided icon prop
    const renderStartIcon = loading ? <CircularProgress color="inherit" size={20} /> : (startIcon || (iconPosition === 'left' ? icon : null));
    const renderEndIcon = (!loading && endIcon) ? endIcon : ((!loading && iconPosition === 'right') ? icon : null);

    return (
        <CustomButton
            variant={muiVariant}
            color={muiColor}
            size={size}
            disabled={disabled || loading}
            onClick={onClick}
            type={type}
            fullWidth={fullWidth}
            className={className}
            startIcon={renderStartIcon}
            endIcon={renderEndIcon}
            ownerState={{ variant }} // Pass custom variant for styled component
            {...rest}
        >
            {children}
        </CustomButton>
    );
}

Button.propTypes = {
    variant: PropTypes.oneOf(['primary', 'secondary', 'success', 'warning', 'danger', 'info', 'ghost', 'link']),
    size: PropTypes.oneOf(['small', 'medium', 'large']),
    disabled: PropTypes.bool,
    loading: PropTypes.bool,
    fullWidth: PropTypes.bool,
    icon: PropTypes.string, // Deprecated, prefer startIcon/endIcon
    iconPosition: PropTypes.oneOf(['left', 'right']), // Deprecated, prefer startIcon/endIcon
    onClick: PropTypes.func,
    type: PropTypes.oneOf(['button', 'submit', 'reset']),
    className: PropTypes.string,
    children: PropTypes.node,
    startIcon: PropTypes.node,
    endIcon: PropTypes.node,
};

export default Button;