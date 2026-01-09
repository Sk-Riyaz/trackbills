/**
 * Filter Utilities - Handles URL parameter-based form element selection
 */

/**
 * Sets the selected attribute on select elements based on URL query parameters
 * @param {Object} paramToSelectorMap - Object mapping URL parameter names to CSS selectors
 * Example: { 'type': '#typeFilter' }
 */
function setSelectFromUrlParams(paramToSelectorMap) {
    const urlParams = new URLSearchParams(window.location.search);

    Object.entries(paramToSelectorMap).forEach(([paramName, selector]) => {
        const paramValue = urlParams.get(paramName);

        if (paramValue) {
            const optionToSelect = document.querySelector(`${selector} option[value="${paramValue}"]`);

            if (optionToSelect) {
                optionToSelect.selected = true;
            }
        }
    });
}

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', function () {
    // Auto-detect data-url-param attributes on select elements
    const selectElements = document.querySelectorAll('select[data-url-param]');

    if (selectElements.length > 0) {
        const paramMap = {};
        selectElements.forEach(select => {
            const paramName = select.getAttribute('data-url-param');
            paramMap[paramName] = `#${select.id}`;
        });

        setSelectFromUrlParams(paramMap);
    }
});
