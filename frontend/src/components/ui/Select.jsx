import PropTypes from 'prop-types';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import MuiSelect from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import FormHelperText from '@mui/material/FormHelperText';

/**
 * Select Component
 * 
 * Dropdown select field with label and error states, now powered by MUI Select.
 */
function Select({
    label,
    name,
    value,
    options = [],
    placeholder = 'Select an option',
    required = false,
    disabled = false,
    error,
    helpText,
    onChange,
    className = '',
    ...rest
}) {
    const hasError = !!error;

    return (
        <FormControl fullWidth variant="outlined" className={className} error={hasError} required={required} disabled={disabled}>
            {label && <InputLabel id={`${name}-label`}>{label}</InputLabel>}
            <MuiSelect
                labelId={`${name}-label`}
                id={name}
                name={name}
                value={value}
                onChange={onChange}
                label={label} // TextField needs label prop directly for its internal label management
                {...rest}
            >
                {placeholder && <MenuItem value=""><em>{placeholder}</em></MenuItem>}
                {options.map((option) => (
                    <MenuItem
                        key={option.value}
                        value={option.value}
                        disabled={option.disabled}
                    >
                        {option.label}
                    </MenuItem>
                ))}
            </MuiSelect>
            {hasError && <FormHelperText>{error}</FormHelperText>}
            {!hasError && helpText && <FormHelperText>{helpText}</FormHelperText>}
        </FormControl>
    );
}

Select.propTypes = {
    label: PropTypes.string,
    name: PropTypes.string,
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number, PropTypes.array]), // Added array for multiple select
    options: PropTypes.arrayOf(PropTypes.shape({
        value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
        label: PropTypes.string.isRequired,
        disabled: PropTypes.bool
    })).isRequired,
    placeholder: PropTypes.string,
    required: PropTypes.bool,
    disabled: PropTypes.bool,
    error: PropTypes.string,
    helpText: PropTypes.string,
    onChange: PropTypes.func.isRequired,
    className: PropTypes.string
};

export default Select;