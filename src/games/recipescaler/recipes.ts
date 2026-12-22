/** How an ingredient is measured: it decides which amounts it can have. */
export type Kind = 'cup' | 'spoon' | 'count' | 'metric';

export interface IngredientDef {
  name: string;
  unit: string;
  kind: Kind;
}

export interface RecipeDef {
  name: string;
  icon: string;
  ingredients: IngredientDef[];
}

/** Our own simple recipes; only the shopping list matters here. */
export const RECIPES: RecipeDef[] = [
  { name: 'Pancakes', icon: '🥞', ingredients: [
    { name: 'flour', unit: 'cup', kind: 'cup' }, { name: 'milk', unit: 'cup', kind: 'cup' }, { name: 'eggs', unit: '', kind: 'count' },
    { name: 'sugar', unit: 'tbsp', kind: 'spoon' }, { name: 'baking powder', unit: 'tsp', kind: 'spoon' },
  ] },
  { name: 'Lentil soup', icon: '🍲', ingredients: [
    { name: 'red lentils', unit: 'g', kind: 'metric' }, { name: 'stock', unit: 'ml', kind: 'metric' }, { name: 'carrots', unit: '', kind: 'count' },
    { name: 'cumin', unit: 'tsp', kind: 'spoon' }, { name: 'olive oil', unit: 'tbsp', kind: 'spoon' },
  ] },
  { name: 'Fruit salad', icon: '🍓', ingredients: [
    { name: 'apples', unit: '', kind: 'count' }, { name: 'grapes', unit: 'cup', kind: 'cup' }, { name: 'orange juice', unit: 'cup', kind: 'cup' },
    { name: 'honey', unit: 'tbsp', kind: 'spoon' },
  ] },
  { name: 'Tomato sauce', icon: '🍅', ingredients: [
    { name: 'tomatoes', unit: 'g', kind: 'metric' }, { name: 'onions', unit: '', kind: 'count' }, { name: 'garlic cloves', unit: '', kind: 'count' },
    { name: 'salt', unit: 'tsp', kind: 'spoon' }, { name: 'olive oil', unit: 'tbsp', kind: 'spoon' },
  ] },
  { name: 'Oat cookies', icon: '🍪', ingredients: [
    { name: 'oats', unit: 'cup', kind: 'cup' }, { name: 'butter', unit: 'g', kind: 'metric' }, { name: 'brown sugar', unit: 'cup', kind: 'cup' },
    { name: 'eggs', unit: '', kind: 'count' }, { name: 'cinnamon', unit: 'tsp', kind: 'spoon' },
  ] },
  { name: 'Lemonade', icon: '🍋', ingredients: [
    { name: 'lemons', unit: '', kind: 'count' }, { name: 'water', unit: 'ml', kind: 'metric' }, { name: 'sugar', unit: 'cup', kind: 'cup' },
    { name: 'mint leaves', unit: '', kind: 'count' },
  ] },
  { name: 'Veggie curry', icon: '🍛', ingredients: [
    { name: 'rice', unit: 'cup', kind: 'cup' }, { name: 'coconut milk', unit: 'ml', kind: 'metric' }, { name: 'potatoes', unit: '', kind: 'count' },
    { name: 'curry paste', unit: 'tbsp', kind: 'spoon' }, { name: 'peas', unit: 'g', kind: 'metric' },
  ] },
  { name: 'Banana bread', icon: '🍌', ingredients: [
    { name: 'bananas', unit: '', kind: 'count' }, { name: 'flour', unit: 'cup', kind: 'cup' }, { name: 'butter', unit: 'g', kind: 'metric' },
    { name: 'baking soda', unit: 'tsp', kind: 'spoon' }, { name: 'walnuts', unit: 'cup', kind: 'cup' },
  ] },
  { name: 'Smoothie', icon: '🥤', ingredients: [
    { name: 'yogurt', unit: 'cup', kind: 'cup' }, { name: 'berries', unit: 'g', kind: 'metric' }, { name: 'banana', unit: '', kind: 'count' },
    { name: 'oat milk', unit: 'ml', kind: 'metric' },
  ] },
  { name: 'Salad dressing', icon: '🥗', ingredients: [
    { name: 'olive oil', unit: 'tbsp', kind: 'spoon' }, { name: 'vinegar', unit: 'tbsp', kind: 'spoon' }, { name: 'mustard', unit: 'tsp', kind: 'spoon' },
    { name: 'honey', unit: 'tsp', kind: 'spoon' },
  ] },
  { name: 'Bread rolls', icon: '🥖', ingredients: [
    { name: 'flour', unit: 'g', kind: 'metric' }, { name: 'warm water', unit: 'ml', kind: 'metric' }, { name: 'yeast', unit: 'tsp', kind: 'spoon' },
    { name: 'salt', unit: 'tsp', kind: 'spoon' }, { name: 'eggs', unit: '', kind: 'count' },
  ] },
  { name: 'Rice bowl', icon: '🍚', ingredients: [
    { name: 'rice', unit: 'cup', kind: 'cup' }, { name: 'tofu', unit: 'g', kind: 'metric' }, { name: 'spring onions', unit: '', kind: 'count' },
    { name: 'soy sauce', unit: 'tbsp', kind: 'spoon' }, { name: 'sesame seeds', unit: 'tsp', kind: 'spoon' },
  ] },
];
