// ============================================================================
// NEONFORGE — Pixel icons. 11x11 bitmaps, outlined automatically, turned into
// CSS classes: <i class="i i-coin"></i>. No emoji, so every phone looks the same.
// ============================================================================
const ICONS = (() => {
  const PAL = {
    w: '#fff6e0', g: '#a3a8cc', d: '#5b5b88', k: '#1b1834', a: '#ffb45a', y: '#ffd24a', o: '#e07038', r: '#ff4a6a',
    c: '#9c2f58', m: '#4fe6c4', t: '#2a8f88', b: '#7cc4ff', n: '#3f63b4', p: '#c09aff', v: '#7647b8', l: '#9be36a'
  };
  const ART = {
    coin: '...yyyyy.../..yaaaaay../.yaawwwaay./yaawaaawaay/yaawaaaaaay/yaawaaaaaay/yaawaaaaaay/yaawaaawaao/.yaawwwaao./..yaaaaao../...ooooo...',
    chip: '.....m...../....mwm..../...mwmmm.../..mwmmmmm../.mwmmmmmmm./mmmmmmmmttt/.mmmmmmmtt./..mmmmmtt../...mmmtt.../....mtt..../.....t.....',
    psi: '..p..p..p../.pp..p..pp./.pp..p..pp./.pp..p..pp./.pp..p..pp./.pp..p..pp./..pppppppp./...pppppp../.....p...../....ppp..../....vvv....',
    factory: '........gg./.......gg../......dd.../d..d..ddd../dd.dd.ddd../dddddddddd./dyydyydddd./dyydyyddkk./dddddddkkk./dddddddkkk./dddddddkkk.',
    sentry: '.......gg../......gggg./.....ggggg./.g..gggg.../gggggmg..../.ggmmmgg.../..gmwmg..../..ggmgg..../...ggg...../..ddddd..../.ddddddd...',
    tech: '..g.g.g.g../..g.g.g.g../ggdddddddgg/..dmmmmmd../ggdmwwmmdgg/..dmwmmmd../ggdmmmmmdgg/..dmmmmmd../ggdddddddgg/..g.g.g.g../..g.g.g.g..',
    lab: '...ggggg.../....gwg..../....g.g..../....g.g..../...g...g.../...g.p.g.../..gppppvg../.gpwppppvg./.gpppppwvg./gvpppppvvvg/.ggggggggg.',
    reboot: '...yyyyy.../..yy...yy.y/.yy.....yyy/.yy....yyyy/.y........./.........../..........y/yyyy....yy./yyy.....yy./y.yy...yy../...yyyyy...',
    menu: '.........../gggggggggg./gggggggggg./.........../.........../gggggggggg./gggggggggg./.........../.........../gggggggggg./gggggggggg.',
    close: 'rr.......rr/rrr.....rrr/.rrr...rrr./..rrr.rrr../...rrrrr.../....rrr..../...rrrrr.../..rrr.rrr../.rrr...rrr./rrr.....rrr/rr.......rr',
    lock: '...ggggg.../..gg...gg../..gg...gg../..gg...gg../.yyyyyyyyy./.yaaaaaaay./.yaakkkaay./.yaakkkaay./.yaaakaaay./.yaaaaaaay./.ooooooooo.',
    check: '..........l/.........ll/........lll/.......lll./......lll../l....lll.../ll..lll..../lllllll..../.lllll...../..lll....../...l.......',
    star: '.....y...../.....y...../....yyy..../....ywy..../yyyyywyyyyy/.yyywwwyyy./..yyywyyy../..yyyyyyy../.yyyy.yyyy./.yy.....yy./.o.......o.',
    sound: '.....g...../....gg...m./...ggg.m..m/.ggggg..m.m/.ggggg..m.m/.ggggg..m.m/.ggggg..m.m/.ggggg..m.m/...ggg.m..m/....gg...m./.....g.....',
    mute: '.....d...../....dd...../...ddd..r.r/.ddddd..rrr/.ddddd...r./.ddddd..rrr/.ddddd..r.r/.ddddd...../...ddd...../....dd...../.....d.....',
    bullet: '.....a...../....aya..../....yyy..../...ayyya.../...ayyya.../...ayyya.../...ooooo.../...ggggg.../...gwggd.../...gwggd.../...ggggd...',
    rate: 'a...a...a../ya..ya..ya./yya.yya.yya/wyyawyyawyy/.wyy.wyy.wy/.wyy.wyy.wy/wyyawyyawyy/yya.yya.yya/ya..ya..ya./a...a...a../...........',
    crit: '.....r...../...rrrrr.../..r..r..r../.r...r...r./.r..www..r./rrrrwrwrrrr/.r..www..r./.r...r...r./..r..r..r../...rrrrr.../.....r.....',
    critx: 'r....r....r/.r...r...r./..r..r..r../...yyyyy.../...ywwwy.../rrrywwwyrrr/...ywwwy.../...yyyyy.../..r..r..r../.r...r...r./r....r....r',
    multi: 'b....b....b/.b...b...b./.w...w...w./..b..b..b../..b..b..b../...b.b.b.../....bbb..../....ggg..../...ggwgg.../..ddddddd../..ddddddd..',
    shield: '.mmmmmmmmm./.mwwmmmmtt./.mwmmmmmtt./.mwmmmmmtt./.mmmmmmmtt./.mmmmmmttt./..mmmmmtt../..mmmmttt../...mmttt.../....mtt..../.....t.....',
    regen: '....lll..../....lwl..../....lwl..../....lwl..../lllllwlllll/lwwwwwwwwll/lllllwlllll/....lwl..../....lwl..../....lll..../...........',
    bolt: '......yyy../.....yyy.../....yyy..../...yyy...../..yyyyyyy../..yyyyyyy../.....yyy.../....yyy..../...yyy...../..yy......./..y........',
    slow: '.....b...../..b..b..b../...b.b.b.../....bbb..../.b.b.b.b.b./bbbbbwbbbbb/.b.b.b.b.b./....bbb..../...b.b.b.../..b..b..b../.....b.....',
    crate: '...aaaaa.../..aawwwaa../.aaaaaaaaa./aoaaaaaaaoa/aooaaaaaooa/aoooaaaoooa/aooooaooooa/aooooaooooa/.aoooaoooa./..aaoaoaa../....aaa....',
    belt: '..aaa.yyy../..aaa.yyy../..aaa.yyy../ggggggggggg/dkkdkkdkkdk/ggggggggggg/.gg.....gg./gddg...gddg/gddg...gddg/.gg.....gg./...........',
    truck: '.........../bbbbbbb..../bwbbbbb..../bbbbbbbrrr./bbbbbbbrwwr/bbbbbbbrwwr/bbbbbbbrrrr/nnnnnnnrrry/kkkkkkkkkkk/.gg....gg../.gg....gg..',
    skull: '..wwwwwww../.wwwwwwwww./wwwwwwwwwww/wrrwwwwwrrw/wrrrwwwrrrw/wwrrwwwrrww/wwwwwkwwwww/.wwwkkkwww./..wwwwwww../..wkwkwkw../..w.w.w.w..',
    lever: '......rrr../.....rrwrr./.....rrrrr./......rrr../.....gg..../....gg...../...gg....../..gg......./.ddddddddd./ddkkkkkkkdd/ddddddddddd',
    bot: '.....r...../.....g...../..ggggggg../.ggggggggg./.gkmmkmmkg./.gkmmkmmkg./.ggggggggg./.ggkkkkkgg./..ggggggg../...ddddd.../..dd...dd..',
    gear: '....ggg..../.g..ggg..g./gggggggggg./.ggg...ggg./.gg.....gg./ggg.....ggg/ggg.....ggg/.gg.....gg./.ggg...ggg./gggggggggg./.g..ggg..g.',
    flag: '.g........./.grrrrrrrr./.grwrrrrrr./.grrrrrrr../.grrrrrr.../.grrrrrrr../.grrrrrrrr./.g........./.g........./.g........./ddd........',
    shard: '.....p...../....ppv..../....pwv..../...ppwvv.../...pwwvv.../..ppwwvvv../..pwwwvvv../...pwvvv.../...ppvvv.../....pvv..../.....v.....',
    tag: 'lllllll..../lwwwwwll.../lw..wwwll../lw..wwwwll./lwwwwwwwwll/llwwwwwwwwl/.llwwwwwwll/..llwwwwll./...llwwll../....llll.../.....ll....',
    drone: 'ggg.....ggg/.g.......g./.ggyyyyygg./..yyyyyyy../..ywwwwwy../..ykwwwky../..yyyyyyy../...ooooo.../...o...o.../..oo...oo../...........',
    moon: '....yyy..../..yyy....../.yyy......./.yy......../yyy......../yyy......../yyy......w./.yyy....yy./.yyyyyyyy../..yyyyyy.../....yy.....',
    clock: '...ggggg.../..gwwwwwg../.gwwwkwwwg./gwwwwkwwwwg/gwwwwkwwwwg/gwwwwkkkwwg/gwwwwwwwwwg/gwwwwwwwwwg/.gwwwwwwwg./..gwwwwwg../...ggggg...',
    wave: '..rrr.rrr../.r...r...r./.........../rr.......rr/.rr.rrr.rr./..rrrrrrr../...rwrwr.../...rrrrr.../....r.r..../.........../...........',
    fire: '.....r...../....rr...../....rro..../..r.roor.../..rroaor.../.rrooaaorr./.roaayaaor./.roayyyaor./.roayywaor./..roayaor../...rrrrr...',
    up: '.....m...../....mmm..../...mmmmm.../..mmmwmmm../.mmmmwmmmm./mmmmmwmmmmm/...mmwmm.../...mmwmm.../...mmmmm.../...mmmmm.../...ttttt...',
    radio: 'g........../.g........./..g......../.gggggggggg/gddddddddgg/gdkkkkddrdg/gdkkkkddddg/gdkkkkddmdg/gddddddddgg/gggggggggg./...........',
    medal: 'rr.......rr/.rr.....rr./..rr...rr../...rrrrr.../...yyyyy.../..yywwwyy../.yywyyywyy./.yywyyywyy./..yywwwyy../...yyyyy.../....ooo....',
    hand: '....ww...../....ww...../....ww...../....wwww.../....wwwwww./.ww.wwwwwww/.wwwwwwwwww/..wwwwwwwww/...wwwwwwww/....wwwwww./....gggggg.'
  };
  const cache = {};
  function url(id) {
    if (cache[id]) return cache[id];
    const rows = ART[id].split('/'), c = document.createElement('canvas'); c.width = c.height = 13;
    const x = c.getContext('2d'); x.fillStyle = '#0d0b1c';
    const on = (i, j) => rows[j] && rows[j][i] && rows[j][i] !== '.';
    for (let j = 0; j < 11; j++) for (let i = 0; i < 11; i++) if (on(i, j)) x.fillRect(i, j, 3, 3);
    for (let j = 0; j < 11; j++) for (let i = 0; i < 11; i++) if (on(i, j)) { x.fillStyle = PAL[rows[j][i]]; x.fillRect(i + 1, j + 1, 1, 1); }
    return (cache[id] = c.toDataURL());
  }
  function install() {
    const s = document.createElement('style');
    s.textContent = Object.keys(ART).map(k => `.i-${k}{background-image:url(${url(k)})}`).join('');
    document.head.append(s);
  }
  const html = (id, cls = '') => `<i class="i i-${id} ${cls}" aria-hidden="true"></i>`;
  // Currency glyphs in engine text become icons; everything else is escaped
  const rich = str => String(str).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
    .replace(/(₡[\d.]+\w*|[+\-]?[\d.]+\w* ?[◆Ψ])/g, '<span class="nb">$1</span>')
    .replace(/₡/g, html('coin')).replace(/◆/g, html('chip')).replace(/Ψ/g, html('psi'));
  return { ART, url, install, html, rich };
})();
