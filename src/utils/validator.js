class Validator {
    static validatePasteCreation(data) {
        const errors = [];

        // Validate content
        if (!data.content || typeof data.content !== 'string' || data.content.trim().length === 0) {
            errors.push('content is required and must be a non-empty string');
        }

        // Validate ttl_seconds
        if (data.ttl_seconds !== undefined && data.ttl_seconds !== null) {
            const ttl = parseInt(data.ttl_seconds);
            if (isNaN(ttl) || ttl < 1) {
                errors.push('ttl_seconds must be an integer >= 1');
            }
        }

        // Validate max_views
        if (data.max_views !== undefined && data.max_views !== null) {
            const views = parseInt(data.max_views);
            if (isNaN(views) || views < 1) {
                errors.push('max_views must be an integer >= 1');
            }
        }

        // Validate content length (optional limit)
        if (data.content && data.content.length > 100000) {
            errors.push('content is too long (max 100,000 characters)');
        }

        return errors;
    }

    static sanitizeContent(content) {
        // Basic HTML escaping for XSS prevention
        return content
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }
}

module.exports = Validator;