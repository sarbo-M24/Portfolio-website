// Generates dev-only test media in media-src/ (prefixed "_" so --prod builds skip them).
// Used by /dev/style-tile to exercise dithering and the ASCII video pipeline.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';

mkdirSync('media-src', { recursive: true });
const ff = (...a) => execFileSync('ffmpeg', ['-y', '-v', 'error', ...a], { stdio: 'inherit' });

// 6 s zooming fractal: lots of luminance detail for the ASCII ramp
ff('-f', 'lavfi', '-i', 'mandelbrot=s=960x540:rate=24:start_scale=3:end_scale=0.3', '-t', '6', '-pix_fmt', 'yuv420p', 'media-src/_test-loop.mp4');
// still frame with a smooth gradient + shapes to check the dither
ff('-f', 'lavfi', '-i', 'gradients=s=960x540:c0=black:c1=white:x0=0:y0=0:x1=960:y1=540', '-frames:v', '1', 'media-src/_test-still.png');
console.log('wrote media-src/_test-loop.mp4, media-src/_test-still.png');
