const fs = require('fs');
const path = require('path');

const accFolders = ['vendor', 'individual', 'company'];

accFolders.forEach(folder => {
    // 1. Fix projects.html for the joining bug
    const projectsPath = path.join(__dirname, 'public', 'account', folder, 'projects.html');
    if (fs.existsSync(projectsPath)) {
        let pContent = fs.readFileSync(projectsPath, 'utf8');
        let pModified = false;

        // The modal is trying to insert custom fields before notesGroup, but uses the wrong class
        if (pContent.includes("closest('.join-form-group')")) {
            pContent = pContent.replace(/closest\('\.join-form-group'\)/g, "closest('.vendor-form-group')");
            pModified = true;
        }

        if (pModified) {
            fs.writeFileSync(projectsPath, pContent, 'utf8');
            console.log(`Updated Join logic in ${folder}/projects.html`);
        }
    }

    // 2. Fix messages.html for file uploading (set metadata)
    const messagesPath = path.join(__dirname, 'public', 'account', folder, 'messages.html');
    if (fs.existsSync(messagesPath)) {
        let mContent = fs.readFileSync(messagesPath, 'utf8');
        let mModified = false;

        if (mContent.includes('await uploadBytes(storageRef, file);')) {
            mContent = mContent.replace(
                /await uploadBytes\(storageRef, file\);/g,
                "await uploadBytes(storageRef, file, { contentType: file.type });"
            );
            mModified = true;
        }

        if (mModified) {
            fs.writeFileSync(messagesPath, mContent, 'utf8');
            console.log(`Updated Metadata logic in ${folder}/messages.html`);
        }
    }
});

console.log('Done applying master fixes.');
