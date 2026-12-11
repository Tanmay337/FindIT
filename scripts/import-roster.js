require('dotenv').config();
const fs = require('fs');
const path = require('path');
const db = require('../lib/db');
const { ensureExtendedSchema } = require('../lib/api-utils');

function parseCsvLine(line) {
  const values = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      values.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  values.push(current.trim());
  return values;
}

async function run() {
  const inputArg = process.argv[2];
  const csvPath = inputArg
    ? path.resolve(process.cwd(), inputArg)
    : path.resolve(__dirname, '../data/student_roster.csv');

  if (!fs.existsSync(csvPath)) {
    console.error(`Roster file not found: ${csvPath}`);
    process.exit(1);
  }

  const raw = fs.readFileSync(csvPath, 'utf8');
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    console.error('Roster CSV must include a header row and at least one student row.');
    process.exit(1);
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, '_'));
  const nameIdx = headers.findIndex((h) => h === 'name' || h === 'student_name');
  const idIdx = headers.findIndex((h) => h === 'student_id' || h === 'mains_id');
  const deptIdx = headers.findIndex((h) => h === 'department');

  if (nameIdx === -1 || idIdx === -1) {
    console.error('CSV header must include name (or student_name) and student_id (or mains_id).');
    process.exit(1);
  }

  await ensureExtendedSchema(db);

  let imported = 0;
  for (let i = 1; i < lines.length; i += 1) {
    const cols = parseCsvLine(lines[i]);
    const name = (cols[nameIdx] || '').trim();
    const studentId = (cols[idIdx] || '').trim().toUpperCase();
    const department = deptIdx !== -1 ? (cols[deptIdx] || '').trim() : '';

    if (!name || !studentId) continue;

    await db.query(
      `INSERT INTO student_roster (student_id, name, department)
       VALUES ($1, $2, $3)
       ON CONFLICT (student_id)
       DO UPDATE SET name = EXCLUDED.name,
                     department = CASE WHEN EXCLUDED.department <> '' THEN EXCLUDED.department ELSE student_roster.department END`,
      [studentId, name, department]
    );
    imported += 1;
  }

  console.log(`Imported ${imported} student roster entries from ${csvPath}.`);
  const pool = db.getPool ? db.getPool() : null;
  if (pool) await pool.end();
}

run().catch((err) => {
  console.error('Roster import failed:', err.message);
  process.exit(1);
});
