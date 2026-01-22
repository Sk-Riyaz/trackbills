import PropTypes from 'prop-types';
import MuiCard from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import CardActions from '@mui/material/CardActions';

/**
 * Card Component
 * 
 * Container component for grouping related content, now powered by MUI Card.
 */
function Card({
    title,
    subtitle,
    headerAction,
    children,
    footer,
    variant = 'elevation', // MUI default is 'elevation', also supports 'outlined'
    padding = 'md',
    hover = false,
    className = '',
    ...rest
}) {
    let muiVariant = variant;
    if (variant === 'default') {
        muiVariant = 'elevation'; // Map custom 'default' to MUI 'elevation'
    }

    const contentPaddingMap = {
        'none': 0,
        'sm': 1,
        'md': 2,
        'lg': 3,
    };
    const muiPadding = contentPaddingMap[padding] !== undefined ? contentPaddingMap[padding] : 2; // Default to MUI's default padding

    return (
        <MuiCard
            variant={muiVariant}
            raised={hover} // Use raised prop for hover effect
            className={className}
            {...rest}
        >
            {(title || subtitle || headerAction) && (
                <CardHeader
                    title={title}
                    subheader={subtitle}
                    action={headerAction}
                />
            )}
            <CardContent sx={{ padding: (theme) => theme.spacing(muiPadding) }}>
                {children}
            </CardContent>
            {footer && <CardActions>{footer}</CardActions>}
        </MuiCard>
    );
}

Card.propTypes = {
    title: PropTypes.node,
    subtitle: PropTypes.node,
    headerAction: PropTypes.node,
    children: PropTypes.node,
    footer: PropTypes.node,
    variant: PropTypes.oneOf(['default', 'outlined', 'elevated']),
    padding: PropTypes.oneOf(['none', 'sm', 'md', 'lg']),
    hover: PropTypes.bool,
    className: PropTypes.string
};

export default Card;