const chunkText = (text, size = 1000) => {
    const chunks = [];

    // Split by functions / blocks (better context)
    const parts = text.split(/\n(?=function|\bconst\b|\blet\b|\bclass\b|\bexport\b)/);

    let currentChunk = "";

    for (let part of parts) {
        if ((currentChunk + part).length > size) {
            chunks.push(currentChunk);
            currentChunk = part;
        } else {
            currentChunk += "\n" + part;
        }
    }

    if (currentChunk) {
        chunks.push(currentChunk);
    }

    return chunks;
};

module.exports = { chunkText };