// Source text for the tests that check the site's English wording. The wording now goes through <T> and t(), so this
// shows it as it was written: <T>Post</T> reads "Post", and aria-label={t('City')} reads aria-label="City".
import fs from 'node:fs';

const WORDS = String.raw`(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")`;
const text = (a, b) => (a ?? b).replace(/\\(['"])/g, '$1');

export const readSource = (f) =>
  fs
    .readFileSync(f, 'utf8')
    .replace(/<T(?: (?:vars|tr|slots)=\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\})*>/g, '')
    .replace(/<\/T>/g, '')
    .replace(new RegExp(String.raw`=\{t\(${WORDS}\)\}`, 'g'), (_, a, b) => `="${text(a, b)}"`)
    .replace(new RegExp(String.raw`(?<![\w$])\{t\(${WORDS}\)\}`, 'g'), (_, a, b) => text(a, b))
    .replace(new RegExp(String.raw`\bt(?:Now)?\(${WORDS}\)`, 'g'), (_, a, b) => `'${text(a, b)}'`);
