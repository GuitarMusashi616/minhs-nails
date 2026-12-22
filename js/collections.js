// Starting sets for the Atelier and Kids sites. The Original site uses catalog/designs.json.
// Five nails per set, thumb to pinky: [design, base color, art color, finish].
const sets = (theme, rows) => rows.map(([name, description, shape, length, ...nails]) => ({
  id: name.toLowerCase().replace(/[^a-z]+/g, '-'), name, theme, description, shape, length, sample: true,
  nails: nails.map(([design, a, b = '#FFFFFF', finish = 'gloss']) => ({ design, a, b, finish })),
}));

const pearl = ['solid', '#F3E9E1'], garnet = ['solid', '#6A1226'], rose = ['solid', '#D9A5A0'], navy = ['solid', '#17203F'];
export const atelierSets = [
  ...sets('Timeless', [
    ['Pearl French', 'A slim ivory tip over sheer blush.', 'almond', 'short', ...Array(5).fill(['french', '#EBCDBE', '#FBF7F0'])],
    ['Garnet', 'One deep, polished red on every nail.', 'round', 'short', ...Array(5).fill(garnet)],
  ]),
  ...sets('Artistic', [
    ['Carrara', 'Hand-veined marble beside warm pearl.', 'almond', 'medium', pearl, ['marble', '#F4F2EE', '#7D8288'], pearl, ['marble', '#F4F2EE', '#7D8288'], pearl],
    ['White garden', 'Small white blossoms on dusky rose.', 'round', 'short', rose, ['daisy', '#D9A5A0', '#FFFFFF'], rose, ['daisy', '#D9A5A0', '#FFFFFF'], rose],
    ['Amber shell', 'Tortoiseshell accents with espresso.', 'square', 'short', ['solid', '#4A2C20'], ['tortoise', '#C77A2B', '#2A130B'], ['solid', '#4A2C20'], ['tortoise', '#C77A2B', '#2A130B'], ['solid', '#4A2C20']],
  ]),
  ...sets('Occasion', [
    ['Evening emerald', 'A band of light moving through deep green.', 'almond', 'medium', ...Array(5).fill(['cateye', '#0B3B30', '#9FE0C4'])],
    ['Champagne toast', 'Fine gold shimmer fading into blush.', 'almond', 'short', ['solid', '#EBCDBE'], ['glitterfade', '#EBCDBE', '#C9A55C'], ['solid', '#EBCDBE'], ['glitterfade', '#EBCDBE', '#C9A55C'], ['solid', '#EBCDBE']],
    ['Midnight silver', 'Navy lacquer with one silver-dusted nail.', 'square', 'short', navy, navy, navy, ['glitterfade', '#17203F', '#C4C9D1'], navy],
  ]),
];

export const kidsSets = sets('Kids', [
  ['Rainbow party', 'Every finger gets its own color.', 'round', 'short', ['dots', '#E63B7A', '#FFFFFF'], ['stars', '#F2703A', '#FFF3B0'], ['hearts', '#FFD23F', '#E63B7A'], ['dots', '#3CB878', '#FFFFFF'], ['stars', '#3D8BF5', '#FFFFFF']],
  ['Outer space', 'Bright stars and purple sparkle.', 'round', 'short', ['stars', '#17203F', '#FFD23F'], ['solid', '#6B3A92', '#FFFFFF', 'glitter'], ['stars', '#6B3A92', '#FFFFFF'], ['aura', '#17203F', '#A9D2EF'], ['stars', '#17203F', '#FFFFFF']],
  ['Cherry pop', 'Juicy cherries and picnic checks.', 'round', 'short', ['solid', '#E0223F'], ['cherries', '#FFF6EC', '#E0223F'], ['gingham', '#FFFFFF', '#E0223F'], ['cherries', '#BCE5D3', '#E0223F'], ['dots', '#E0223F', '#FFFFFF']],
  ['Race day', 'Checkered flags and hot flames.', 'round', 'short', ['checker', '#FFFFFF', '#17151A'], ['flames', '#17151A', '#F2703A'], ['solid', '#E0223F'], ['checker', '#FFFFFF', '#17151A'], ['flames', '#FFD23F', '#E0223F']],
  ['Daisy day', 'White daisies on bright, sunny colors.', 'round', 'short', ['solid', '#FFD23F'], ['daisy', '#7CC5F5', '#FFFFFF'], ['solid', '#7ACB7A'], ['daisy', '#EE86A2', '#FFFFFF'], ['solid', '#CDB8EC']],
  ['Snow day', 'Icy blues and falling snowflakes.', 'round', 'short', ['snowflake', '#3D8BF5', '#FFFFFF'], ['solid', '#C4E6FA', '#FFFFFF', 'glitter'], ['snowflake', '#7CC5F5', '#FFFFFF'], ['dots', '#3D8BF5', '#FFFFFF'], ['snowflake', '#CDB8EC', '#FFFFFF']],
]);
export const kidsDesigns = ['solid', 'hearts', 'stars', 'dots', 'daisy', 'cherries', 'bow', 'snowflake', 'checker', 'gingham', 'flames', 'swirl'];
export const kidsColors = [
  ['Strawberry', '#E0223F'], ['Bubblegum', '#EE86A2'], ['Hot pink', '#E63B7A'], ['Orange', '#F2703A'], ['Sunshine', '#FFD23F'],
  ['Lime', '#A5D64C'], ['Grass', '#3CB878'], ['Mint', '#BCE5D3'], ['Sky', '#7CC5F5'], ['Blueberry', '#3D6BE5'],
  ['Lavender', '#CDB8EC'], ['Grape', '#7B45B5'], ['Marshmallow', '#FFFFFF'], ['Silver', '#C4C9D1'], ['Space', '#17203F'],
].map(([name, value]) => ({ name, value }));

// How each site sets up the shared designer in js/app.js.
export const sites = {
  original: { saved: 'nbm.design', sets: (published) => published },
  // Minh's own photos show here too, ahead of the sample sets.
  atelier: {
    saved: 'nbm.design.atelier', sets: (published) => [...published.filter((d) => !d.sample), ...atelierSets],
    designs: ['solid', 'french', 'ombre', 'marble', 'glitterfade', 'cateye', 'tortoise', 'swirl', 'daisy', 'aura', 'dots', 'snowflake'],
  },
};
