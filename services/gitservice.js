const git = require('simple-git');
const path = require('path');
const fs = require('fs-extra');

const cloneRepo = async (repoUrl) => {
    const dir = path.join(__dirname, '../temp/repo');

    if (fs.existsSync(dir)) {
        await fs.remove(dir);
    }

    await git().clone(repoUrl, dir);

    return dir;
};

module.exports = { cloneRepo };