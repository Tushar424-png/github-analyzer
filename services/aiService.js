const axios = require("axios");

const sleep = (ms) => new Promise(res => setTimeout(res, ms));

// 🔹 Embedding function (Jina)
async function getEmbedding(text, retries = 3) {
    try {
        const res = await axios.post(
            "https://api.jina.ai/v1/embeddings",
            {
                input: text,
                model: "jina-embeddings-v2-base-en"
            },
            {
                headers: {
                    Authorization: `Bearer ${process.env.JINA_API_KEY}`,
                    "Content-Type": "application/json"
                }
            }
        );

        return res.data.data[0].embedding;

    } catch (err) {
        if (retries > 0) {
            console.log("Retrying embedding...");
            await sleep(1000);
            return getEmbedding(text, retries - 1);
        }

        console.error("Embedding Error:", err.response?.data || err.message);
        throw err;
    }
}

// 🔹 Diagram generator (Groq)
async function generateDiagram(context) {
    try {
        // Clean context (remove noise)
        const cleanedContext = context
            .replace(/useState/g, "")
            .replace(/useEffect/g, "")
            .slice(0, 5000);
const prompt = `
You are a senior software architect.

Generate a Mermaid.js diagram.

Rules:
- ONLY return Mermaid code
- NO explanation
- NO text outside code block
- Start with: graph TD
- Max 15 nodes
- Focus on architecture (components, services, pages)

Code:
${cleanedContext}
`;
        const res = await axios.post(
            "https://api.groq.com/openai/v1/chat/completions",
            {
                model: "llama-3.1-8b-instant",
                messages: [
                    {
                        role: "user",
                        content: prompt
                    }
                ],
                temperature: 0.2
            },
            {
                headers: {
                    Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
                    "Content-Type": "application/json"
                }
            }
        );

        return res.data.choices[0].message.content;

    } catch (err) {
        console.error("Diagram Error:", err.response?.data || err.message);
        throw err;
    }
}

module.exports = { getEmbedding, generateDiagram };