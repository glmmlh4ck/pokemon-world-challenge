import { TRAINERS } from '../data/trainers/index.js';

export const TRAINER_SKIN_CATALOG = [
  { id: 'skin-red', nombre: 'Red', sprite: 'red-gen1main', price: 600, rarity: 'Épica', region: 'Kanto' },
  { id: 'skin-blue', nombre: 'Azul', sprite: 'blue-gen1champion', price: 450, rarity: 'Especial', region: 'Kanto' },
  { id: 'skin-brock', nombre: 'Brock', sprite: 'brock-gen1', price: 250, rarity: 'Básica', region: 'Kanto' },
  { id: 'skin-misty', nombre: 'Misty', sprite: 'misty-gen1', price: 250, rarity: 'Básica', region: 'Kanto' },
  { id: 'skin-giovanni', nombre: 'Giovanni', sprite: 'giovanni-gen1', price: 450, rarity: 'Especial', region: 'Kanto' },
  { id: 'skin-silver', nombre: 'Silver', sprite: 'silver-gen2', price: 400, rarity: 'Especial', region: 'Johto' },
  { id: 'skin-kris', nombre: 'Kris', sprite: 'kris-gen2', price: 300, rarity: 'Básica', region: 'Johto' },
  { id: 'skin-brendan', nombre: 'Brendan', sprite: 'brendan-gen3', price: 300, rarity: 'Básica', region: 'Hoenn' },
  { id: 'skin-may', nombre: 'May', sprite: 'may-gen3', price: 300, rarity: 'Básica', region: 'Hoenn' },
  { id: 'skin-steven-masters', nombre: 'Máximo · Traje especial', sprite: 'steven-masters', price: 650, rarity: 'Épica', region: 'Hoenn' },
  { id: 'skin-dawn', nombre: 'Dawn', sprite: 'dawn-gen4pt', price: 350, rarity: 'Básica', region: 'Sinnoh' },
  { id: 'skin-lucas', nombre: 'Lucas', sprite: 'lucas-contest', price: 350, rarity: 'Básica', region: 'Sinnoh' },
  { id: 'skin-cynthia-masters', nombre: 'Cintia · Traje especial', sprite: 'cynthia-masters', price: 700, rarity: 'Épica', region: 'Sinnoh' },
  { id: 'skin-rosa', nombre: 'Rosa', sprite: 'rosa', price: 400, rarity: 'Especial', region: 'Teselia' },
  { id: 'skin-bianca', nombre: 'Bianca', sprite: 'bianca', price: 300, rarity: 'Básica', region: 'Teselia' },
  { id: 'skin-colress', nombre: 'Acromo', sprite: 'colress', price: 450, rarity: 'Especial', region: 'Teselia' },
  { id: 'skin-calem', nombre: 'Calem', sprite: 'calem', price: 350, rarity: 'Básica', region: 'Kalos' },
  { id: 'skin-serena', nombre: 'Serena', sprite: 'serena', price: 350, rarity: 'Básica', region: 'Kalos' },
  { id: 'skin-alain', nombre: 'Alain', sprite: 'alain', price: 500, rarity: 'Épica', region: 'Kalos' },
  { id: 'skin-lillie', nombre: 'Lylia', sprite: 'lillie', price: 400, rarity: 'Especial', region: 'Alola' },
  { id: 'skin-gladion', nombre: 'Gladio', sprite: 'gladion', price: 400, rarity: 'Especial', region: 'Alola' },
  { id: 'skin-guzma', nombre: 'Guzmán', sprite: 'guzma', price: 400, rarity: 'Especial', region: 'Alola' },
  { id: 'skin-gloria', nombre: 'Gloria · Liga', sprite: 'gloria-league', price: 450, rarity: 'Especial', region: 'Galar' },
  { id: 'skin-bede', nombre: 'Berto', sprite: 'bede-leader', price: 400, rarity: 'Especial', region: 'Galar' },
  { id: 'skin-nessa', nombre: 'Nessa', sprite: 'nessa', price: 400, rarity: 'Especial', region: 'Galar' },
  { id: 'skin-piers', nombre: 'Piers', sprite: 'piers', price: 400, rarity: 'Especial', region: 'Galar' },
  { id: 'skin-leon-tower', nombre: 'Lionel · Torre', sprite: 'leon-tower', price: 650, rarity: 'Épica', region: 'Galar' },
  { id: 'skin-nemona', nombre: 'Mencía', sprite: 'nemona-v', price: 450, rarity: 'Especial', region: 'Paldea' },
  { id: 'skin-arven', nombre: 'Damián', sprite: 'arven-s', price: 400, rarity: 'Especial', region: 'Paldea' },
  { id: 'skin-geeta', nombre: 'Ságita · Traje', sprite: 'geeta', price: 500, rarity: 'Épica', region: 'Paldea' },
];

const toID = (value) => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
export const getTrainerSkinCatalog = () => TRAINER_SKIN_CATALOG;
export const getTrainerSkinById = (id) => TRAINER_SKIN_CATALOG.find((skin) => skin.id === id) || null;

export function getTrainerSkinState(skin, save) {
  const owned = (save?.collection?.avatars || []).some((entry) => toID(entry?.id || entry) === toID(skin.id));
  const affordable = Number(save?.wallet?.balance || 0) >= skin.price;
  return { owned, affordable, canPurchase: !owned && affordable, missingPB: Math.max(0, skin.price - Number(save?.wallet?.balance || 0)) };
}

export function isTrainerAvatarUnlocked(id, save) {
  if (TRAINERS.some((trainer) => trainer.id === id)) return true;
  const skin = getTrainerSkinById(id);
  return Boolean(skin && getTrainerSkinState(skin, save).owned);
}

export function getTrainerAvatarById(id) {
  return TRAINERS.find((trainer) => trainer.id === id) || getTrainerSkinById(id);
}
