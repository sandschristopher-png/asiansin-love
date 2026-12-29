// Every sentence the live site can show and translate, read from the code itself. Used by check-i18n.mjs.
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { loadLib } from './load-ts.mjs';

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name).replace(/\\/g, '/')]));
const parse = (f) => ts.createSourceFile(f, fs.readFileSync(f, 'utf8'), ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);

/** Props and list entries that are handed to <T> or t() by another component. */
const PASSED_ON = new Set(['title', 'label', 'body', 'lead', 'term', 'question', 'yes', 'no']);
/** Files that also keep whole sentences in arrays, state or thrown errors: every one of them counts. */
const SENTENCES = new Set([
  'components/board/EmptyBoard.tsx', 'components/board/ShareBoardButton.tsx', 'components/chat/ChatDrawer.tsx', 'components/DeleteAccountActions.tsx', 'app/members/[city]/page.tsx',
]);
/** Names, codes and addresses: the same in every language, so they are never looked up. */
const SAME = new Set(['Google', 'LINE', 'Telegram', 'Messenger', 'WhatsApp', 'Viber', 'Google Maps', 'Apple Maps', 'Meet in Asia', 'Wikimedia Commons']);

/** Text the shared helpers build with numbers and dates in it, in the form site.ts looks it up. */
const BUILT = [
  'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat',
  ...['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m) => `${m}||short`),
  'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December',
  '{from} to {to}',
  '{n} going (up to {n2})', 'Full, {n} going',
  'Time not set', "Share this week's board", 'Philippines', 'Cambodia', 'Thailand',
  'Just now', '{n} min ago', '{n} h ago', 'Yesterday', '{n} days ago',
  '{n} meetup with open seats.', '{n} meetups with open seats.', '{n} meetup open this week', '{n} meetups open this week',
  'Name', 'Intro', 'Title', 'Note', 'Place', 'Keep the place under {n} characters.', 'Coffee intro', 'this member', 'this host', 'any of the four cities', '2 people',
];
/** Written by the server, shown by a form: every full sentence in these files. */
const SERVER = ['lib/server/api.ts', 'lib/server/rateLimit.ts', 'lib/turnstile.ts', 'lib/safety/prepublish.ts', 'lib/board/place.ts'];
/** Not a form answer: notices, emails and pages the server writes in English, and mistakes only a changed request can cause. */
const SERVER_ENGLISH = /^app\/api\/(admin|cron|email|stripe\/webhook|announcements|notifications|client-error)\//;
const NOTICE = new Set([
  'Your meetup pass is ready.', 'Other meetups are open this week.', 'Open the group chat to read it.', 'Open your meetup pass to read it.',
  'Accept to open a meetup pass, or decline quietly.', 'Pick a public place and time on your meetup pass.',
]);

/** The text of a literal, of both sides of a condition, or of a template whose values are all numbers. */
function literals(e) {
  if (!e) return [];
  if (ts.isParenthesizedExpression(e) || ts.isAsExpression(e)) return literals(e.expression);
  if (ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e)) return [e.text];
  if (ts.isConditionalExpression(e)) return [...literals(e.whenTrue), ...literals(e.whenFalse)];
  if (ts.isBinaryExpression(e) && e.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken) return literals(e.right);
  if (ts.isTemplateExpression(e) && !/plural\(/.test(e.getText())) return [e.head.text + e.templateSpans.map((s, i) => `{n${i ? i + 1 : ''}}${s.literal.text}`).join('')];
  return [];
}
/** JSX text the way React reads it: lines joined with one space, entities decoded. */
const jsxText = (n) =>
  n.text.split('\n').map((l, i) => (i > 0 ? l.trimStart() : l)).map((l, i, all) => (i < all.length - 1 ? l.trimEnd() : l)).filter(Boolean).join(' ')
    .replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');

export async function siteStrings() {
  /** sentence -> the file it was found in */
  const found = new Map();
  const add = (s, where) => {
    if (s && /[A-Za-z]/.test(s) && !SAME.has(s) && !found.has(s)) found.set(s, where);
  };

  const files = [...walk('app'), ...walk('components')].filter((f) => f.endsWith('.tsx') && !f.startsWith('app/admin/'));
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8');
    if (!/@\/components\/i18n\/T'|@\/lib\/i18n\/siteClient'/.test(src)) continue;
    const visit = (n) => {
      if (ts.isVariableStatement(n) && /metadata|_META\b/.test(n.getText().slice(0, 60))) return;
      if (ts.isFunctionDeclaration(n) && n.name?.text === 'generateMetadata') return;
      if (ts.isJsxElement(n) && n.openingElement.tagName.getText() === 'T') {
        const parts = n.children.filter((c) => !(ts.isJsxText(c) && c.containsOnlyTriviaWhiteSpaces));
        for (const c of parts) (ts.isJsxText(c) ? [jsxText(c)] : ts.isJsxExpression(c) ? literals(c.expression) : []).forEach((s) => add(s, f));
      }
      if (ts.isCallExpression(n) && /^(t|tNow)$/.test(n.expression.getText())) literals(n.arguments[0]).forEach((s) => add(s, f));
      if (ts.isJsxAttribute(n) && PASSED_ON.has(n.name.getText()) && n.initializer && !/^[a-z]/.test(n.parent.parent.tagName.getText())) {
        (ts.isStringLiteral(n.initializer) ? [n.initializer.text] : literals(n.initializer.expression)).forEach((s) => add(s, f));
      }
      if (SENTENCES.has(f) && ts.isStringLiteral(n) && /^[A-Z].* .*[.?!]$/.test(n.text)) add(n.text, f);
      // The rules on /safety are English prose for now.
      if (f !== 'app/safety/page.tsx' && ts.isPropertyAssignment(n) && PASSED_ON.has(n.name.getText())) literals(n.initializer).forEach((s) => add(s, f));
      ts.forEachChild(n, visit);
    };
    visit(parse(f));
  }

  // Screens that keep their wording in a constant.
  for (const [f, names] of [
    ['components/site/SiteFooter.tsx', ['EDITORIAL_NOTE']], ['app/join/JoinForm.tsx', ['ADULT_FIRST']], ['components/chat/ChatDrawer.tsx', ['QUICK']], ['app/me/page.tsx', ['HOSTED_STATUS']],
  ]) {
    const visit = (n) => {
      if (ts.isVariableDeclaration(n) && names.includes(n.name.getText())) {
        const inner = (x) => (ts.isStringLiteral(x) ? add(x.text, f) : ts.forEachChild(x, inner));
        inner(n.initializer);
      }
      ts.forEachChild(n, visit);
    };
    visit(parse(f));
  }
  const pass = parse('app/pass/[id]/PassView.tsx');
  const returned = (n) => {
    if (ts.isFunctionDeclaration(n) && n.name?.text === 'checkedInText') {
      const inner = (x) => (ts.isReturnStatement(x) ? literals(x.expression).forEach((s) => add(s, 'app/pass/[id]/PassView.tsx')) : ts.forEachChild(x, inner));
      inner(n);
    }
    ts.forEachChild(n, returned);
  };
  returned(pass);
  const join = parse('app/join/page.tsx');
  const oauthErrors = (n) => {
    if (ts.isFunctionDeclaration(n) && n.name?.text === 'errorText') {
      const inner = (x) => (ts.isReturnStatement(x) ? literals(x.expression).forEach((s) => add(s, 'app/join/page.tsx')) : ts.forEachChild(x, inner));
      inner(n);
    }
    ts.forEachChild(n, oauthErrors);
  };
  oauthErrors(join);

  // Option lists and copy kept in lib/.
  const m = await loadLib('markets');
  for (const x of m.MARKETS) {
    [x.name, x.blurb, x.ideas, x.placeExample, x.outdoorTip, ...x.hubs, ...x.districts].forEach((s) => add(s, 'lib/markets.ts'));
    for (const a of x.areas ?? []) [a.district, a.stations, a.landmarks].forEach((s) => add(s, 'lib/markets.ts'));
  }
  for (const list of [m.TIME_SLOTS, m.GROUP_SIZES, m.CHIPS, m.OPENERS]) list.forEach((x) => add(x.label.replace(/\d+/, '{n}'), 'lib/markets.ts'));
  m.LANGUAGES.forEach((s) => add(s, 'lib/markets.ts'));
  const b = await loadLib('billing/entitlements');
  [b.LOCAL_PASS_NAME, ...b.FREE_FOREVER, ...b.NEVER_SOLD, ...b.LOCAL_PASS_PERKS.flatMap((p) => [p.label, p.detail]), ...Object.values(b.LOCAL_PASS_PRICES).map((p) => p.label)].forEach((s) => add(s, 'lib/billing/entitlements.ts'));
  const { EMERGENCY } = await loadLib('safety/emergency');
  for (const c of Object.values(EMERGENCY)) [c.warning, ...c.notes, ...c.lines.flatMap((l) => [l.who, l.detail])].forEach((s) => add(s, 'lib/safety/emergency.ts'));
  const place = await loadLib('board/place');
  [place.PLACE_PLACEHOLDER, place.PUBLIC_PLACE_CONFIRMATION].forEach((s) => add(s, 'lib/board/place.ts'));

  for (const f of [...SERVER, ...walk('app/api').filter((x) => x.endsWith('.ts') && !SERVER_ENGLISH.test(x)), 'lib/client/api.ts']) {
    const visit = (n) => {
      if (/^console\./.test(ts.isCallExpression(n) ? n.expression.getText() : '')) return;
      if (ts.isStringLiteral(n) && /^[A-Z].* .*[.?!]$/.test(n.text) && !NOTICE.has(n.text)) add(n.text, f);
      ts.forEachChild(n, visit);
    };
    visit(parse(f));
  }
  BUILT.forEach((s) => add(s, 'lib/board/format.ts'));
  return found;
}
