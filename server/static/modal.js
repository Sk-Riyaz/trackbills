// Common Modal Functions

function openDeleteModal(itemId, itemName, deleteUrl, warningMessage) {
    const modal = document.getElementById('deleteModal');
    const form = document.getElementById('deleteForm');
    const warningSpan = document.getElementById('deleteWarningMessage');

    // Set the warning message (default if not provided)
    if (warningMessage) {
        warningSpan.innerHTML = warningMessage;
    } else {
        warningSpan.textContent = `Are you sure you want to delete "${itemName}"? This action cannot be undone.`;
    }

    // Set the form action to the delete URL
    form.action = deleteUrl;

    // Show the modal
    modal.style.display = 'flex';
    modal.classList.add('active');
}

function closeDeleteModal() {
    const modal = document.getElementById('deleteModal');
    modal.style.display = 'none';
    modal.classList.remove('active');
}

// Wait for DOM to be ready
document.addEventListener('DOMContentLoaded', function () {
    const deleteModal = document.getElementById('deleteModal');

    if (deleteModal) {
        // Close modal when clicking outside
        deleteModal.addEventListener('click', function (e) {
            if (e.target === this) {
                closeDeleteModal();
            }
        });

        // Close modal on ESC key
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') {
                closeDeleteModal();
            }
        });
    }
});
