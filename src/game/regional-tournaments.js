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

const gym = (id, nombre, clase, descripcion, sprite, team) => ({
  id: id + '-kanto', nombre, region: 'Kanto', clase, descripcion, sprite,
  gen9: { normal: team.map(([species, moves, item]) => set(species, moves, item || 'Leftovers')) },
});
const brock = gym('brock','Brock','Líder de Gimnasio · Roca','Líder de Ciudad Plateada.','brock-gen1', [
  ['Geodude',['Stealth Rock','Earthquake','Rock Slide','Explosion'],'Eviolite'], ['Onix',['Stealth Rock','Earthquake','Rock Slide','Body Press'],'Rocky Helmet'],
  ['Omastar',['Shell Smash','Hydro Pump','Ice Beam','Earth Power'],'White Herb'], ['Kabutops',['Swords Dance','Stone Edge','Liquidation','Aqua Jet'],'Life Orb'],
  ['Aerodactyl',['Dual Wingbeat','Stone Edge','Earthquake','Roost'],'Heavy-Duty Boots'], ['Rhyperior',['Earthquake','Stone Edge','Megahorn','Rock Polish']],
]);
const misty = gym('misty','Misty','Líder de Gimnasio · Agua','Líder de Ciudad Celeste.','misty-gen1', [
  ['Golduck',['Hydro Pump','Psychic','Ice Beam','Encore'],'Life Orb'], ['Quagsire',['Liquidation','Earthquake','Recover','Toxic']],
  ['Starmie',['Surf','Psychic','Ice Beam','Recover']], ['Gyarados',['Dragon Dance','Waterfall','Earthquake','Ice Fang']],
  ['Lapras',['Freeze-Dry','Surf','Thunderbolt','Ice Shard']], ['Milotic',['Scald','Ice Beam','Recover','Haze']],
]);
const surge = gym('surge','Lt. Surge','Líder de Gimnasio · Eléctrico','Líder de Ciudad Carmín.','ltsurge-gen1', [
  ['Raichu',['Thunderbolt','Volt Switch','Surf','Nasty Plot']], ['Electrode',['Thunderbolt','Volt Switch','Taunt','Explosion']],
  ['Magneton',['Thunderbolt','Flash Cannon','Volt Switch','Thunder Wave']], ['Electabuzz',['Thunder Punch','Ice Punch','Earthquake','Cross Chop']],
  ['Jolteon',['Thunderbolt','Volt Switch','Shadow Ball','Thunder Wave']], ['Electivire',['Wild Charge','Ice Punch','Earthquake','Cross Chop']],
]);
const erika = gym('erika','Erika','Líder de Gimnasio · Planta','Líder de Ciudad Azulona.','erika-gen1', [
  ['Victreebel',['Leaf Blade','Power Whip','Sludge Bomb','Sleep Powder']], ['Tangela',['Giga Drain','Knock Off','Sleep Powder','Leech Seed']],
  ['Vileplume',['Giga Drain','Sludge Bomb','Moonblast','Strength Sap']], ['Bellossom',['Quiver Dance','Giga Drain','Moonblast','Sleep Powder']],
  ['Tangrowth',['Power Whip','Earthquake','Knock Off','Sleep Powder']], ['Venusaur',['Giga Drain','Sludge Bomb','Earth Power','Sleep Powder']],
]);
const koga = gym('koga','Koga','Líder de Gimnasio · Veneno','Líder de Ciudad Fucsia.','koga-gen1', [
  ['Weezing',['Sludge Bomb','Will-O-Wisp','Pain Split','Toxic Spikes']], ['Muk',['Poison Jab','Knock Off','Shadow Sneak','Curse']],
  ['Crobat',['Brave Bird','U-turn','Roost','Cross Poison']], ['Toxicroak',['Gunk Shot','Drain Punch','Sucker Punch','Swords Dance']],
  ['Drapion',['Knock Off','Poison Jab','Earthquake','Toxic Spikes']], ['Scolipede',['Megahorn','Poison Jab','Earthquake','Swords Dance']],
]);
const sabrina = gym('sabrina','Sabrina','Líder de Gimnasio · Psíquico','Líder de Ciudad Azafrán.','sabrina-gen1', [
  ['Alakazam',['Psychic','Focus Blast','Shadow Ball','Recover']], ['Mr. Mime',['Psychic','Dazzling Gleam','Encore','Thunder Wave']],
  ['Espeon',['Psychic','Dazzling Gleam','Shadow Ball','Calm Mind']], ['Gardevoir',['Psychic','Moonblast','Mystical Fire','Calm Mind']],
  ['Metagross',['Meteor Mash','Zen Headbutt','Earthquake','Bullet Punch']], ['Hatterene',['Psychic','Dazzling Gleam','Mystical Fire','Calm Mind']],
]);
const blaine = gym('blaine','Blaine','Líder de Gimnasio · Fuego','Líder de Isla Canela.','blaine-gen1', [
  ['Arcanine',['Flare Blitz','Extreme Speed','Wild Charge','Close Combat']], ['Rapidash',['Flare Blitz','High Horsepower','Wild Charge','Morning Sun']],
  ['Magmortar',['Fire Blast','Thunderbolt','Focus Blast','Psychic']], ['Ninetales',['Fire Blast','Energy Ball','Will-O-Wisp','Nasty Plot']],
  ['Torkoal',['Lava Plume','Earth Power','Rapid Spin','Stealth Rock']], ['Charizard',['Flamethrower','Air Slash','Dragon Pulse','Roost']],
]);
const giovanni = gym('giovanni','Giovanni','Líder de Gimnasio · Tierra','Líder de Ciudad Verde y jefe del Team Rocket.','giovanni-gen1', [
  ['Dugtrio',['Earthquake','Stone Edge','Sucker Punch','Memento']], ['Nidoking',['Earth Power','Sludge Wave','Ice Beam','Thunderbolt']],
  ['Nidoqueen',['Earth Power','Sludge Bomb','Ice Beam','Flamethrower']], ['Golem',['Earthquake','Stone Edge','Explosion','Stealth Rock']],
  ['Rhydon',['Earthquake','Stone Edge','Megahorn','Swords Dance']], ['Rhyperior',['Earthquake','Stone Edge','Megahorn','Ice Punch']],
]);
export const KANTO_LEAGUE_STAGES = [
  { id: 'brock', label: 'Gimnasio I', title: 'Brock', subtitle: 'Especialista en Roca', trainer: brock },
  { id: 'misty', label: 'Gimnasio II', title: 'Misty', subtitle: 'Especialista en Agua', trainer: misty },
  { id: 'surge', label: 'Gimnasio III', title: 'Lt. Surge', subtitle: 'Especialista en Eléctrico', trainer: surge },
  { id: 'erika', label: 'Gimnasio IV', title: 'Erika', subtitle: 'Especialista en Planta', trainer: erika },
  { id: 'koga', label: 'Gimnasio V', title: 'Koga', subtitle: 'Especialista en Veneno', trainer: koga },
  { id: 'sabrina', label: 'Gimnasio VI', title: 'Sabrina', subtitle: 'Especialista en Psíquico', trainer: sabrina },
  { id: 'blaine', label: 'Gimnasio VII', title: 'Blaine', subtitle: 'Especialista en Fuego', trainer: blaine },
  { id: 'giovanni', label: 'Gimnasio VIII', title: 'Giovanni', subtitle: 'Especialista en Tierra', trainer: giovanni },
  { id: 'lorelei', label: 'Alto Mando I', title: 'Lorelei', subtitle: 'Especialista en Hielo', trainer: lorelei },
  { id: 'bruno', label: 'Alto Mando II', title: 'Bruno', subtitle: 'Especialista en Lucha', trainer: bruno },
  { id: 'agatha', label: 'Alto Mando III', title: 'Agatha', subtitle: 'Especialista en Fantasma', trainer: agatha },
  { id: 'lance', label: 'Alto Mando IV', title: 'Lance', subtitle: 'Maestro Dragón', trainer: lance },
  { id: 'azul', label: 'Campeón', title: 'Azul', subtitle: 'El último desafío', trainer: azul },
];

export const KANTO_TOURNAMENT_REWARD = 100;
