const COLLECTION_RANKS = [
  { id: 'bronze', name: 'Bronce', target: 10, reward: 10 },
  { id: 'silver', name: 'Plata', target: 25, reward: 20 },
  { id: 'gold', name: 'Oro', target: 50, reward: 35 },
  { id: 'platinum', name: 'Platino', target: 100, reward: 50 },
  { id: 'diamond', name: 'Diamante', target: 250, reward: 75 },
  { id: 'master', name: 'Maestro', target: 500, reward: 100 },
];

const VICTORY_RANKS = [
  { id: 'bronze', name: 'Bronce', target: 1, reward: 10 },
  { id: 'silver', name: 'Plata', target: 10, reward: 20 },
  { id: 'gold', name: 'Oro', target: 25, reward: 35 },
  { id: 'platinum', name: 'Platino', target: 50, reward: 50 },
  { id: 'diamond', name: 'Diamante', target: 100, reward: 75 },
  { id: 'master', name: 'Maestro', target: 250, reward: 100 },
];

const ordinaryCredits = (save) => (save.wallet?.transactions || [])
  .filter((tx) => tx.type === 'credit' && !tx.reference.startsWith('achievement:'));
const dailyReferences = (save) => new Set(ordinaryCredits(save)
  .filter((tx) => tx.reference.startsWith('daily:'))
  .map((tx) => tx.reference));

export const PROFILE_ACHIEVEMENTS = [
  { id: 'profile', title: 'Nuevo entrenador', icon: '🎒', description: 'Crea tu perfil de entrenador.', unlocked: (save) => Boolean(save.profile), reward: 0 },
  { id: 'first-pokemon', title: 'Mi primer compañero', icon: '⚡', description: 'Consigue tu primer Pokémon y añádelo a tu colección.', unlocked: (save) => save.collection.pokemon.length >= 1, reward: 10 },
  { id: 'collector', title: 'Coleccionista', icon: '📦', description: 'Consigue Pokémon diferentes para subir de rango.', unlocked: (save) => save.collection.pokemon.length >= 10, progress: (save) => save.collection.pokemon.length, ranks: COLLECTION_RANKS },
  { id: 'victories', title: 'Victorioso', icon: '🏆', description: 'Gana combates para ascender de rango.', unlocked: (save) => save.history.battles.filter((battle) => battle.win).length >= 1, progress: (save) => save.history.battles.filter((battle) => battle.win).length, ranks: VICTORY_RANKS },
  { id: 'first-pb', title: 'A por los PB', icon: '🪙', description: 'Consigue tus primeros Puntos de Batalla.', unlocked: (save) => ordinaryCredits(save).length >= 1, reward: 5 },
  { id: 'pb-100', title: 'Ahorro de entrenador', icon: '💰', description: 'Consigue 100 PB en recompensas de combates y desafíos.', unlocked: (save) => ordinaryCredits(save).reduce((sum, tx) => sum + tx.amount, 0) >= 100, progress: (save) => Math.min(100, ordinaryCredits(save).reduce((sum, tx) => sum + tx.amount, 0)), target: 100, reward: 20 },
  { id: 'daily-1', title: 'Rival diario', icon: '📅', description: 'Gana un Desafío Diario y consigue su recompensa.', unlocked: (save) => dailyReferences(save).size >= 1, reward: 15 },
  { id: 'daily-7', title: 'Constancia', icon: '🔥', description: 'Consigue la recompensa del Desafío Diario en siete días diferentes.', unlocked: (save) => dailyReferences(save).size >= 7, progress: (save) => Math.min(7, dailyReferences(save).size), target: 7, reward: 50 },
];

const hasReward = (save, reference) => (save.wallet?.transactions || []).some((tx) => tx.reference === reference);

export function getAchievementStates(save) {
  return PROFILE_ACHIEVEMENTS.map((item) => {
    const current = item.progress ? item.progress(save) : null;
    const earnedRanks = item.ranks ? item.ranks.filter((rank) => current >= rank.target) : [];
    const reached = earnedRanks.at(-1);
    const next = item.ranks?.find((rank) => current < rank.target) || null;
    const rewardReference = item.ranks ? null : `achievement:${item.id}:complete`;
    const rewardClaimed = item.ranks
      ? earnedRanks.every((rank) => hasReward(save, `achievement:${item.id}:${rank.id}`))
      : Boolean(item.reward && hasReward(save, rewardReference));
    return {
      ...item,
      earned: Boolean(item.unlocked(save)),
      current,
      tier: item.ranks ? (reached?.id || 'locked') : undefined,
      tierName: item.ranks ? (reached?.name || 'Sin rango') : undefined,
      next,
      nextTarget: next?.target || item.target || null,
      nextReward: next?.reward || null,
      rewardClaimed,
      earnedRanks,
    };
  });
}

// Añade automáticamente cada recompensa alcanzada; las referencias únicas impiden cobrarla dos veces.
export function awardEarnedAchievementRewards(save, timestamp = new Date().toISOString()) {
  if (!save?.profile || !save.wallet || !Array.isArray(save.wallet.transactions)) return [];
  const awarded = [];
  for (const item of PROFILE_ACHIEVEMENTS) {
    if (item.ranks) {
      const current = item.progress(save);
      for (const rank of item.ranks) {
        const reference = `achievement:${item.id}:${rank.id}`;
        if (current >= rank.target && !hasReward(save, reference)) {
          awarded.push({ id: `credit:${reference}`, type: 'credit', amount: rank.reward, reason: `Logro: ${item.title} · ${rank.name}`, reference, createdAt: timestamp });
        }
      }
    } else if (item.reward > 0 && item.unlocked(save)) {
      const reference = `achievement:${item.id}:complete`;
      if (!hasReward(save, reference)) {
        awarded.push({ id: `credit:${reference}`, type: 'credit', amount: item.reward, reason: `Logro: ${item.title}`, reference, createdAt: timestamp });
      }
    }
  }
  for (const tx of awarded) {
    save.wallet.transactions.push(tx);
    save.wallet.balance += tx.amount;
  }
  return awarded;
}
