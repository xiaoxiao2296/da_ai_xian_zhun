// 批量压缩 public/ 下的图片资源，压缩后原地覆盖同名文件（不改变扩展名，引用不受影响）。
// 运行：node scripts/compressImages.mjs   （需先 npm install --no-save sharp）
//
// 关键设计：sharp 在 Windows 上读取源文件后会一直持有其句柄，导致"压缩完成后删除/覆盖该源文件"EPERM。
// 因此把流程拆成两个独立 Node 进程：
//  ① 当前进程：sharp 把每张图压缩输出到同名 `*.tmp.<ext>`，绝不触碰原文件；
//  ② 子进程（execFileSync 重新拉起 node，未加载 sharp、从未读过原文件）：删除原文件 → 把 tmp 重命名为原文件。
// 子进程退出后不持有任何句柄，可安全替换。
//
// 参数（按目录）：
//   - cards/       卡面立绘：实际显示很小（卡面宽 124px），悬停会放大，用 640px 宽足够
//   - backgrounds/ 全屏背景：目标宽 1920px 覆盖 1080p（及 2x 缩放接近）
//   - portraits/   主角立绘：保持 png 格式，压缩尺寸与通道
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const pub = path.join(root, 'public');

// 各目录压缩规则：{ dir, width, quality, format }
const JOBS = [
  { dir: 'cards',        width: 640,  quality: 78, format: 'webp' },
  { dir: 'backgrounds',  width: 1920, quality: 72, format: 'webp' },
  { dir: 'portraits',    width: 900,  quality: 80, format: 'png'  },
];

// 阶段②：在全新子进程里替换文件（此进程不加载 sharp，不持有任何源文件句柄）
function replaceInChild() {
  const replacements = [];
  for (const job of JOBS) {
    const dir = path.join(pub, job.dir);
    if (!fs.existsSync(dir)) continue;
    const ext = job.format === 'png' ? 'png' : 'webp';
    const tmpSuffix = `.tmp.${ext}`;
    for (const f of fs.readdirSync(dir)) {
      if (!f.endsWith(tmpSuffix)) continue;
      const tmp = path.join(dir, f);
      const orig = tmp.slice(0, -tmpSuffix.length);
      if (!fs.existsSync(orig)) continue;
      replacements.push({ tmp, orig, before: fs.statSync(orig).size, after: fs.statSync(tmp).size });
    }
  }
  // 用 PowerShell 的 Move-Item -Force 覆盖：Node 的 fs 在 Windows 上可能受访问检查限制，
  // 而 PowerShell 能正常覆盖（实测 Remove-Item / Rename-Item 对 webp 均成功）。
  for (const r of replacements) {
    const ps = `Move-Item -LiteralPath '${r.tmp}' -Destination '${r.orig}' -Force; if (Test-Path -LiteralPath '${r.orig}') { exit 0 } else { exit 1 }`;
    try {
      execFileSync('powershell', ['-NoProfile', '-NonInteractive', '-Command', ps], { stdio: 'pipe' });
      const saved = r.before > 0 ? ((r.before - r.after) / r.before * 100).toFixed(1) : '0';
      console.log(`${path.relative(pub, r.orig).padEnd(28)} ${(r.before / 1024).toFixed(0)}KB → ${(r.after / 1024).toFixed(0)}KB  (${saved}%)`);
    } catch (e) {
      console.error(`  ✗ ${path.relative(pub, r.orig)}: 覆盖失败`);
    }
  }
  process.exit(0);
}

// 阶段①：用 sharp 把每张图压缩到同名 tmp
async function compressAll() {
  for (const job of JOBS) {
    const dir = path.join(pub, job.dir);
    if (!fs.existsSync(dir)) continue;
    const ext = job.format === 'png' ? 'png' : 'webp';
    const files = fs.readdirSync(dir).filter((f) => /\.(webp|png)$/i.test(f) && !/\.tmp\./.test(f));
    console.log(`\n=== ${job.dir}/ (${files.length} 张) 压缩中... ===`);
    for (const f of files) {
      const src = path.join(dir, f);
      const tmp = `${src}.tmp.${ext}`;
      const info = await sharp(src).metadata();
      const resizeOpt = job.width && info.width > job.width
        ? { width: job.width, withoutEnlargement: true }
        : { withoutEnlargement: true };
      try {
        let pipe = sharp(src).resize(resizeOpt).rotate();
        if (job.format === 'webp') {
          pipe = pipe.webp({ quality: job.quality, effort: 6, alphaQuality: 90 });
        } else {
          pipe = pipe.png({ palette: true, quality: job.quality, compressionLevel: 9, adaptiveFiltering: true, effort: 9 });
        }
        await pipe.toFile(tmp);
      } catch (e) {
        console.error(`  ✗ ${f}: ${e.message}`);
      }
    }
  }
}

// 运行：node scripts/compressImages.mjs [--replace]
const isReplace = process.argv.includes('--replace');
if (isReplace) {
  replaceInChild();
} else {
  await compressAll();
  console.log('\n压缩完成，开始替换原文件（新子进程执行，避免 sharp 句柄占用）...');
  execFileSync(process.execPath, [fileURLToPath(import.meta.url), '--replace'], { stdio: 'inherit' });
  console.log('\n全部完成。');
}
