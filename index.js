require('dotenv').config();

const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');

const { getEmbedding, generateDiagram } = require('./services/aiService');
const { supabase } = require('./services/supabaseClient');
const { cloneRepo } = require('./services/gitService');
const { getFiles, readFiles } = require('./utils/parser');

const app = express();

app.use(cors());
app.use(express.json());

/* ===============================
   🔐 JWT VERIFY MIDDLEWARE
================================= */
const verifyUser = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader) {
            return res.status(401).json({ error: "No token provided" });
        }

        const token = authHeader.split(" ")[1];

        const decoded = jwt.decode(token);

        if (!decoded) {
            return res.status(401).json({ error: "Invalid token" });
        }

        req.user = decoded; // ✅ attach user
        next();

    } catch (err) {
        return res.status(401).json({ error: "Auth failed" });
    }
};


/* ===============================
   🚀 ANALYZE REPO API
================================= */
app.post('/analyze', verifyUser, async (req, res) => {
    try {
        const { repoUrl } = req.body;

        if (!repoUrl) {
            return res.status(400).json({ error: "repoUrl is required" });
        }

        const userId = req.user.sub; // ✅ REAL USER

        console.log("Cloning repo...");
        const dir = await cloneRepo(repoUrl);

        console.log("Reading files...");
        const files = getFiles(dir);
        const fileData = readFiles(files);

        console.log("Building architecture context...");

        let contextData = fileData.map(f => {
            const cleanImports = f.imports.filter(i =>
                !i.includes("react") &&
                !i.includes("axios") &&
                !i.includes("node_modules")
            );

            return `${f.file} imports: ${cleanImports.join(", ")}`;
        });

        const context = contextData.join("\n").slice(0, 3000);

        console.log("Generating embeddings...");
        const embedding = await getEmbedding(context);

        await supabase.from('code_embeddings').delete().neq('id', '');

        await supabase.from('code_embeddings').insert({
            content: context,
            embedding: embedding
        });

        console.log("Generating diagram...");
        const diagram = await generateDiagram(context);

        /* ===============================
           💾 SAVE PROJECT
        ================================= */
        const { error: saveError } = await supabase.from("projects").insert({
            user_id: userId,
            repo_url: repoUrl,
            diagram: diagram,
            title: repoUrl.split('/').pop()
        });

        if (saveError) {
            console.error("❌ Save Error:", saveError);
        }

        res.json({ diagram });

    } catch (err) {
        console.error("ERROR:", err.response?.data || err.message);
        res.status(500).json({ error: "Something went wrong" });
    }
});


/* ===============================
   📊 GET USER PROJECTS ONLY
================================= */
app.get('/projects', verifyUser, async (req, res) => {
    try {
        const userId = req.user.sub;

        const { data, error } = await supabase
            .from('projects')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false });

        if (error) throw error;

        res.json(data);

    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: "Failed to fetch projects" });
    }
});


/* ===============================
   🔗 GET SINGLE PROJECT
================================= */
app.get('/project/:id', verifyUser, async (req, res) => {
    try {
        const userId = req.user.sub;

        const { data, error } = await supabase
            .from('projects')
            .select('*')
            .eq('id', req.params.id)
            .eq('user_id', userId) // ✅ secure
            .single();

        if (error) throw error;

        res.json(data);

    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: "Project not found" });
    }
});


/* ===============================
   🗑️ DELETE PROJECT (SECURE)
================================= */
app.delete('/project/:id', verifyUser, async (req, res) => {
    try {
        const userId = req.user.sub;

        const { error } = await supabase
            .from('projects')
            .delete()
            .eq('id', req.params.id)
            .eq('user_id', userId);

        if (error) throw error;

        res.json({ message: "Deleted successfully" });

    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: "Delete failed" });
    }
});


/* ===============================
   ❤️ HEALTH CHECK
================================= */
app.get('/', (req, res) => {
    res.send("API is running 🚀");
});


/* ===============================
   🚀 SERVER START
================================= */
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});