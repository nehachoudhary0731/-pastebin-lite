const { nanoid } = require('nanoid');

const generatePasteId = () => {
    // Generate a 10-character URL-friendly ID
    return nanoid(10);
};

module.exports = { generatePasteId };