import PropTypes from 'prop-types';
import './Select.css';

/**
 * Select Component
 * 
 * Dropdown select field with label and error states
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
    const selectClasses = [
        'select-field',
        error && 'select-error',
        className
    ].filter(Boolean).join(' ');

    return (
        <div className="select-wrapper">
            {label && (
                <label className="select-label" htmlFor={name}>
                    {label}
                    {required && <span className="select-required">*</span>}
                </label>
            )}

            <div className="select-container">
                <select
                    id={name}
                    name={name}
                    value={value}
                    required={required}
                    disabled={disabled}
                    onChange={onChange}
                    className={selectClasses}
                    {...rest}
                >
                    {placeholder && <option value="">{placeholder}</option>}
                    {options.map((option) => (
                        <option
                            key={option.value}
                            value={option.value}
                            disabled={option.disabled}
                        >
                            {option.label}
                        </option>
                    ))}
                </select>
                <span className="select-arrow">▼</span>
            </div>

            {error && <span className="select-error-text">{error}</span>}
            {helpText && !error && <span className="select-help-text">{helpText}</span>}
        </div>
    );
}

Select.propTypes = {
    label: PropTypes.string,
    name: PropTypes.string,
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    options: PropTypes.arrayOf(PropTypes.shape({
        value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
        label: PropTypes.string.isRequired,
        disabled: PropTypes.bool
    })),
    placeholder: PropTypes.string,
    required: PropTypes.bool,
    disabled: PropTypes.bool,
    error: PropTypes.string,
    helpText: PropTypes.string,
    onChange: PropTypes.func,
    className: PropTypes.string
};

export default Select;
