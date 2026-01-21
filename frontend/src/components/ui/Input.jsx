import PropTypes from 'prop-types';
import './Input.css';

/**
 * Input Component
 * 
 * Form input field with label, error states, and various types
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
    const inputClasses = [
        'input-field',
        error && 'input-error',
        prefix && 'has-prefix',
        suffix && 'has-suffix',
        className
    ].filter(Boolean).join(' ');

    return (
        <div className="input-wrapper">
            {label && (
                <label className="input-label" htmlFor={name}>
                    {label}
                    {required && <span className="input-required">*</span>}
                </label>
            )}

            <div className="input-container">
                {prefix && <span className="input-prefix">{prefix}</span>}

                <input
                    id={name}
                    name={name}
                    type={type}
                    value={value}
                    placeholder={placeholder}
                    required={required}
                    disabled={disabled}
                    onChange={onChange}
                    className={inputClasses}
                    {...rest}
                />

                {suffix && <span className="input-suffix">{suffix}</span>}
            </div>

            {error && <span className="input-error-text">{error}</span>}
            {helpText && !error && <span className="input-help-text">{helpText}</span>}
        </div>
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
