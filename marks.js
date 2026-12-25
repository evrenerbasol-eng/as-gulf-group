(() => {
  'use strict';

  const gold = '#e9c889', light = '#fff0c9';
  let serial = 0;
  const repeat = (count, draw) => Array.from({length: count}, (_, i) => draw(i)).join('');
  const line = (d, w = 1.55, opacity = 1) =>
    `<path d="${d}" stroke-width="${w}" opacity="${opacity}"/>`;
  const wash = (d, a = .12) =>
    `<path d="${d}" fill="${gold}" fill-opacity="${a}" stroke="none"/>`;
  const flash = (x, y, size = 1) =>
    `<g transform="translate(${x} ${y}) scale(${size})"><path class="asgm-flash" stroke="none" fill="${light}" d="M0-11C1-2 1-1 8 0C1 1 1 2 0 11C-1 2-1 1-8 0C-1-1-1-2 0-11Z"/></g>`;
  const trace = d =>
    `<path class="asgm-trace" stroke="${light}" stroke-width="1.7" d="${d}" pathLength="100" stroke-dasharray="15 105"/>`;
  const voxel = (x, y, w, lag) => {
    const h = w * .56;
    return `<g transform="translate(${x} ${y})"><g class="asgm-voxel" style="animation-delay:-${lag}s">
      ${wash(`M-${w} -${h} 0 -${2*h} ${w} -${h} 0 0Z`, .28)}
      ${wash(`M-${w} -${h} 0 0 0 ${2*h} -${w} ${h}Z`, .11)}
      ${line(`M0 -${2*h} ${w} -${h}V${h}L0 ${2*h} -${w} ${h}V-${h}Z M-${w} -${h} 0 0 ${w} -${h}M0 0V${2*h}`, 1.25)}
    </g></g>`;
  };
  const sectors = {
    gold: () => [
      wash('M9 45 30 22 34 45Z M45 22 60 45H34Z M75 22 91 22 86 45Z M34 45 60 102 9 45Z M60 45 86 45 60 102Z'),
      wash('M30 22H45L34 45Z M60 45 75 22 86 45Z M86 45 111 45 60 102Z', .21),
      line('M9 45 30 22H90L111 45 60 102Z M9 45H111'),
      line('M30 22 34 45 45 22 60 45 75 22 86 45 90 22 M34 45 60 102 86 45 M60 45V102', 1.3),
      line('M17 43 29 29 M39 49 54 82 M86 49 74 77', 1, .58),
      trace('M60 102 9 45 30 22H90L111 45 60 102'),
      flash(90, 22), flash(34, 45, .53)
    ].join(''),

    ai: () => [
      wash('M12 47 44 29 60 38 44 47 60 56 44 65Z', .17),
      wash('M12 47 44 65V101L12 83Z', .08),
      wash('M44 65 60 56V74L76 65V83L44 101Z', .12),
      wash('M44 47 60 38V56Z M60 56 76 65 60 74Z', .21),
      line('M12 47 44 29 60 38 44 47 60 56 44 65 12 47V83L44 101 76 83V65L60 74V56 M44 65V101'),
      line('M60 38V56L76 65 M28 38 44 47 28 56V92 M12 65 44 83 60 74V92', 1.15, .76),
      trace('M44 101 12 83V47L44 29 60 38'),
      voxel(74, 43, 9, 0), voxel(91, 57, 6, 3), voxel(69, 23, 5, 1.7),
      voxel(91, 26, 5.5, 4), voxel(104, 42, 4, 2.4), voxel(106, 15, 2.5, .5),
      wash('M84 70h3v3h-3Z M104 59h3v3h-3Z M81 10h2v2h-2Z', .92)
    ].join(''),

    construction: () => [
      wash('M25 101V29L70 11V100Z', .06),
      wash('M70 11 94 24V102H85V35L70 28Z M25 29 70 11V28L25 43Z', .14),
      wash('M37 101V47L59 40V101Z', .08),
      line('M11 102H109 M25 102V29L70 11 94 24V102 M70 11V102 M25 43 70 28 85 35V102'),
      line('M31 102V48L65 37V102 M77 33V102 M89 31V102', 1.18),
      repeat(5, i => line(`M${37 + i*5.5} ${46.2-i*1.8}V102`, 1.16, .84)),
      repeat(6, i => line(`M31 ${54+i*8}L65 ${44+i*9.5}`, 1, .55)),
      line('M29 32 66 18 M74 20 90 28 M34 102V91L62 90V102 M20 107H80 M86 107H95', 1.1, .72),
      trace('M25 102V29L70 11 94 24V102'),
      flash(70, 11, .72)
    ].join(''),

    hospitality: () => [
      wash('M15 100V44H37V100Z M83 100V44H105V100Z M35 34 60 19 85 34Z', .065),
      wash('M42 69H78L84 80H36Z M47 100V84H73V100Z', .16),
      line('M9 100H111 M15 100V44H37V34H83V44H105V100 M32 34 60 17 88 34Z M12 44H37V69 M108 44H83V69 M41 100V84 M79 100V84'),
      line('M46 30 60 22 74 30 M12 49H37 M83 49H108 M41 39H79 M48 100V87H72V100 M60 87V100 M43 105H77', 1.18),
      repeat(2, k => repeat(3, i => repeat(2, j => {
        const d = `M${20+k*69+j*8} ${55+i*14}h3.5v8h-3.5Z`;
        return wash(d, (k+i+j)%3 ? .08 : .43) + line(d, 1.1, .93);
      }))),
      repeat(5, i => line(`M${42+i*8} 63V46q2-6 4 0V63Z`, 1.18)),
      line('M36 80 42 69H78L84 80Z M36 80q4 7 8 0q4 7 8 0q4 7 8 0q4 7 8 0q4 7 8 0q4 7 8 0 M44 80 48 69 M52 80 54 69 M60 80V69 M68 80 66 69 M76 80 72 69', 1.25),
      trace('M12 44H37V34L60 17 83 34V44H108'),
      flash(60, 17, .7)
    ].join(''),

    mining: () => [
      wash('M44 42 57 14 56 38 58 76 46 69Z M56 38 70 32 57 14Z M29 45 42 56 46 69 29 61Z M71 55 89 42 76 63 64 73Z', .15),
      wash('M56 38 70 32 70 56 61 76 58 76Z M29 61 46 69 33 79Z M76 63 94 59 81 79 70 71Z', .07),
      line('M44 57V42L57 14 70 32 70 56 M44 42 56 38 70 32 M57 14 56 38 58 76 M33 79 21 61 29 45 44 57 49 71 M21 61 29 61 44 57 M29 45V61L39 75 M61 76 70 56 89 42 94 59 82 78 M70 56 76 63 94 59 M89 42 76 63 70 71', 1.4),
      line('M8 95 24 78 32 80 46 69 58 77 68 69 80 79 88 76 112 95Z M24 78 34 95 46 69 63 95 68 69 83 95 88 76 M32 80 34 95 M58 77 63 95 M80 79 83 95', 1.28),
      wash('M8 95 24 78 34 95Z M34 95 46 69 63 95Z M68 69 80 79 83 95Z M83 95 88 76 112 95Z', .13),
      line('M16 101H62 M68 101H97 M50 47 51 62 M81 66 77 73', 1.15, .73),
      trace('M44 57V42L57 14 70 32 70 56'),
      flash(57, 14, .84)
    ].join(''),

    trade: () => [
      wash('M10 65H74L80 60H111L96 84H21Z', .115),
      wash('M16 38H40L36 46H20Z M85 54 89 41H97V54Z', .17),
      line('M10 65H74L80 60H111L96 84H21Z M20 65V46L16 38H40L36 46V65 M20 46H36 M27 38V21 M21 28H33 M27 21 37 24 27 26'),
      line('M22 38 24 46 M28 38V46 M34 38 32 46 M24 52H32 M24 57H32 M18 79H99 M81 65H95 M101 65H103', 1.14),
      repeat(3, col => repeat(2, row => {
        const x=40+16*col, y=41+11*row;
        return wash(`M${x} ${y}h14v9h-14Z`, (col+row)%2 ? .18 : .055) +
          line(`M${x} ${y}h14v9h-14Z M${x+4.5} ${y+2}v5 M${x+9.5} ${y+2}v5`, 1.04);
      })),
      line('M88 54H97V41H89Z M93 54V60 M90 41V37', 1.2),
      '<g class="asgm-water">' + line('M10 91q6-4 12 0t12 0t12 0t12 0t12 0t12 0t12 0t12 0 M24 99q6-4 12 0t12 0 M66 99q6-4 12 0t12 0', 1.32, .92) + '</g>',
      trace('M10 65H74L80 60H111L96 84')
    ].join('')
  };

  const style = `<style>
  .asgm .asgm-trace{opacity:0}
  @media(prefers-reduced-motion:no-preference){
    .asgm .asgm-voxel{animation:asgmDrift 6s ease-in-out infinite}
    .asgm .asgm-trace{animation:asgmTrace 8s ease-in-out infinite}
    .asgm .asgm-flash{animation:asgmFlash 5.5s ease-in-out infinite}
    .asgm .asgm-water{animation:asgmWater 4s ease-in-out infinite alternate}
  }
  @keyframes asgmDrift{0%,100%{transform:translate(0,0)}50%{transform:translate(2.5px,-3px);opacity:.67}}
  @keyframes asgmTrace{0%,38%,100%{opacity:0;stroke-dashoffset:16}45%,82%{opacity:.92}95%{opacity:0;stroke-dashoffset:-101}}
  @keyframes asgmFlash{0%,31%,63%,100%{opacity:.28;transform:scale(.58)}45%{opacity:1;transform:scale(1.15)}}
  @keyframes asgmWater{from{transform:translateX(-2px)}to{transform:translateX(3px)}}
  </style>`;

  window.asgIcon = id => {
    if (!Object.prototype.hasOwnProperty.call(sectors, id)) return '';
    const uid = 'asg-metal-' + (++serial);
    return `<svg class="asgm asgm-${id}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
      ${style}<defs><linearGradient id="${uid}" gradientUnits="userSpaceOnUse" x1="14" y1="20" x2="104" y2="92"><stop stop-color="#ca9e61"/><stop offset=".28" stop-color="#fff0c9"/><stop offset=".52" stop-color="#e3bb7e"/><stop offset=".79" stop-color="#ffe6ad"/><stop offset="1" stop-color="#c49960"/></linearGradient></defs>
      <g stroke="url(#${uid})">${sectors[id]()}</g>
    </svg>`;
  };
})();
