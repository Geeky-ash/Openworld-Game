const esbuild = require('esbuild'),
  fs = require('fs')
const entry = process.argv[2] || 'game'
const output = entry === 'game' ? 'Marine Drive.html' : 'build/test.html'
fs.mkdirSync('build', { recursive: true })
const bundle = 'build/bundle-' + process.pid + '.js'
const temp = output + '.' + process.pid + '.tmp'
// Write directly to disk so the large embedded assets never cross esbuild's IPC channel.
esbuild.buildSync({
  entryPoints: ['src/' + entry + '.js'],
  outfile: bundle,
  bundle: true,
  minify: true,
  target: 'chrome108',
  loader: { '.txt': 'text', '.jpg': 'dataurl', '.glb': 'dataurl', '.ttf': 'dataurl' },
})
const html = fs
  .readFileSync('src/page.html', 'utf8')
  .replace('/*style*/', () =>
    fs
      .readFileSync('src/ui.css', 'utf8')
      .replace(
        /font(\d).ttf/g,
        (_, i) => 'data:font/ttf;base64,' + fs.readFileSync('assets/font' + i + '.ttf').toString('base64'),
      ),
  )
  .split('/*main*/')
const credits = [
  'CREDITS.md',
  'assets/three-LICENSE.txt',
  'assets/meshoptimizer-LICENSE.md',
  'assets/barlow-OFL.txt',
]
  .map((file) => fs.readFileSync(file, 'utf8'))
  .join('\n\n')
try {
  const code = fs.readFileSync(bundle, 'utf8')
  fs.writeFileSync(temp, html[0])
  fs.appendFileSync(temp, code.replace(/<\/script/gi, '<\\/script'))
  fs.appendFileSync(
    temp,
    html[1].replace(
      '</body>',
      () => '<script type="text/plain" id="licenses">' + credits + '</script></body>',
    ),
  )
  fs.renameSync(temp, output)
} finally {
  fs.rmSync(bundle, { force: true })
  fs.rmSync(temp, { force: true })
}
