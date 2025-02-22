import fs from 'fs';
import ICAL from 'ical.js';

try {
  const content = fs.readFileSync('d:/Resume Projects/MIRROR/sample_data/google_calendar.ics', 'utf-8');
  const jcalData = ICAL.parse(content);
  console.log("Raw parsed jcalData:", JSON.stringify(jcalData, null, 2));
} catch (err) {
  console.error("General error:", err);
}
