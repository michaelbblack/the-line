// The businesses that move in behind the hoardings, all invented. Those with a picture of their own stand elsewhere in the city too.
/** name, Arabic, what it says, background, ink, second colour (index in TONE), mark, picture on the brand sheet (brand-plan.js) if it has one */
export const FIRMS = [
  ['Khubz & Crumb', 'قريباً', 'Bread from six every morning', '#f5ead4', '#7a3a1a', 0, 'loaf', 1], ['Straight Edge', 'قريباً', 'Short back and skies', '#191512', '#f0e2c6', 4, 'moon', 3],
  ['Paw Level', 'عيادة الأليف', 'Vet. Grooming. Dignity.', '#f2c230', '#22201a', 2, 'paw'], ['Last 500', 'قريباً', 'The last five hundred metres', '#101014', '#ffc21a', 2, 'grid', 14],
  ['Molar Studio', 'استوديو الأسنان', 'Dentists who explain things', '#bfe3df', '#0e4a52', 1, 'drop'], ['The Long Read', 'قريباً', 'Books, old and older', '#e3a51f', '#1d3354', 2, 'book', 7],
  ['Canopy & Vine', 'قريباً', 'Flowers grown two decks down', '#f3ecda', '#3f5a30', 3, 'flower', 11], ['Overhang', 'جرف', 'Climb before work', '#2b2f38', '#ff8a3c', 4, 'peaks'],
  ['Sadu Stitch', 'قريباً', 'Taken in, let out, made good', '#8a1c20', '#f6efe2', 0, 'thread', 5], ['Long Noodle', 'نودلز طويلة', 'Pulled while you watch', '#d8321f', '#fff3dc', 2, 'waves'],
  ['Tamra', 'قريباً', 'Dates, pressed and poured', '#e0186c', '#ffb52e', 2, 'cone', 9], ['Glide Works', 'قريباً', 'We mend what you were told to replace', '#16213d', '#f2e6cc', 2, 'cog', 4],
  ['Little Horizons', 'قريباً', 'Places from one year old', '#fdf6e9', '#6a4fb0', 1, 'dunes', 6], ['Maqam Room', 'غرفة المقام', 'Learn the oud by winter', '#3b1d4a', '#f3c98b', 4, 'strings'],
  ['Module Makers', 'قريباً', 'Bring a drawing, leave with a part', '#0f4989', '#ffffff', 5, 'pot', 10], ['Salt to Sip', 'قريباً', 'Bring your own bottle', '#f1ebdd', '#1f4fa8', 5, 'leaf', 12],
  ['Cinema Petite', 'سينما صغيرة', 'Thirty seats. Real curtains.', '#7a0f22', '#ffdf9e', 0, 'rays'], ['Warp', 'سدى', 'Carpets with a past', '#8a3a22', '#f6e2c0', 1, 'weave'],
  ['Gearshed', 'كراج الدراجات', 'Bicycles for a city with no cars', '#0f6a5f', '#f5f0e0', 2, 'wheel'], ['Blank Wall', 'جدار أبيض', 'A gallery. Bring opinions.', '#f5f3ee', '#151515', 4, 'square'],
  ['Inkwell', 'محبرة', 'Paper, pens, patience', '#1d2c6b', '#f7f1de', 2, 'nib'], ['Saffron Lab', 'مختبر الزعفران', 'Spices weighed to the gram', '#e88a12', '#3a1206', 4, 'star'],
  ['Deep End', 'العمق', 'Swimming lessons for grown-ups', '#1276a8', '#eafaff', 5, 'rings'], ['Shifa Apothecary', 'قريباً', 'Open when it matters', '#0e3b2b', '#f0e4c4', 0, 'cross', 2],
];
for (const f of FIRMS) f.logo = f[7] ?? -1;
