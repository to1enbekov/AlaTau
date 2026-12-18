import sharp from 'sharp'
import { execFileSync } from 'node:child_process'
export async function film([a, b]) {
  const file = 'output/live/header.png'
  await sharp(
    Buffer.from(
      '<svg width="848" height="76" xmlns="http://www.w3.org/2000/svg"><rect width="848" height="76" fill="#122921"/><g fill="white" font-family="Arial" font-size="24" font-weight="bold"><text x="22" y="35">А · Аян</text><text x="458" y="35">B · Дана</text></g><g fill="#a7e6bb" font-family="Arial" font-size="16"><text x="22" y="59">Лидер · учебная группа</text><text x="458" y="59">Участник · другая сессия</text></g></svg>',
    ),
  )
    .png()
    .toFile(file)
  execFileSync('ffmpeg', [
    '-hide_banner',
    '-loglevel',
    'error',
    '-y',
    '-i',
    a,
    '-i',
    b,
    '-i',
    file,
    '-filter_complex',
    '[0:v]pad=424:890:0:0:color=0x122921[a];[1:v]pad=424:890:12:0:color=0x122921[b];[a][b]hstack=inputs=2:shortest=1,pad=848:966:0:76:color=0x122921[base];[base][2:v]overlay=0:0,format=yuv420p[v]',
    '-map',
    '[v]',
    '-c:v',
    'libx264',
    '-crf',
    '19',
    '-movflags',
    '+faststart',
    'docs/crowdsourcing-live.mp4',
  ])
}
