import PropTypes from 'prop-types';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import FormHelperText from '@mui/material/FormHelperText';

/**
 * Input Component
 * 
 * Form input field with label, error states, and various types, now powered by MUI TextField.
 * 
 * @param {string} props.label - Input label
 * @param {string} props.type - Input type (text, email, password, number, etc.)
 * @param {string} props.name - Input name
 * @param {string | number} props.value - Input value
 * @param {string} props.placeholder - Placeholder text
 * @param {boolean} props.required - Required field
 * @param {boolean} props.disabled - Disabled state
 * @param {string} props.error - Error message
 * @param {string} props.helpText - Help text below input
 * @param {string} props.prefix - Prefix text/icon (e.g., ₹, @)
 * @param {string} props.suffix - Suffix text/icon
 * @param {function} props.onChange - Change handler
 * @param {string} props.className - Additional CSS classes
 */
function Input({
    label,
    type = 'text',
    name,
    value,
    placeholder,
    required = false,
    disabled = false,
    error,
    helpText,
    prefix,
    suffix,
    onChange,
    className = '',
    ...rest
}) {
    return (
        <TextField
            fullWidth
            id={name}
            name={name}
            label={label}
            type={type}
            value={value}
            placeholder={placeholder}
            required={required}
            disabled={disabled}
            onChange={onChange}
            error={!!error}
            helperText={error || helpText}
            className={className}
            InputProps={{
                startAdornment: prefix ? <InputAdornment position="start">{prefix}</InputAdornment> : null,
                endAdornment: suffix ? <InputAdornment position="end">{suffix}</InputAdornment> : null,
            }}
            {...rest}
        />
    );
}

Input.propTypes = {
    label: PropTypes.string,
    type: PropTypes.string,
    name: PropTypes.string,
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    placeholder: PropTypes.string,
    required: PropTypes.bool,
    disabled: PropTypes.bool,
    error: PropTypes.string,
    helpText: PropTypes.string,
    prefix: PropTypes.string,
    suffix: PropTypes.string,
    onChange: PropTypes.func,
    className: PropTypes.string
};

export default Input;