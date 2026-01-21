import PropTypes from 'prop-types';
import './Card.css';

/**
 * Card Component
 * 
 * Container component for grouping related content
 */
function Card({
    title,
    subtitle,
    headerAction,
    children,
    footer,
    variant = 'default',
    padding = 'md',
    hover = false,
    className = '',
    ...rest
}) {
    const cardClasses = [
        'card',
        `card-${variant}`,
        `card-padding-${padding}`,
        hover && 'card-hover',
        className
    ].filter(Boolean).join(' ');

    return (
        <div className={cardClasses} {...rest}>
            {(title || subtitle || headerAction) && (
                <div className="card-header">
                    <div className="card-header-content">
                        {title && <h3 className="card-title">{title}</h3>}
                        {subtitle && <p className="card-subtitle">{subtitle}</p>}
                    </div>
                    {headerAction && <div className="card-header-action">{headerAction}</div>}
                </div>
            )}

            <div className="card-body">
                {children}
            </div>

            {footer && (
                <div className="card-footer">
                    {footer}
                </div>
            )}
        </div>
    );
}

Card.propTypes = {
    title: PropTypes.string,
    subtitle: PropTypes.string,
    headerAction: PropTypes.node,
    children: PropTypes.node,
    footer: PropTypes.node,
    variant: PropTypes.oneOf(['default', 'outlined', 'elevated']),
    padding: PropTypes.oneOf(['none', 'sm', 'md', 'lg']),
    hover: PropTypes.bool,
    className: PropTypes.string
};

export default Card;
