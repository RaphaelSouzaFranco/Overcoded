import { RECIPES } from '../config/recipes.js';

export function makeIngredient(type, team = null) {
  return { kind: 'ing', type, team };
}

export function makeDeliveredFolder(recipeId, team = null) {
  return { kind: 'deliveredFolder', recipeId, team };
}

export function makePCJob(firstType, team = null) {
  const job = { kind: 'pcJob', items: [firstType], recipeId: null, progress: 0, ready: false, team };
  refreshPCJobRecipe(job);
  return job;
}

export function isItemOwnedByOtherTeam(item, playerTeam) {
  return Boolean(item && item.team && playerTeam && item.team !== playerTeam);
}

export function getRecipeById(id) {
  return RECIPES.find(r => r.id === id);
}

// Verifica se o conjunto de ingredientes 'items' pode ser usado em alguma receita
export function matchesAnyRecipePrefix(items) {
  return RECIPES.some(rec => items.every(it => rec.reqs.includes(it)));
}

// Encontra receita exatamente igual ao conjunto de ingredientes
export function findExactRecipe(items) {
  return (
    RECIPES.find(
      rec =>
        rec.reqs.length === items.length &&
        rec.reqs.every(req => items.includes(req))
    ) || null
  );
}

export function refreshPCJobRecipe(job) {
  const exact = findExactRecipe(job.items);
  if (exact) {
    if (job.recipeId !== exact.id) {
      job.recipeId = exact.id;
      job.progress = Math.min(job.progress, 0.35);
      job.ready = false;
    }
  } else {
    job.recipeId = null;
    job.progress = 0;
    job.ready = false;
  }
}

// Permite adicionar um ingrediente a um PC (inclusive evoluir receita menor para maior!)
export function canAddIngredientToPC(job, ingType) {
  if (!job || job.kind !== 'pcJob') return false;
  if (job.items.includes(ingType)) return false;
  const nextItems = [...job.items, ingType];
  return matchesAnyRecipePrefix(nextItems);
}

export function addIngredientToPC(job, ingType) {
  job.items.push(ingType);
  refreshPCJobRecipe(job);
}
