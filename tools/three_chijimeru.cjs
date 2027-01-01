/* 立体の部品 three.js を 縮める(2027-01-02)。
   元 = npm 公式の three@0.186.0(build/three.module.js・three.core.js)。指紋が 下と ちがえば 止まる。
   道具 = home-page の node_modules に 入っている Next.js の swc(buhin-check ずみ)。iOS 15 でも 読める 書き方にも 直す。
   使い方: node tools/three_chijimeru.cjs <公式の build フォルダ> */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const HP = process.env.HP || path.join(process.env.HOME, 'claude-work/home-page'), swc = require(path.join(HP, 'node_modules/next/dist/build/swc'));
const MOTO = require('./three_shimon.json'), src = process.argv[2], out = path.join(__dirname, '../vendor/three/build');
(async () => {
  await swc.loadBindings();
  for (const f of ['three.core', 'three.module']) {
    const s = fs.readFileSync(path.join(src, f + '.js')), h = crypto.createHash('sha256').update(s).digest('hex');
    if (h !== MOTO[f + '.js']) throw new Error('元の指紋が ちがう ' + f);
    const r = await swc.transform(s.toString().replace(/(['"])\.\/three\.core\.js\1/g, '"./three.core.min.js"'), {
      env: { targets: 'safari 15', include: ['transform-class-static-block'] }, isModule: true, module: { type: 'es6' }, minify: true,
      jsc: { parser: { syntax: 'ecmascript' }, minify: { compress: { passes: 2 }, mangle: true, format: { comments: false } } } });
    const o = '/* three.js 0.186.0 (MIT) https://threejs.org/license — npm の公式を縮めた物 */\n' + r.code;
    fs.writeFileSync(path.join(out, f + '.min.js'), o); console.log(f, s.length, '→', o.length, '指紋', crypto.createHash('sha256').update(o).digest('hex'));
  }
})().catch(e => { console.error(e); process.exit(1); });
