/**
 * Update API URLs for production deployment
 * Run this before deploying to Cloudflare Pages
 */

const fs = require('fs');
const path = require('path');

// Your Render backend URL (update this after deploying to Render)
const BACKEND_URL = 'https://alif-checklist-api.onrender.com';

const files = [
  { file: 'api.js', search: /const API_BASE_URL = ['"`].*?['"`]/g, replace: `const API_BASE_URL = '${BACKEND_URL}/api'` },
  { file: 'auth.js', search: /const API_URL = ['"`].*?['"`]/g, replace: `const API_URL = '${BACKEND_URL}/api/auth'` },
  { file: 'student-dashboard.js', search: /const API_BASE = ['"`].*?['"`]/g, replace: `const API_BASE = '${BACKEND_URL}/api'` },
  { file: 'teacher-dashboard.js', search: /const API_BASE = ['"`].*?['"`]/g, replace: `const API_BASE = '${BACKEND_URL}/api'` },
];

console.log('🔄 Updating API URLs for production...\n');

files.forEach(({ file, search, replace }) => {
  const filePath = path.join(__dirname, file);
  
  if (fs.existsSync(filePath)) {
    let content = fs.readFileSync(filePath, 'utf8');
    
    if (search.test(content)) {
      content = content.replace(search, replace);
      fs.writeFileSync(filePath, content);
      console.log(`✅ Updated ${file}`);
    } else {
      console.log(`⚠️  Pattern not found in ${file} - check manually`);
    }
  } else {
    console.log(`❌ File not found: ${file}`);
  }
});

console.log('\n✅ All API URLs updated!');
console.log(`📡 Backend URL: ${BACKEND_URL}`);
console.log('\n📝 Next steps:');
console.log('1. Review the changes');
console.log('2. Test locally if needed');
console.log('3. Commit and push to deploy');
