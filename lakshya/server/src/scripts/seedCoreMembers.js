import 'dotenv/config';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const xlsx = require('xlsx');

import fs from 'fs';

const XLSX_PATH = 'C:/Users/Aakanksha/Downloads/Core Members Details (Responses).xlsx';

async function seed() {
  // Read Excel
  const wb = xlsx.readFile(XLSX_PATH);
  const ws = wb.Sheets[wb.SheetNames[0]];
  const data = xlsx.utils.sheet_to_json(ws);
  console.log(`📄 Found ${data.length} rows in Excel`);

  // Helper: convert Google Drive share link → direct embed URL
  function convertDriveUrl(raw) {
    if (!raw) return '';
    // https://drive.google.com/open?id=FILEID
    // https://drive.google.com/file/d/FILEID/view
    const match = raw.match(/\/d\/([a-zA-Z0-9_-]+)/) || raw.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (match) {
      return `https://drive.google.com/uc?export=view&id=${match[1]}`;
    }
    return raw;
  }

  const members = data
    .filter(row => row['Full Name'] && row['Work Email'])  // skip blank rows
    .map(row => ({
      _id:          (row['Work Email'] || '').trim().toLowerCase(),
      name:         (row['Full Name'] || '').trim(),
      email:        (row['Work Email'] || '').trim().toLowerCase(),
      team:         (row['Select your team'] || '').trim(),
      profileImage: convertDriveUrl((row['Your Profile Image'] || '').trim()),
      linkedin:     (row['LinkedIn Profile link'] || '').trim(),
      github:       (row['Github Profile Link'] || '').trim(),
      instagram:    (row['Instagram Profile Link'] || '').trim(),
    }));

  console.log('\n📋 Members to import:');
  members.forEach((m, i) => console.log(`  ${i + 1}. ${m.name}  [${m.team}]  img: ${m.profileImage ? '✓' : '✗'}`));

  const CORE_TEAM_PATH = new URL('../config/coreTeam.json', import.meta.url);
  fs.writeFileSync(CORE_TEAM_PATH, JSON.stringify(members, null, 2) + '\n', 'utf-8');
  console.log(`\n✅ Wrote ${members.length} core members to src/config/coreTeam.json`);

  // Show summary grouped by team
  const byTeam = members.reduce((acc, m) => {
    acc[m.team] = (acc[m.team] || 0) + 1;
    return acc;
  }, {});
  console.log('\n📊 By team:');
  Object.entries(byTeam).forEach(([team, count]) => console.log(`  ${team}: ${count}`));
  console.log('\nDone!');
}

seed().catch(err => {
  console.error('❌ Seed failed:', err.message);
  process.exit(1);
});
