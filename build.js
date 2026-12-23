// 公开构建与本地资源构建使用不同路径，防止把本地资源写入发布页面。
'use strict';
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm');
const read = (file) =>
  fs
    .readFileSync(path.resolve(__dirname, file), 'utf8')
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .trimEnd();
const args = process.argv.slice(2);
const local = args[0] === '--local',
  check = args[0] === '--check';
if (local ? args.length !== 2 : args.length && (!check || args.length !== 1))
  throw Error('用法 node build.js [--check | --local <src 目录>]');
function dataFile(name, key) {
  const file = path.resolve(args[1], name);
  const value = read(file)
    .replace(new RegExp('^const\\s+' + key + '\\s*=\\s*'), '')
    .replace(/;\s*$/, '');
  return JSON.parse(value);
}
function packLocal() {
  const db = dataFile('01_data.js', 'db'),
    soundBank = dataFile('01_soundbank.js', 'soundBank');
  if (!db.cha?.[5]?.length || !db.images?.cha || !db.skills || !db.damage || !db.rules || !soundBank[10])
    throw Error('资源包结构不完整');
  for (const key of Object.keys(soundBank)) if (+key >= 50) delete soundBank[key];
  const json = (x) => JSON.stringify(x).replace(/</g, '\\u003c');
  return 'const db=' + json(db) + ';\nconst soundBank=' + json(soundBank) + ';';
}
const modules = [
  'src/00_core.js',
  local ? null : 'demo/moves.js',
  'src/02_audio.js',
  'src/03_draw.js',
  'src/04_world.js',
  local ? 'src/05_sprites.js' : 'demo/actors.js',
  'src/06_controls.js',
  'src/07_hud.js',
  'src/08_fight.js',
  'src/09_render.js',
  'src/10_loop.js',
];
const body = modules.map((name) => (name ? '// ' + name + '\n' + read(name) : packLocal())).join('\n\n');
const js = "'use strict';\n(function(){\n" + body + '\n})();\n';
new vm.Script(js);
if (/<\/script/i.test(js)) throw Error('脚本含未转义的 HTML 结束标记');
const marker = '/*__GAME_JS__*/',
  template = read('template.html');
if (template.split(marker).length !== 2) throw Error('模板缺少唯一脚本插槽');
const html = template.replace(marker, () => js) + '\n';
const file = path.join(__dirname, local ? 'private/index.html' : 'index.html');
if (check) {
  if (read(file) !== html.trimEnd()) throw Error('index.html 需要更新，请执行 npm run build');
  console.log('构建一致性检查通过');
} else {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
  console.log('已生成 ' + path.relative(__dirname, file));
}
