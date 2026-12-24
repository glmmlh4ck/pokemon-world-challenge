import azul from '../data/trainers/azul.json';
import lance from '../data/trainers/lance.json';

const IVS = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };
const EVS = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
const set = (species, moves, item = 'Leftovers') => ({
  species, name: '', gender: '', item, level: 50, nature: 'Serious',
  ivs: { ...IVS }, evs: { ...EVS }, moves,
});

const lorelei = {
  id: 'lorelei-kanto', nombre: 'Lorelei', region: 'Kanto', clase: 'Alto Mando · Hielo',
  descripcion: 'La especialista de tipo Hielo del Alto Mando de Kanto.',
  sprite: 'lorelei-gen1',
  gen9: { normal: [
    set('Dewgong', ['Ice Beam', 'Surf', 'Encore', 'Rest'], 'Leftovers'),
    set('Cloyster', ['Icicle Spear', 'Shell Smash', 'Rock Blast', 'Ice Shard'], 'White Herb'),
    set('Slowbro', ['Scald', 'Psychic', 'Slack Off', 'Thunder Wave'], 'Rocky Helmet'),
    set('Jynx', ['Ice Beam', 'Psychic', 'Lovely Kiss', 'Focus Blast'], 'Focus Sash'),
    set('Lapras', ['Freeze-Dry', 'Surf', 'Thunderbolt', 'Ice Shard'], 'Assault Vest'),
    set('Articuno', ['Ice Beam', 'Hurricane', 'Roost', 'U-turn'], 'Heavy-Duty Boots'),
  ] },
};
const bruno = {
  id: 'bruno-kanto', nombre: 'Bruno', region: 'Kanto', clase: 'Alto Mando · Lucha',
  descripcion: 'El especialista de tipo Lucha del Alto Mando de Kanto.',
  sprite: 'bruno-gen1',
  gen9: { normal: [
    set('Onix', ['Stealth Rock', 'Earthquake', 'Rock Slide', 'Body Press'], 'Eviolite'),
    set('Hitmonlee', ['Close Combat', 'Knock Off', 'Stone Edge', 'Fake Out'], 'Life Orb'),
    set('Hitmonchan', ['Drain Punch', 'Ice Punch', 'Thunder Punch', 'Mach Punch'], 'Assault Vest'),
    set('Onix', ['Earthquake', 'Stone Edge', 'Dragon Tail', 'Stealth Rock'], 'Rocky Helmet'),
    set('Poliwrath', ['Close Combat', 'Liquidation', 'Ice Punch', 'Bulk Up'], 'Leftovers'),
    set('Machamp', ['Close Combat', 'Knock Off', 'Bullet Punch', 'Stone Edge'], 'Flame Orb'),
  ] },
};
const agatha = {
  id: 'agatha-kanto', nombre: 'Agatha', region: 'Kanto', clase: 'Alto Mando · Fantasma',
  descripcion: 'La veterana especialista en Pokémon de tipo Fantasma y Veneno.',
  sprite: 'agatha-gen1',
  gen9: { normal: [
    set('Gengar', ['Shadow Ball', 'Sludge Bomb', 'Focus Blast', 'Thunderbolt'], 'Life Orb'),
    set('Golbat', ['Brave Bird', 'Roost', 'Toxic', 'U-turn'], 'Eviolite'),
    set('Haunter', ['Shadow Ball', 'Sludge Bomb', 'Thunderbolt', 'Destiny Bond'], 'Focus Sash'),
    set('Arbok', ['Gunk Shot', 'Earthquake', 'Sucker Punch', 'Coil'], 'Black Sludge'),
    set('Weezing', ['Sludge Bomb', 'Flamethrower', 'Will-O-Wisp', 'Pain Split'], 'Black Sludge'),
    set('Gengar', ['Shadow Ball', 'Sludge Wave', 'Focus Blast', 'Nasty Plot'], 'Focus Sash'),
  ] },
};

export const KANTO_LEAGUE_STAGES = [
  { id: 'lorelei', label: 'Alto Mando I', title: 'Lorelei', subtitle: 'Especialista en Hielo', trainer: lorelei },
  { id: 'bruno', label: 'Alto Mando II', title: 'Bruno', subtitle: 'Especialista en Lucha', trainer: bruno },
  { id: 'agatha', label: 'Alto Mando III', title: 'Agatha', subtitle: 'Especialista en Fantasma', trainer: agatha },
  { id: 'lance', label: 'Alto Mando IV', title: 'Lance', subtitle: 'Maestro Dragón', trainer: lance },
  { id: 'azul', label: 'Campeón', title: 'Azul', subtitle: 'El último desafío', trainer: azul },
];

export const KANTO_TOURNAMENT_REWARD = 100;
