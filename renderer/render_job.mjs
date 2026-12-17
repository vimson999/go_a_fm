import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function parseArgs(argv) {
  const opts = {};
  for (let i = 2; i < argv.length; i += 1) {
    if (argv[i].startsWith('--')) {
      const key = argv[i].slice(2);
      opts[key] = argv[i + 1];
      i += 1;
    }
  }
  return opts;
}

function getLatestSrcMtime(dir) {
  let latest = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      latest = Math.max(latest, getLatestSrcMtime(full));
    } else {
      latest = Math.max(latest, fs.statSync(full).mtimeMs);
    }
  }
  return latest;
}

async function ensureBundle() {
  const srcDir = path.join(__dirname, 'src');
  const bundleOut = path.join(__dirname, '.remotion-bundle');
  const stampFile = path.join(bundleOut, '.src_mtime');
  const latestSrc = getLatestSrcMtime(srcDir);

  if (fs.existsSync(stampFile)) {
    const builtAt = Number(fs.readFileSync(stampFile, 'utf8').trim() || '0');
    if (builtAt >= latestSrc && fs.existsSync(path.join(bundleOut, 'index.html'))) {
      return bundleOut;
    }
  }

  fs.rmSync(bundleOut, { recursive: true, force: true });
  const serveUrl = await bundle({
    entryPoint: path.join(srcDir, 'index.ts'),
    outDir: bundleOut,
  });
  fs.writeFileSync(stampFile, String(latestSrc));
  return serveUrl;
}

function startStaticAssetServer(jobDir) {
  const mimeMap = {
    '.wav': 'audio/wav',
    '.mp3': 'audio/mpeg',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
  };
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqPath = decodeURIComponent((req.url || '/').split('?')[0]).replace(/^\/+/, '');
      const fullPath = path.resolve(jobDir, reqPath);
      if (!fullPath.startsWith(path.resolve(jobDir)) || !fs.existsSync(fullPath)) {
        res.statusCode = 404;
        res.end('Not found');
        return;
      }
      const ext = path.extname(fullPath).toLowerCase();
      res.setHeader('Content-Type', mimeMap[ext] || 'application/octet-stream');
      res.setHeader('Access-Control-Allow-Origin', '*');
      fs.createReadStream(fullPath).pipe(res);
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function main() {
  const opts = parseArgs(process.argv);
  if (!opts.job || !opts.out) {
    throw new Error('Usage: node render_job.mjs --job <job.json> --out <final.mp4> [--cover <cover.jpg>]');
  }

  const jobJsonPath = path.resolve(opts.job);
  const jobDir = path.dirname(jobJsonPath);
  const job = JSON.parse(fs.readFileSync(jobJsonPath, 'utf8'));
  const outMp4 = path.resolve(opts.out);
  const outCover = opts.cover ? path.resolve(opts.cover) : '';
  fs.mkdirSync(path.dirname(outMp4), { recursive: true });

  const serveUrl = await ensureBundle();
  const { server, baseUrl } = await startStaticAssetServer(jobDir);

  try {
    const inputProps = {
      title: job.title,
      styleId: job.styleId,
      durationSec: job.durationSec,
      audioSrc: job.audioFile ? `${baseUrl}/${job.audioFile}` : '',
      photoUrls: (job.photoFiles || []).map((f) => `${baseUrl}/${f}`),
      scenes: job.scenes || [],
      cues: job.cues || [],
    };

    const compositionId = job.styleId === 'ip_photo_talk' ? 'IpPhotoTalk' : 'EduKnowledgeCards';
    const composition = await selectComposition({
      serveUrl,
      id: compositionId,
      inputProps,
    });

    const silentMp4 = path.join(jobDir, 'video_silent.mp4');
    const concurrency = Math.max(2, Math.min(4, Math.floor(os.cpus().length / 2)));

    await renderMedia({
      composition,
      serveUrl,
      codec: 'h264',
      crf: 22,
      outputLocation: silentMp4,
      inputProps,
      muted: true,
      concurrency,
      chromiumOptions: { enableMultiProcessOnLinux: true },
    });

    // Mux normalized audio and extract cover frame cleanly via FFmpeg
    const audioPath = path.join(jobDir, job.audioFile);
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-i',
        silentMp4,
        '-i',
        audioPath,
        '-c:v',
        'copy',
        '-c:a',
        'aac',
        '-b:a',
        '192k',
        '-ar',
        '48000',
        '-ac',
        '2',
        '-shortest',
        '-movflags',
        '+faststart',
        outMp4,
      ],
      { stdio: 'pipe' },
    );

    if (outCover) {
      fs.mkdirSync(path.dirname(outCover), { recursive: true });
      execFileSync(
        'ffmpeg',
        ['-y', '-ss', '0.5', '-i', outMp4, '-frames:v', '1', '-q:v', '2', outCover],
        { stdio: 'pipe' },
      );
    }

    const durationOut = execFileSync(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', outMp4],
      { encoding: 'utf8' },
    ).trim();

    console.log(JSON.stringify({ ok: true, outMp4, outCover, durationSec: parseFloat(durationOut) }));
  } finally {
    server.close();
  }
}

main().catch((err) => {
  console.error(err?.stack || err?.message || String(err));
  process.exit(1);
});
