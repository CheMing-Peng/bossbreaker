import type { SaveData } from './types';

export type PortableSave = Pick<SaveData, 'diamonds' | 'collection' | 'breakthroughs' | 'hasCompletedTutorial'>;

// V1 slot order is part of the format and must stay fixed across releases.
const characterIds = [
  'joule', 'hertz', 'ohm', 'volta', 'doppler', 'maxwell', 'heisenberg', 'bohr',
  'schrodinger', 'schrodinger_ssr', 'bohr_ssr', 'heisenberg_ssr', 'newton', 'hawking', 'einstein',
];
const prefix = 'DW1-';
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const headerLength = 13;

function checksum(value: string) {
  let hash = 2166136261;
  for (const character of value) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  return (hash >>> 0).toString(36).padStart(7, '0');
}

function validCharacter(cards: number, stars: number) {
  return Number.isInteger(cards) && cards >= 0 && cards <= 4
    && Number.isInteger(stars) && stars >= 0 && stars <= 3 && stars <= Math.max(0, cards - 1);
}

export function encodeSaveCode(save: PortableSave, isGM: boolean) {
  if (!Number.isSafeInteger(save.diamonds) || save.diamonds < 0
    || [...Object.keys(save.collection), ...Object.keys(save.breakthroughs)].some(id => !characterIds.includes(id))) {
    throw new Error('目前的進度無法轉為存檔碼。');
  }

  const header = new DataView(new ArrayBuffer(headerLength));
  header.setFloat64(0, save.diamonds);
  header.setUint32(8, Math.floor(Date.now() / 1000));
  header.setUint8(12, Number(Boolean(save.hasCompletedTutorial)) + 2 * Number(isGM));
  const encodedHeader = btoa(String.fromCharCode(...new Uint8Array(header.buffer)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const slots = characterIds.map(id => {
    const cards = save.collection[id] ?? 0;
    const stars = save.breakthroughs[id] ?? 0;
    if (!validCharacter(cards, stars)) throw new Error('目前的角色進度無法轉為存檔碼。');
    return alphabet[4 * cards + stars];
  }).join('');
  const body = prefix + encodedHeader + slots;
  return body + checksum(body);
}

export function decodeSaveCode(input: string, isGM: boolean): { save: PortableSave; savedAt: Date } {
  const code = input.trim();
  const body = code.slice(0, -7);
  const invalid = '存檔碼有誤，請重新複製完整的存檔碼。';
  if (!/^DW1-[A-Za-z0-9_-]{33}[a-z0-9]{7}$/.test(code) || code.slice(-7) !== checksum(body)) {
    throw new Error(invalid);
  }
  const headerText = body.slice(prefix.length, prefix.length + 18);
  const bytes = Uint8Array.from(atob(headerText.replace(/-/g, '+').replace(/_/g, '/')), char => char.charCodeAt(0));
  const header = new DataView(bytes.buffer);
  const diamonds = header.getFloat64(0);
  const savedAt = new Date(header.getUint32(8) * 1000);
  const flags = header.getUint8(12);
  if (flags > 3 || !Number.isSafeInteger(diamonds) || diamonds < 0) throw new Error(invalid);
  if (Boolean(flags & 2) !== isGM) throw new Error('請在與存檔碼相同的遊戲模式匯入。');

  const collection: PortableSave['collection'] = {};
  const breakthroughs: PortableSave['breakthroughs'] = {};
  const slots = body.slice(prefix.length + 18);
  characterIds.forEach((id, index) => {
    const value = alphabet.indexOf(slots[index]);
    const cards = Math.floor(value / 4);
    const stars = value % 4;
    if (!validCharacter(cards, stars)) throw new Error(invalid);
    collection[id] = cards;
    if (stars) breakthroughs[id] = stars;
  });
  if (!Object.values(collection).some(cards => cards > 0)) throw new Error(invalid);
  return { save: { diamonds, collection, breakthroughs, hasCompletedTutorial: Boolean(flags & 1) }, savedAt };
}
