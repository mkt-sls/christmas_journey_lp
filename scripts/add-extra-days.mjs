// Campaign extension: days 27-34 (27 December 2026 - 3 January 2027), owner 2026-12-23.
//   node scripts/add-extra-days.mjs        (also run at the end of import-links.mjs, so a re-import keeps these days)
// Source: data/source/extra-days.csv = the client's "extra days" sheet 1ON55IolRa8Ym8N1VyO6zvn2F78qe25URucG7cybHTiI, tab gid 0
// (CSV export of 2026-12-23). The sheet has amounts, links and games only, so:
//   - card wording is taken from the client's own cards: day 26 (bonus) and day 25 (free spins) of each market, with the day,
//     date, amount, minimum deposit and game replaced
//   - location names, the January month forms and the campaign period texts below are agency translations
// The bonus percent is the one of the "Bonus (EUR)" column for every currency (owner 2026-12-23: that column is the right one; the
// other columns say 65 / 58 / 80 % instead of 70 / 80 / 90 % on 28, 29 and 31 December). Maximum bonus and minimum deposit are
// written exactly as the sheet has them, per currency. When the client corrects one: update the CSV, run this again.
// The promo code comes from the deposit link, not from the promo column (the sheet spells "FRONZEN30" and "Jan2" there).
// Idempotent: days 27+ are rebuilt from scratch on every run. RO_MDL is switched off and not extended (no MDL column).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
const writeJson = (rel, o) => fs.writeFileSync(path.join(root, rel), JSON.stringify(o, null, 2) + '\n', 'utf8');

const BASE_DAYS = 26;
const LINK_PREFIX = 'https://track.jack-pot.io/?modal=signIn&back=/%3Fmodal=deposit%26promocode=';

// [December form, January form] pairs, applied to the date lines of the template cards
const MONTHS = {
  BG: [['ДЕКЕМВРИ', 'ЯНУАРИ'], ['декември', 'януари'], ['дек.', 'яну.']],
  DA: [['DECEMBER', 'JANUAR'], ['december', 'januar'], ['dec.', 'jan.']],
  DE: [['DEZEMBER', 'JANUAR'], ['Dezember', 'Januar'], ['Dez.', 'Jan.']],
  EN: [['DECEMBER', 'JANUARY'], ['December', 'January'], ['Dec', 'Jan']],
  FR_CA: [['DÉCEMBRE', 'JANVIER'], ['décembre', 'janvier'], ['déc.', 'janv.']],
  IT: [['DICEMBRE', 'GENNAIO'], ['dicembre', 'gennaio'], ['dic.', 'gen.']],
  NL: [['DECEMBER', 'JANUARI'], ['december', 'januari'], ['dec.', 'jan.']],
  NO: [['DESEMBER', 'JANUAR'], ['desember', 'januar'], ['des.', 'jan.']],
  PL: [['GRUDNIA', 'STYCZNIA'], ['grudnia', 'stycznia'], ['GRU.', 'STY.'], ['gru.', 'sty.']],
  RU: [['ДЕКАБРЯ', 'ЯНВАРЯ'], ['декабря', 'января'], ['дек.', 'янв.']],
  SV: [['DECEMBER', 'JANUARI'], ['december', 'januari'], ['dec.', 'jan.']],
  TR: [['ARALIK', 'OCAK'], ['Aralık', 'Ocak'], ['Ara', 'Oca']],
};

// Days 27..34 in order
const LOCATIONS = {
  EN: ['Snowy Bridge', 'Frozen Lake', 'Ice Lantern Lane', 'Winter Lodge', 'Fireworks Square', 'New Year’s Gate', 'Snowflake Café', 'Frosty Harbour'],
  BG: ['Заснежен мост', 'Замръзналото езеро', 'Алея на ледените фенери', 'Зимна хижа', 'Площад на фойерверките', 'Новогодишната порта', 'Кафене „Снежинка“', 'Мразовито пристанище'],
  DA: ['Den snedækkede bro', 'Den frosne sø', 'Islygtestien', 'Vinterhytten', 'Fyrværkeripladsen', 'Nytårsporten', 'Snefnugcaféen', 'Den frosne havn'],
  DE: ['Verschneite Brücke', 'Zugefrorener See', 'Eislaternengasse', 'Winterhütte', 'Feuerwerksplatz', 'Neujahrstor', 'Schneeflockencafé', 'Frostiger Hafen'],
  FR_CA: ['Pont enneigé', 'Lac gelé', 'Allée des lanternes de glace', 'Refuge d’hiver', 'Place des feux d’artifice', 'Porte du Nouvel An', 'Café des flocons', 'Port givré'],
  IT: ['Ponte innevato', 'Lago ghiacciato', 'Viale delle lanterne di ghiaccio', 'Rifugio invernale', 'Piazza dei fuochi d’artificio', 'Porta di Capodanno', 'Caffè dei fiocchi di neve', 'Porto ghiacciato'],
  NL: ['Besneeuwde brug', 'Bevroren meer', 'IJslantaarnlaan', 'Winterhut', 'Vuurwerkplein', 'Nieuwjaarspoort', 'Sneeuwvlokcafé', 'IJzige haven'],
  NO: ['Den snødekte broen', 'Den frosne innsjøen', 'Islyktstien', 'Vinterhytta', 'Fyrverkeriplassen', 'Nyttårsporten', 'Snøfnuggkafeen', 'Den frosne havnen'],
  PL: ['Zaśnieżony most', 'Zamarznięte jezioro', 'Aleja lodowych lampionów', 'Zimowa chata', 'Plac fajerwerków', 'Noworoczna brama', 'Kawiarnia „Śnieżynka”', 'Mroźny port'],
  RU: ['Заснеженный мост', 'Замёрзшее озеро', 'Аллея ледяных фонарей', 'Зимняя хижина', 'Площадь фейерверков', 'Новогодние ворота', 'Кафе «Снежинка»', 'Морозная гавань'],
  SV: ['Den snötäckta bron', 'Den frusna sjön', 'Islyktsgränden', 'Vinterstugan', 'Fyrverkeritorget', 'Nyårsporten', 'Snöflingekaféet', 'Den frusna hamnen'],
  TR: ['Karlı Köprü', 'Donmuş Göl', 'Buz Fenerleri Sokağı', 'Kış Kulübesi', 'Havai Fişek Meydanı', 'Yeni Yıl Kapısı', 'Kar Tanesi Kafe', 'Buzlu Liman'],
};

// [campaign_dates, step1_body]
const PERIOD = {
  EN: ['1 DECEMBER – 3 JANUARY · 34 GIFTS', 'A new location unlocks each day, 1 December – 3 January.'],
  BG: ['1 ДЕКЕМВРИ – 3 ЯНУАРИ · 34 ПОДАРЪКА', 'Всеки ден от 1 декември до 3 януари се отключва нова локация.'],
  DA: ['1. DECEMBER – 3. JANUAR · 34 GAVER', 'Fra 1. december til 3. januar låses et nyt sted op hver dag.'],
  DE: ['1. DEZEMBER – 3. JANUAR · 34 GESCHENKE', 'Vom 1. Dezember bis 3. Januar wird täglich ein neuer Ort freigeschaltet.'],
  FR_CA: ['1ER DÉCEMBRE – 3 JANVIER · 34 CADEAUX', 'Une nouvelle étape se débloque chaque jour, du 1er décembre au 3 janvier.'],
  IT: ['1 DICEMBRE – 3 GENNAIO · 34 REGALI', 'Dal 1° dicembre al 3 gennaio si sblocca ogni giorno una nuova località.'],
  NL: ['1 DECEMBER – 3 JANUARI · 34 CADEAUS', 'Van 1 december t/m 3 januari wordt elke dag een nieuwe locatie ontgrendeld.'],
  NO: ['1. DESEMBER – 3. JANUAR · 34 GAVER', 'Fra 1. desember til 3. januar låses et nytt sted opp hver dag.'],
  PL: ['1 GRUDNIA – 3 STYCZNIA · 34 PREZENTY', 'Od 1 grudnia do 3 stycznia każdego dnia odblokowuje się nowe miejsce.'],
  RU: ['1 ДЕКАБРЯ – 3 ЯНВАРЯ · 34 ПОДАРКА', 'С 1 декабря по 3 января каждый день открывается новая локация.'],
  SV: ['1 DECEMBER – 3 JANUARI · 34 PRESENTER', 'Mellan 1 december och 3 januari låses en ny plats upp varje dag.'],
  TR: ['1 ARALIK – 3 OCAK · 34 HEDİYE', '1 Aralık – 3 Ocak arasında her gün yeni bir konum açılır.'],
};

// ---- parse the CSV ----------------------------------------------------------
function parseCsv(text) {
  const rows = [[]];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { rows.at(-1).push(cell); cell = ''; }
    else if (c === '\n') { rows.at(-1).push(cell); cell = ''; rows.push([]); }
    else if (c !== '\r') cell += c;
  }
  rows.at(-1).push(cell);
  return rows.filter((r) => r.some((x) => x.trim()));
}

// "33 000" / "35.000" / "2,900" / "600" -> number (no decimals in this sheet)
const NUM = '\\d[\\d., ]*';
const num = (s) => Number(s.replace(/[., ](?=\d{3}(?:\D|$))/g, '').trim());

function parseOffer(offer, minDep, cur, where) {
  const min = minDep.match(new RegExp(`^(?:min dep )?(${NUM}) ${cur}$`));
  const pct = offer.match(new RegExp(`^(\\d+)% up to\\s+(${NUM}?)(?: ${cur})?$`));
  const spins = offer.match(/^(\d+) FS$/);
  if (!min || !(pct || spins)) throw new Error(`${where}: cannot read "${offer}" / "${minDep}"`);
  return { min: num(min[1]), ...(pct ? { percent: Number(pct[1]), max: num(pct[2]) } : { spins: Number(spins[1]) }) };
}

const [head, ...body] = parseCsv(fs.readFileSync(path.join(root, 'data/source/extra-days.csv'), 'utf8'));
const col = (r, name) => {
  const i = head.indexOf(name);
  if (i < 0) throw new Error(`extra-days.csv: no column "${name}"`);
  return r[i].trim();
};
const CURRENCIES = ['GBP', 'USD', 'CAD', 'AUD', 'NOK', 'SEK', 'DKK', 'TRY', 'PLN'];
const extra = body.map((r, i) => {
  const day = BASE_DAYS + 1 + i;
  const date = new Date(Date.UTC(2026, 11, day));
  const expected = `${date.getUTCDate()} ${date.getUTCMonth() === 11 ? 'December' : 'January'}`;
  if (col(r, 'Date') !== expected) throw new Error(`row ${i + 1}: date "${col(r, 'Date')}", expected "${expected}"`);
  const deposit = col(r, 'Link');
  const promo = deposit.slice(LINK_PREFIX.length);
  if (!deposit.startsWith(LINK_PREFIX) || !/^[A-Z0-9]+$/.test(promo)) throw new Error(`${expected}: unexpected link ${deposit}`);
  const [offer, game = null] = col(r, 'Bonus (EUR)').split('\n').map((s) => s.trim());
  const amounts = { EUR: parseOffer(offer, col(r, 'Min dep (EUR)'), 'EUR', `${expected} EUR`) };
  for (const c of CURRENCIES) {
    const [o, m] = col(r, c).split('\n').map((s) => s.trim());
    amounts[c] = parseOffer(o, m, c, `${expected} ${c}`);
  }
  for (const [c, a] of Object.entries(amounts)) {
    if (Boolean(a.spins) !== Boolean(game)) throw new Error(`${expected} ${c}: bonus / free spins mismatch`);
  }
  for (const [c, a] of Object.entries(amounts)) {
    if (a.percent !== amounts.EUR.percent) {
      console.log(`${expected} ${c}: ${a.percent}% in the sheet -> ${amounts.EUR.percent}% (EUR column)`);
      a.percent = amounts.EUR.percent;
    }
  }
  const wager = Number(col(r, 'Wager').replace(/^x/, ''));
  return { day, date, iso: date.toISOString().slice(0, 10), promo, deposit, game, amounts, wager };
});

// ---- cards --------------------------------------------------------------------
function replaceOnce(line, from, to, where) {
  if (line.split(from).length !== 2) throw new Error(`${where}: "${from}" is not exactly once in "${line}"`);
  return line.replace(from, () => to);
}

for (const mk of readJson('data/markets.json')) {
  const file = `data/cards/${mk.id}.json`;
  const cards = readJson(file);
  const base = cards.days.filter((d) => d.day <= BASE_DAYS);
  // how this market writes a big number ("4 500", "33.000", "1,000"): learnt from its own cards
  const groupSep = base.map((d) => d.amount.text.match(/\d([^\d])\d{3}(?!\d)/)?.[1]).find(Boolean) ?? null;
  const fmt = (n) => {
    if (n < 1000) return String(n);
    if (!groupSep) throw new Error(`${mk.id}: no example of a grouped number for ${n}`);
    return String(n).replace(/\B(?=(\d{3})+$)/g, groupSep);
  };

  const added = extra.map((x) => {
    const where = `${mk.id} day ${x.day}`;
    const a = x.amounts[mk.currency];
    const tpl = base[(x.game ? 25 : 26) - 1];
    if (Boolean(tpl.game) !== Boolean(x.game)) throw new Error(`${where}: template day ${tpl.day} has the wrong type`);
    if (x.wager !== tpl.wagering.multiplier) throw new Error(`${where}: wagering x${x.wager} differs from the template`);
    const dom = x.date.getUTCDate();
    const january = x.date.getUTCMonth() === 0;

    const dateLine = (line) => {
      let s = line;
      if (january) {
        const pair = MONTHS[mk.uiLang].find(([dec]) => s.includes(dec));
        if (!pair) throw new Error(`${where}: no month in "${line}"`);
        s = replaceOnce(s, pair[0], pair[1], where);
      }
      // French writes the first of the month "1er" / "1ER"
      const first = s === s.toLocaleUpperCase('fr') ? '1ER' : '1er';
      return replaceOnce(s, String(tpl.day), mk.uiLang === 'FR_CA' && dom === 1 ? first : String(dom), where);
    };
    const headerLine = (line) => {
      const [d, date] = line.split(' · ');
      return `${replaceOnce(d, String(tpl.day), String(x.day), where)} · ${dateLine(date)}`;
    };

    let amountText;
    if (x.game) amountText = replaceOnce(tpl.amount.text, String(tpl.amount.spins), String(a.spins), where);
    else {
      // percent first and only as "60%" / "60 %" / "%60", so it cannot touch the "60" inside "600"
      const pct = new RegExp(`%${tpl.amount.percent}(?!\\d)|(?<!\\d)${tpl.amount.percent}(?=\\s?%)`);
      if (!pct.test(tpl.amount.text)) throw new Error(`${where}: no percent in "${tpl.amount.text}"`);
      amountText = replaceOnce(tpl.amount.text, fmt(tpl.amount.max), fmt(a.max), where)
        .replace(pct, (m) => m.replace(String(tpl.amount.percent), String(a.percent)));
    }
    const minText = replaceOnce(tpl.minDeposit.text, fmt(tpl.minDeposit.value), fmt(a.min), where);

    const offerCard = (lines) => {
      const out = lines.map((l, i) => {
        if (i === 0) return headerLine(l);
        if (l === tpl.amount.text) return amountText;
        if (x.game && l.endsWith(tpl.game)) return l.slice(0, -tpl.game.length) + x.game;
        if (l === tpl.minDeposit.text) return minText;
        if (/23:59|23\s?h\s?59/.test(l)) return dateLine(l);
        return l;
      });
      if (!out.includes(amountText) || !out.includes(minText)) throw new Error(`${where}: amount or minimum deposit line missing`);
      if (x.game && !out.some((l) => l.endsWith(x.game))) throw new Error(`${where}: game line missing`);
      return out;
    };
    const L = tpl.raw.locked;
    return {
      day: x.day,
      date: x.iso,
      location: LOCATIONS[mk.uiLang][x.day - BASE_DAYS - 1],
      type: tpl.type,
      amount: x.game
        ? { spins: a.spins, text: amountText }
        : { percent: a.percent, max: a.max, currency: mk.currency, text: amountText },
      game: x.game,
      minDeposit: { value: a.min, currency: mk.currency, text: minText },
      wagering: { ...tpl.wagering },
      validUntil: { time: tpl.validUntil.time, text: dateLine(tpl.validUntil.text) },
      raw: {
        active: offerCard(tpl.raw.active),
        expired: offerCard(tpl.raw.expired),
        locked: [headerLine(L[0]), L[1], dateLine(L[2]), L[3], dateLine(L[4]), L[5]],
      },
    };
  });
  cards.days = [...base, ...added];
  writeJson(file, cards);
}

// ---- interface texts ------------------------------------------------------------
for (const [lang, [dates, step1]] of Object.entries(PERIOD)) {
  const ui = readJson(`data/ui/${lang}.json`);
  ui.strings.campaign_dates = dates;
  ui.strings.step1_body = step1;
  LOCATIONS[lang].forEach((name, i) => { ui.locations[BASE_DAYS + 1 + i] = name; });
  writeJson(`data/ui/${lang}.json`, ui);
}

// ---- links ------------------------------------------------------------------------
const links = readJson('data/links.json').filter((l) => l.day <= BASE_DAYS);
writeJson('data/links.json', [...links, ...extra.map((x) => ({ day: x.day, date: x.iso, promo: x.promo, deposit: x.deposit }))]);
console.log(`extra days: ${extra.length} added (${extra[0].iso} .. ${extra.at(-1).iso})`);
