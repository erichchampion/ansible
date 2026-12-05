// Renders the design-canvas boards (docs/design/canvas/*.dc.html) into standalone static HTML.
// Usage: node Scripts/design/render_boards.js docs/design/canvas docs/design/html
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const [srcDir, outDir] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function lookup(scope, p) {
  return p.trim().split('.').reduce((o, k) => (o == null ? undefined : o[k]), scope);
}

function holes(str, scope) {
  return str.replace(/\{\{([^}]*)\}\}/g, (m, p) => {
    const v = lookup(scope, p);
    if (v === undefined) throw new Error('Unresolved hole ' + m);
    return esc(v);
  });
}

function attr(tag, name) {
  const m = tag.match(new RegExp(name + '="([^"]*)"'));
  return m ? m[1] : null;
}

function render(str, scope) {
  const m = str.match(/<sc-(for|if)\b[^>]*>/);
  if (!m) return holes(str, scope);
  const kind = m[1];
  const start = m.index;
  const openEnd = start + m[0].length;
  // find the matching close tag for this kind, counting nesting
  const re = new RegExp('<sc-' + kind + '\\b[^>]*>|</sc-' + kind + '>', 'g');
  re.lastIndex = openEnd;
  let depth = 1, mm, closeStart, closeEnd;
  while ((mm = re.exec(str))) {
    depth += mm[0].startsWith('</') ? -1 : 1;
    if (depth === 0) { closeStart = mm.index; closeEnd = re.lastIndex; break; }
  }
  if (closeStart === undefined) throw new Error('Unclosed sc-' + kind);
  const inner = str.slice(openEnd, closeStart);
  let out = holes(str.slice(0, start), scope);
  if (kind === 'for') {
    const list = lookup(scope, attr(m[0], 'list').replace(/[{}]/g, ''));
    const as = attr(m[0], 'as');
    if (!Array.isArray(list)) throw new Error('sc-for list is not an array: ' + m[0]);
    for (const item of list) out += render(inner, Object.assign({}, scope, { [as]: item }));
  } else {
    const v = lookup(scope, attr(m[0], 'value').replace(/[{}]/g, ''));
    if (v) out += render(inner, scope);
  }
  return out + render(str.slice(closeEnd), scope);
}

const canvas = JSON.parse(fs.readFileSync(path.join(srcDir, 'canvas.json'), 'utf8'));
for (const file of canvas.order) {
  const src = fs.readFileSync(path.join(srcDir, file), 'utf8');
  const script = src.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/)[1];
  const ctx = { result: null };
  vm.runInNewContext('class DCLogic {}\n' + script + '\nresult = new Component().renderVals();', ctx);
  const vals = ctx.result;
  const helmet = (src.match(/<helmet>([\s\S]*?)<\/helmet>/) || [, ''])[1];
  const body = src.match(/<x-dc>([\s\S]*?)<\/x-dc>/)[1].replace(/<helmet>[\s\S]*?<\/helmet>/, '');
  const title = src.match(/<title>([^<]*)<\/title>/)[1];
  const board = canvas.boards[file];
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=${board.w}">
<title>${title}</title>
${helmet.trim()}
</head>
<body>
${render(body, vals).trim()}
</body>
</html>
`;
  fs.writeFileSync(path.join(outDir, file.replace('.dc.html', '.html')), html);
  console.log('rendered', file, board.w + 'x' + board.h);
}
