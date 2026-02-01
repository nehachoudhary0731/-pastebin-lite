const db = require('../../config/database');
const { generatePasteId } = require('../../utils/idGenerator');
const TimeUtils = require('../../utils/timeUtils');

class PasteModel {
    async createPaste({ content, ttl_seconds, max_views }, req) {
        const id = generatePasteId();
        const now = TimeUtils.getCurrentTime(req);
        const expires_at = ttl_seconds 
            ? TimeUtils.calculateExpiry(ttl_seconds, now)
            : null;

        const query = `
            INSERT INTO pastes (id, content, expires_at, max_views, created_at)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING id, content, expires_at, max_views, created_at;
        `;

        const result = await db.query(query, [
            id, 
            content, 
            expires_at, 
            max_views || null, 
            now
        ]);

        return result.rows[0];
    }

    async getPasteById(id, req) {
        // Use transaction for atomic read-and-increment
        return await db.transaction(async (client) => {
            // Get paste with FOR UPDATE lock to prevent race conditions
            const getQuery = `
                SELECT * FROM pastes 
                WHERE id = $1 AND is_active = true
                FOR UPDATE;
            `;
            
            const result = await client.query(getQuery, [id]);
            
            if (result.rows.length === 0) {
                return null;
            }

            const paste = result.rows[0];
            const now = TimeUtils.getCurrentTime(req);

            // Check TTL expiration
            if (paste.expires_at && now > paste.expires_at) {
                await this.deactivatePaste(id, client);
                return null;
            }

            // Check view limit
            if (paste.max_views && paste.view_count >= paste.max_views) {
                await this.deactivatePaste(id, client);
                return null;
            }

            // Increment view count
            const updateQuery = `
                UPDATE pastes 
                SET view_count = view_count + 1
                WHERE id = $1
                RETURNING view_count;
            `;
            
            const updateResult = await client.query(updateQuery, [id]);
            
            // Double-check after increment
            if (paste.max_views && updateResult.rows[0].view_count > paste.max_views) {
                await this.deactivatePaste(id, client);
                return null;
            }

            return {
                ...paste,
                view_count: updateResult.rows[0].view_count
            };
        });
    }

    async deactivatePaste(id, client = db) {
        const query = `UPDATE pastes SET is_active = false WHERE id = $1`;
        await client.query(query, [id]);
    }

    async healthCheck() {
        try {
            await db.query('SELECT 1');
            return true;
        } catch (error) {
            return false;
        }
    }
}

module.exports = new PasteModel();