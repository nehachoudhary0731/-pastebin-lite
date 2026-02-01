class TimeUtils {
    static getCurrentTime(req) {
        // For testing mode with deterministic time
        if (process.env.TEST_MODE === '1' && req.headers['x-test-now-ms']) {
            const testTime = parseInt(req.headers['x-test-now-ms']);
            if (!isNaN(testTime)) {
                return new Date(testTime);
            }
        }
        return new Date();
    }

    static calculateExpiry(ttlSeconds, fromTime = new Date()) {
        if (!ttlSeconds) return null;
        return new Date(fromTime.getTime() + (ttlSeconds * 1000));
    }

    static formatForDisplay(date) {
        if (!date) return null;
        return date.toISOString();
    }
}

module.exports = TimeUtils;