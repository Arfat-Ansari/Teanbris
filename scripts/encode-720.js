const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Spec §5.4: ≤720p variants for mobile
const FFMPEG = 'C:\\Users\\ssane\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.1-full_build\\bin\\ffmpeg.exe';
const outDir = path.join('public', 'video-720');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

// Only the largest background loops used on the homepage
const jobs = [
  'TECH SECTION.mp4',
  'PROCESS SECTION.mp4',
  'cta section.mp4',
  'Creative & Media Prompt.mp4'
];

for (const name of jobs) {
  const src = path.join('public', name);
  const dst = path.join(outDir, name.replace(/\.mp4$/i, '-720.mp4'));
  if (!fs.existsSync(src)) {
    console.log('skip missing', name);
    continue;
  }
  if (fs.existsSync(dst) && fs.statSync(dst).size > 1000) {
    console.log('exists', dst);
    continue;
  }
  console.log('encoding', name, '->', dst);
  try {
    execFileSync(FFMPEG, [
      '-y', '-i', src,
      '-vf', "scale='min(1280,iw)':-2",
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28',
      '-an', '-movflags', '+faststart',
      dst
    ], { stdio: 'inherit' });
    console.log('done', fs.statSync(dst).size);
  } catch (e) {
    console.log('ffmpeg failed', name, e.message);
  }
}

// Wire <source media> on homepage section videos
let idx = fs.readFileSync('public/index.html', 'utf8');
const map = {
  'TECH SECTION.mp4': 'video-720/TECH SECTION-720.mp4',
  'PROCESS SECTION.mp4': 'video-720/PROCESS SECTION-720.mp4',
  'cta section.mp4': 'video-720/cta section-720.mp4',
  'Creative & Media Prompt.mp4': 'video-720/Creative & Media Prompt-720.mp4'
};

Object.keys(map).forEach((full) => {
  const low = map[full];
  if (!fs.existsSync(path.join('public', low))) return;
  // Replace single source with dual source (mobile first)
  const oldTag = `<source src="${full}" type="video/mp4">`;
  const newTag = `<source src="${low}" type="video/mp4" media="(max-width: 768px)">\n                    <source src="${full}" type="video/mp4">`;
  if (idx.includes(oldTag) && !idx.includes(low)) {
    idx = idx.split(oldTag).join(newTag);
    console.log('wired mobile source', full);
  }
});
fs.writeFileSync('public/index.html', idx, 'utf8');
console.log('done');
