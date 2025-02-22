const patterns = [
  /\[?\d{1,4}[/-]\d{1,2}[/-]\d{1,4}/,
  /(\d{1,4}[/-]\d{1,2}[/-]\d{1,4}).*?( - |\] )/
];

const sampleLine = "18/05/2026, 12:00 - Me: Hey there!";
const iosLine = "[18/05/2026, 12:00:35] Me: Hey there!";

patterns.forEach((pattern, index) => {
  console.log(`Pattern ${index}: ${pattern.toString()}`);
  console.log("  matches sampleLine:", pattern.test(sampleLine));
  console.log("  matches iosLine:", pattern.test(iosLine));
});
