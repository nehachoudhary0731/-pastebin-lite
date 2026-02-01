// Client-side JavaScript for Pastebin Lite

document.addEventListener('DOMContentLoaded', function() {
    // Auto-focus on content textarea when creating new paste
    const contentTextarea = document.getElementById('content');
    if (contentTextarea) {
        contentTextarea.focus();
        
        // Show character count
        contentTextarea.addEventListener('input', function() {
            const charCount = this.value.length;
            const counter = document.getElementById('charCount') || createCharCounter();
            counter.textContent = `${charCount} characters`;
            
            if (charCount > 100000) {
                counter.classList.add('text-danger');
            } else {
                counter.classList.remove('text-danger');
            }
        });
        
        function createCharCounter() {
            const counter = document.createElement('div');
            counter.id = 'charCount';
            counter.className = 'form-text text-end';
            contentTextarea.parentNode.appendChild(counter);
            return counter;
        }
    }
    
    // Handle paste creation form submission with better UX
    const pasteForm = document.getElementById('pasteForm');
    if (pasteForm) {
        pasteForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const submitBtn = this.querySelector('button[type="submit"]');
            const originalText = submitBtn.innerHTML;
            
            // Disable button and show loading
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Creating...';
            
            const formData = {
                content: document.getElementById('content').value.trim(),
                ttl_seconds: document.getElementById('ttl_seconds').value || null,
                max_views: document.getElementById('max_views').value || null
            };
            
            // Clean up null values
            if (!formData.ttl_seconds) delete formData.ttl_seconds;
            if (!formData.max_views) delete formData.max_views;
            
            try {
                const response = await fetch('/api/pastes', {
                    method: 'POST',
                    headers: { 
                        'Content-Type': 'application/json',
                        'Accept': 'application/json'
                    },
                    body: JSON.stringify(formData)
                });
                
                const data = await response.json();
                
                if (response.ok) {
                    // Show success result
                    showSuccessResult(data);
                } else {
                    // Show error
                    showError(data.error || data.details || 'Failed to create paste');
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = originalText;
                }
            } catch (error) {
                showError('Network error. Please check your connection.');
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalText;
            }
        });
    }
    
    // Copy URL functionality for success page
    const copyUrlBtn = document.getElementById('copyUrlBtn');
    if (copyUrlBtn) {
        copyUrlBtn.addEventListener('click', function() {
            const urlInput = document.getElementById('pasteUrl');
            urlInput.select();
            document.execCommand('copy');
            
            // Show feedback
            const originalText = this.innerHTML;
            this.innerHTML = '<i class="bi bi-check-circle"></i> Copied!';
            this.classList.remove('btn-outline-secondary');
            this.classList.add('btn-success');
            
            setTimeout(() => {
                this.innerHTML = originalText;
                this.classList.remove('btn-success');
                this.classList.add('btn-outline-secondary');
            }, 2000);
        });
    }
    
    // QR Code generation for paste URLs (optional feature)
    const qrCodeBtn = document.getElementById('qrCodeBtn');
    if (qrCodeBtn) {
        qrCodeBtn.addEventListener('click', function() {
            const pasteUrl = document.getElementById('pasteUrl').value;
            if (pasteUrl) {
                // Simple QR code using Google Charts API
                const qrCodeUrl = `https://chart.googleapis.com/chart?chs=150x150&cht=qr&chl=${encodeURIComponent(pasteUrl)}`;
                
                // Show QR code modal
                const modalHtml = `
                    <div class="modal fade" id="qrModal" tabindex="-1">
                        <div class="modal-dialog modal-dialog-centered">
                            <div class="modal-content">
                                <div class="modal-header">
                                    <h5 class="modal-title">Scan QR Code</h5>
                                    <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                                </div>
                                <div class="modal-body text-center">
                                    <img src="${qrCodeUrl}" alt="QR Code" class="img-fluid mb-3">
                                    <p class="text-muted">Scan to open paste on mobile</p>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
                
                // Remove existing modal if any
                const existingModal = document.getElementById('qrModal');
                if (existingModal) existingModal.remove();
                
                // Add new modal to body
                document.body.insertAdjacentHTML('beforeend', modalHtml);
                
                // Show modal
                const qrModal = new bootstrap.Modal(document.getElementById('qrModal'));
                qrModal.show();
            }
        });
    }
});

// Helper functions
function showSuccessResult(data) {
    const formSection = document.getElementById('pasteForm');
    const resultSection = document.getElementById('result');
    
    if (formSection && resultSection) {
        // Hide form
        formSection.style.display = 'none';
        
        // Show result
        resultSection.style.display = 'block';
        
        // Set URL
        const urlInput = document.getElementById('pasteUrl');
        if (urlInput) {
            urlInput.value = data.url;
        }
        
        // Animate appearance
        resultSection.style.animation = 'fadeIn 0.5s ease-out';
        
        // Auto-copy URL to clipboard (optional)
        setTimeout(() => {
            if (urlInput && confirm('Copy URL to clipboard?')) {
                urlInput.select();
                document.execCommand('copy');
                alert('URL copied to clipboard!');
            }
        }, 500);
    }
}

function showError(message) {
    // Create or show error alert
    let errorAlert = document.querySelector('.alert-danger');
    
    if (!errorAlert) {
        errorAlert = document.createElement('div');
        errorAlert.className = 'alert alert-danger alert-dismissible fade show mt-3';
        errorAlert.innerHTML = `
            <strong>Error!</strong> ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        
        // Insert after form
        const form = document.getElementById('pasteForm');
        if (form) {
            form.parentNode.insertBefore(errorAlert, form.nextSibling);
        }
    } else {
        errorAlert.querySelector('strong').nextSibling.textContent = ` ${message}`;
        errorAlert.classList.remove('d-none');
    }
    
    // Auto-dismiss after 5 seconds
    setTimeout(() => {
        if (errorAlert) {
            const bsAlert = new bootstrap.Alert(errorAlert);
            bsAlert.close();
        }
    }, 5000);
}

// Utility: Format time remaining
function formatTimeRemaining(expiresAt) {
    if (!expiresAt) return 'Never expires';
    
    const now = new Date();
    const expiry = new Date(expiresAt);
    const diffMs = expiry - now;
    
    if (diffMs <= 0) return 'Expired';
    
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffDays > 0) return `${diffDays} day${diffDays !== 1 ? 's' : ''} remaining`;
    if (diffHours > 0) return `${diffHours} hour${diffHours !== 1 ? 's' : ''} remaining`;
    return `${diffMins} minute${diffMins !== 1 ? 's' : ''} remaining`;
}

// Make functions available globally
window.copyContent = function() {
    const pasteElement = document.getElementById('pasteContent');
    if (pasteElement) {
        const text = pasteElement.textContent || pasteElement.innerText;
        
        navigator.clipboard.writeText(text)
            .then(() => {
                alert('Content copied to clipboard!');
            })
            .catch(err => {
                console.error('Failed to copy:', err);
                alert('Failed to copy. Please select and copy manually (Ctrl+C).');
            });
    }
};