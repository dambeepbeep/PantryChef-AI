import type { GenerateRecipeInput, RecipeOutput } from './schema';

/*
 * Word-based checks on AI recipes, in English and Bahasa Melayu.
 * They catch known foods by name. They cannot prove a recipe is safe, so the interface still tells cooks to check labels.
 * When unsure, prefer blocking a harmless recipe over showing a harmful one.
 */
type Group = { terms: string[]; safe?: string[] };
const list = (value: string) => value.split(',').map(item => item.trim()).filter(Boolean);
const group = (terms: string, safe = ''): Group => ({ terms: list(terms), safe: list(safe) });

const groups = {
  peanut: group('peanut, groundnut, monkey nut, kacang tanah, mentega kacang, kuah kacang, satay, sate'),
  treenut: group('nut, almond, cashew, walnut, pecan, pistachio, hazelnut, macadamia, candlenut, praline, marzipan, nutella, pesto, gajus, badam, kacang pain, buah keras'),
  dairy: group('milk, dairy, butter, buttermilk, cheese, cheeseburger, cream, yogurt, yoghurt, ghee, whey, casein, lactose, paneer, custard, mozzarella, parmesan, cheddar, feta, ricotta, mascarpone, halloumi, brie, creme fraiche, bechamel, susu, mentega, keju, krim, dadih, tenusu, minyak sapi',
    'coconut milk, almond milk, soy milk, soya milk, oat milk, rice milk, cashew milk, nut milk, coconut cream, cashew cream, coconut yogurt, coconut yoghurt, soy yogurt, peanut butter, almond butter, cashew butter, nut butter, cocoa butter, apple butter, butter lettuce, butter bean, cream of tartar, susu kelapa, susu soya, susu badam, susu oat, krim kelapa, mentega kacang'),
  egg: group('egg, yolk, mayonnaise, mayo, meringue, aioli, omelette, omelet, frittata, quiche, albumen, hollandaise, telur, mayones, mayonis', 'egg replacer, egg substitute, flax egg, chia egg'),
  fish: group('fish, fishcake, fishball, seafood, salmon, tuna, cod, tilapia, sardine, anchovy, mackerel, haddock, trout, snapper, seabass, sea bass, catfish, halibut, bonito, dashi, roe, caviar, worcestershire, ikan, bilis, tongkol, kembung, siakap, budu, sardin, tenggiri, makanan laut'),
  shellfish: group('shellfish, seafood, prawn, shrimp, crab, lobster, crayfish, langoustine, scampi, krill, clam, cockle, mussel, oyster, scallop, abalone, squid, octopus, cuttlefish, calamari, belacan, udang, ketam, kerang, kupang, tiram, sotong, kepah, lala, cencaluk, makanan laut',
    'oyster mushroom, cendawan tiram'),
  soy: group('soy, soya, soybean, tofu, tempeh, tempe, miso, edamame, tamari, teriyaki, hoisin, tauhu, kicap, taucu, fucuk, kacang soya'),
  gluten: group('gluten, wheat, flour, bread, breadcrumb, panko, pasta, spaghetti, macaroni, lasagna, lasagne, penne, fettuccine, noodle, ramen, udon, couscous, bulgur, barley, rye, malt, semolina, seitan, oat, tortilla, cracker, biscuit, cookie, pastry, naan, pita, baguette, chapati, soy sauce, teriyaki, hoisin, beer, tepung, gandum, barli, roti, mi, mee, kicap, biskut, kek',
    'rice flour, corn flour, tapioca flour, potato flour, almond flour, coconut flour, chickpea flour, buckwheat flour, rice noodle, glass noodle, rice pasta, corn pasta, corn tortilla, rice cracker, rice paper, tepung beras, tepung jagung, tepung ubi, tepung ubi kayu, tepung ubi kentang, tepung kanji, tepung pulut, mi beras'),
  sesame: group('sesame, tahini, hummus, halva, gingelly, bijan'),
  coconut: group('coconut, kelapa, santan, desiccated coconut, kerisik'),
  meat: group('meat, meatball, beef, steak, chicken, lamb, mutton, pork, duck, turkey, veal, venison, goat, rabbit, ham, bacon, sausage, salami, pepperoni, chorizo, prosciutto, pancetta, lard, tallow, suet, gelatin, gelatine, bone broth, ayam, daging, itik, kambing, lembu, kerbau, sosej, bebola daging, babi, khinzir',
    'coconut meat, daging kelapa, duck egg, goat cheese, goat milk, goats milk, goats cheese, telur ayam, telur itik, susu kambing, susu lembu, beef tomato'),
  honey: group('honey, madu'),
  haram: group('pork, ham, bacon, lard, pancetta, prosciutto, salami, pepperoni, chorizo, gelatin, gelatine, alcohol, wine, beer, rum, vodka, whisky, whiskey, brandy, cognac, bourbon, tequila, liqueur, champagne, prosecco, sherry, vermouth, mirin, sake, soju, cider, babi, khinzir, arak, wain, bir, tuak, alkohol',
    'turkey ham, chicken ham, beef ham, turkey bacon, chicken bacon, beef bacon, beef salami, chicken salami, beef pepperoni, chicken pepperoni, halal gelatin, halal gelatine, halal mirin, ginger beer, root beer, cider vinegar, for the sake of, tanpa alkohol, non alcoholic')
} satisfies Record<string, Group>;
type GroupName = keyof typeof groups;

const diets: Record<GenerateRecipeInput['diet'], GroupName[]> = {
  none: [], halal: ['haram'], 'gluten-free': ['gluten'],
  vegetarian: ['meat', 'fish', 'shellfish'], vegan: ['meat', 'fish', 'shellfish', 'dairy', 'egg', 'honey']
};
const allergyGroups: GroupName[] = ['peanut', 'treenut', 'dairy', 'egg', 'fish', 'shellfish', 'soy', 'gluten', 'sesame', 'coconut', 'meat'];
const noAllergy = new Set(['none', 'no', 'nil', 'n/a', 'na', '-', 'tiada', 'tidak', 'tiada alahan']);

/** Lower-cases text and turns sentence breaks into "|", so phrases never match across two foods. */
function normalise(value: string) {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/['’]/g, '').replace(/[-‐‑–/&_]/g, ' ').replace(/[^\p{L}\p{N}\s]/gu, ' | ').replace(/\s+/g, ' ').trim();
}
function termPattern(term: string) {
  const words = normalise(term).split(' ').map(word => word.replace(/\|/g, '\\|'));
  let last = words.pop() ?? '';
  if (last.length > 4 && last.endsWith('ies')) last = `${last.slice(0, -3)}y`;
  else if (last.length > 4 && /(sh|ch|x|ss|o)es$/.test(last)) last = last.slice(0, -2);
  else if (last.length > 3 && last.endsWith('s') && !last.endsWith('ss')) last = last.slice(0, -1);
  const ending = last.endsWith('y') ? `${last.slice(0, -1)}(?:y|ie|ies)` : `${last}(?:s|es|nya)?`;
  return [...words, ending].join(' ');
}
const anyOf = (terms: string[]) => `(?:${[...terms].sort((a, b) => b.length - a.length).map(termPattern).join('|')})`;
const whole = (pattern: string) => new RegExp(`(?<![\\p{L}\\p{N}])${pattern}(?![\\p{L}\\p{N}])`, 'gu');

function compile({ terms, safe = [] }: Group, name?: GroupName) {
  const food = anyOf(terms);
  const ignore = [`${food} free`, `(?:no|without|tanpa|tiada|bebas|bebas daripada) ${food}`];
  if (safe.length) ignore.unshift(anyOf(safe));
  if (name === 'gluten') ignore.unshift('gluten free(?: [\\p{L}\\p{N}]+){0,2}', 'bebas gluten', 'tanpa gluten');
  if (name && ['meat', 'fish', 'shellfish', 'dairy', 'egg', 'haram'].includes(name)) ignore.unshift(`(?:vegan|plant based) (?:[\\p{L}\\p{N}]+ )?${food}`);
  if (name && ['meat', 'fish', 'shellfish'].includes(name)) ignore.unshift(`(?:vegetarian|meatless|mock) (?:[\\p{L}\\p{N}]+ )?${food}`);
  const ignored = ignore.map(whole); const found = whole(food);
  return (text: string) => ignored.reduce((left, pattern) => left.replace(pattern, ' | '), text).match(found)?.[0];
}
const matchers = Object.fromEntries((Object.keys(groups) as GroupName[]).map(name => [name, compile(groups[name], name)])) as Record<GroupName, (text: string) => string | undefined>;

/** Splits answers like "allergic to kiwi and egg" into single foods and drops answers that mean "none". */
function realAllergies(allergies: string[]) {
  const foods = allergies.filter(allergy => !noAllergy.has(allergy.trim().toLowerCase())).flatMap(allergy => allergy.toLowerCase().split(/\s+(?:and|or|dan|atau)\s+|[&/;+]/))
    .map(food => food.replace(/\b(?:allergic to|allergy|allergies|alahan|alergi|alah)\b/g, ' ').replace(/\s+/g, ' ').trim())
    .filter(food => /[\p{L}\p{N}]/u.test(food) && !noAllergy.has(food));
  return [...new Set(foods)];
}
function groupsForAllergy(allergy: string): GroupName[] {
  const text = normalise(allergy);
  const names = allergyGroups.filter(name => whole(anyOf(groups[name].terms)).test(text));
  // "Nuts" and "kacang" are commonly used for both peanuts and tree nuts.
  if (whole('(?:nuts?|kacang|kekacang)').test(text)) names.push('peanut', 'treenut');
  return [...new Set(names)];
}
export type Conflict = { found: string; rule: string };
function allergyChecks(allergy: string) {
  const names = groupsForAllergy(allergy); const text = normalise(allergy);
  // A known food uses its group, which knows that coconut milk is not milk. Anything else is also matched by name.
  const known = names.some(name => new RegExp(`^${anyOf(groups[name].terms)}$`, 'u').test(text));
  return [...(known ? [] : [compile({ terms: [allergy] })]), ...names.map(name => matchers[name])];
}
function rules(input: GenerateRecipeInput) {
  return [
    { rule: input.diet as string, checks: diets[input.diet].map(name => matchers[name]) },
    ...realAllergies(input.allergies).map(allergy => ({ rule: allergy, checks: allergyChecks(allergy) }))
  ];
}
function firstMatch(checks: ((text: string) => string | undefined)[], text: string) {
  for (const check of checks) { const found = check(text); if (found) return found; }
}
/** Foods in a generated recipe that break the cook's diet or allergies, one per rule. */
export function findConflicts(recipe: RecipeOutput, input: GenerateRecipeInput): Conflict[] {
  const text = normalise([recipe.title, recipe.story, ...recipe.ingredients.flatMap(item => [item.name, item.quantity, item.substitution ?? '']), ...recipe.steps, ...recipe.chefTips].join(' | '));
  return rules(input).flatMap(({ rule, checks }) => { const found = firstMatch(checks, text); return found ? [{ found, rule }] : []; });
}
/** Ingredients the cook typed that clash with their own diet or allergies. */
export function findInputConflicts(input: GenerateRecipeInput): Conflict[] {
  const active = rules(input);
  return input.ingredients.flatMap(ingredient => active.filter(({ checks }) => firstMatch(checks, normalise(ingredient))).map(({ rule }) => ({ found: ingredient, rule })));
}
export type SafetyChecks = { diet: GenerateRecipeInput['diet']; allergies: string[]; nameOnly: string[] };
export function describeChecks(input: GenerateRecipeInput): SafetyChecks {
  const allergies = realAllergies(input.allergies);
  return { diet: input.diet, allergies, nameOnly: allergies.filter(allergy => !groupsForAllergy(allergy).length) };
}
