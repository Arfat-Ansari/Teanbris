const fs = require('fs');
const path = require('path');

const base = 'c:/Users/Ahad/Documents/Teanbris Studio-20260120T095014Z-1-001/Teanbris Studio/public/account';
const dirs = ['vendor', 'company', 'individual'];
const files = ['projects.html', 'my-projects.html', 'submit-work.html', 'messages.html', 'profile.html'];

dirs.forEach(dir => {
    files.forEach(filename => {
        const file = path.join(base, dir, filename);
        if (!fs.existsSync(file)) return;
        
        let content = fs.readFileSync(file, 'utf8');
        
        // Add classes
        ['projects.html', 'my-projects.html', 'submit-work.html', 'messages.html', 'profile.html'].forEach(link => {
            content = content.replace(
                new RegExp(`<a href="${link}" class="vendor-nav-link">`, 'g'),
                `<a href="${link}" class="vendor-nav-link participant-only">`
            );
        });

        // Add admin link
        if (!content.includes('Admin Info')) {
            content = content.replace(
                /<div class="vendor-nav-user">/g, 
                '<a href="../../admin.html" class="vendor-nav-link admin-only" style="display:none; color:#f472b6;">Admin Info</a>\n                <div class="vendor-nav-user">'
            );
        }

        // Add admin JS logic
        if (!content.includes('const isAdmin = user.email')) {
            const authStr = "const user = await requireAuth('../../auth.html');";
            const authStrFallback = "const user = await requireAuth();";

            const adminLogic = `
            const isAdmin = user.email === 'official@teanbrisstudio.in' || user.email === 'official@teanbrisstudio.in';
            if (isAdmin) {
                document.querySelectorAll('.participant-only').forEach(el => el.style.display = 'none');
                document.querySelectorAll('.admin-only').forEach(el => el.style.display = 'inline-flex');
            }`;
            
            if (content.includes(authStr)) {
                content = content.replace(authStr, authStr + "\n" + adminLogic);
            } else if (content.includes(authStrFallback)) {
                content = content.replace(authStrFallback, authStrFallback + "\n" + adminLogic);
            } else if (content.includes("await requireAuth('../../auth.html');")) {
                // some times they don't assign to user? that would be weird, they do: const user = await
                content = content.replace("await requireAuth('../../auth.html');", "await requireAuth('../../auth.html');\n" + adminLogic.replace('user.email', 'getCurrentUser().email'));
            }
        }

        fs.writeFileSync(file, content);
        console.log('Updated', file);
    });
});
