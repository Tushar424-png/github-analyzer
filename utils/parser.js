const fs = require('fs');
const path = require('path');

// ✅ Add .java support
const VALID_EXTENSIONS = ['.js', '.jsx', '.ts', '.tsx', '.java'];

// 🔥 Extract Imports (JS + Java)
const extractImports = (content, ext) => {
    const imports = [];

    // ✅ JS / TS imports
    if (ext === '.js' || ext === '.jsx' || ext === '.ts' || ext === '.tsx') {
        const regex = /import\s+.*?\s+from\s+['"](.*?)['"]/g;

        let match;
        while ((match = regex.exec(content)) !== null) {
            imports.push(match[1]);
        }
    }

    // ✅ JAVA imports
    if (ext === '.java') {
        const regex = /import\s+([\w\.]+);/g;

        let match;
        while ((match = regex.exec(content)) !== null) {
            imports.push(match[1]);
        }
    }

    return imports;
};

// 🔥 Recursively get files
const getFiles = (dir, files = []) => {
    const items = fs.readdirSync(dir);

    for (let item of items) {
        const full = path.join(dir, item);

        // 🚫 Ignore heavy/unnecessary folders
        if (
            item === 'node_modules' ||
            item === '.git' ||
            item === 'dist' ||
            item === 'build' ||
            item === 'target' ||      // ✅ Java build folder
            item === '.idea' ||
            item === '.vscode'
        ) continue;

        const stat = fs.statSync(full);

        if (stat.isDirectory()) {
            getFiles(full, files);
        } else {
            const ext = path.extname(full);

            if (VALID_EXTENSIONS.includes(ext) && stat.size < 80000) {
                files.push(full);
            }
        }
    }

    return files;
};

// 🔥 Read files + detect imports
const readFiles = (files) => {
    return files.map(f => {
        const content = fs.readFileSync(f, 'utf-8');
        const ext = path.extname(f);

        return {
            file: path.basename(f),
            imports: extractImports(content, ext)
        };
    });
};

module.exports = { getFiles, readFiles };