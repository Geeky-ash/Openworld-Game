const esbuild = require('esbuild'),
  fs = require('fs')
const entry = process.argv[2] || 'game'
const code = esbuild.buildSync({
  entryPoints: ['src/' + entry + '.js'],
  write: false,
  bundle: true,
  minify: true,
  target: 'chrome108',
  loader: { '.txt': 'text', '.jpg': 'dataurl', '.glb': 'dataurl', '.ttf': 'dataurl' },
}).outputFiles[0].text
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
  .replace('/*main*/', () => code.replace(/<\/script/gi, '<\\/script'))
const credits = [
  'CREDITS.md',
  'assets/three-LICENSE.txt',
  'assets/meshoptimizer-LICENSE.md',
  'assets/barlow-OFL.txt',
]
  .map((file) => fs.readFileSync(file, 'utf8'))
  .join('\n\n')
fs.writeFileSync(
  entry === 'game' ? 'Marine Drive.html' : 'build/test.html',
  html.replace('</body>', () => '<script type="text/plain" id="licenses">' + credits + '</script></body>'),
)
