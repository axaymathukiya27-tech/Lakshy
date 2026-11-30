// Regenerates client/public/assets/ASSET_MANIFEST.json from the files actually on disk.
// Run from client/: node scripts/assets/build_manifest.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CLIENT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const size = (p) => fs.statSync(path.join(CLIENT, p)).size;
const dirFiles = (d) => fs.readdirSync(path.join(CLIENT, d), { recursive: true })
  .map((f) => `${d}/${f.replace(/\\/g, '/')}`).filter((f) => fs.statSync(path.join(CLIENT, f)).isFile());
const PH = 'https://polyhaven.com/a/', AC = 'https://ambientcg.com/view?id=';
const CC0 = { license: 'CC0 1.0', attribution: 'Not required (CC0). Credit to the source is optional.' };
const MIT = { license: 'MIT (three.js)', attribution: 'Retain the three.js MIT copyright notice when redistributing.' };
const OWN = { license: 'Project-owned', attribution: 'None' };
const L3 = 'public/assets/l3';
const CRIT = 'critical: awaited before the first frame (loadCriticalAssets)';
const tiers = (hi, lo) => ({ hi: { files: hi, bytes: hi.reduce((s, f) => s + size(f), 0) }, lo: { files: lo, bytes: lo.reduce((s, f) => s + size(f), 0) } });
const tex = (n) => tiers([`${L3}/tex/hi/${n}.jpg`], [`${L3}/tex/lo/${n}.jpg`]);
const texSet = (names) => tiers(names.map((n) => `${L3}/tex/hi/${n}.jpg`), names.map((n) => `${L3}/tex/lo/${n}.jpg`));
const both = (files) => tiers(files, files);

const activeAbove = [
  { id: 'coastal_cliff_rock', category: 'pbr-scan', source: PH + 'coastal_cliff_01', ...CC0, sourceFile: 'assets_src/raw/coastal_cliff_01/textures/', ...texSet(['rock_color', 'rock_normal']), use: 'Triplanar terrain rock (V1)', loading: CRIT, made: 'optimize_l3_assets.py build_rock()' },
  { id: 'limestone', category: 'pbr', source: AC + 'Travertine001 (desaturated, low-contrast derivative)', ...CC0, sourceFile: 'public/assets/textures/stone/Travertine001_1K-JPG_Color.jpg', ...texSet(['limestone_color']), use: 'Limestone albedo Above; muted for Below stone (V1)', loading: CRIT, made: 'optimize_l3_assets.py build_limestone()' },
  { id: 'cape_hill_hdr', category: 'hdri', retired: 'V1: replaced by the physical sky (three Sky + PMREM); files kept, not loaded', source: PH + 'cape_hill', ...CC0, sourceFile: 'public/assets/hdri/cape_hill_1k.hdr', ...tiers([`${L3}/env/cape_hill_512.hdr`], [`${L3}/env/cape_hill_256.hdr`]), use: 'PMREM environment lighting', loading: CRIT, made: 'scripts/assets/optimize_l3_assets.py (box-downsampled RGBE)' },
  { id: 'cape_hill_backdrop', category: 'hdri-backdrop', retired: 'V1: replaced by the physical sky; files kept, not loaded', source: PH + 'cape_hill (tonemapped equirect JPG; exact variant not recorded)', ...CC0, sourceFile: 'public/assets/hdri/cape_hill_backdrop.jpg', ...tiers([`${L3}/env/backdrop_hi.jpg`], [`${L3}/env/backdrop_lo.jpg`]), use: 'Sky/mountain dome', loading: CRIT, made: 'optimize_l3_assets.py' },
  { id: 'kit_promenade_loggia_dais', category: 'model', source: 'scripts/blender/prepare_enhanced_assets.py build_detailed_kit() -> assets_src/lakshya3_above_a3_kit.blend', ...OWN, ...both(['promenade', 'loggia', 'dais'].map((n) => `${L3}/models/${n}.glb`)), use: 'Promenade + water stairs (2x), loggia (2x), spire dais; named materials', loading: CRIT },
  { id: 'Concrete034', category: 'pbr', source: AC + 'Concrete034', ...CC0, sourceFile: 'public/assets/textures/concrete/', ...texSet(['concrete_color', 'concrete_normal', 'concrete_rough']), use: 'Concrete + terrain rock grain (normal map)', loading: CRIT },
  { id: 'Travertine001', category: 'pbr', source: AC + 'Travertine001', ...CC0, sourceFile: 'public/assets/textures/stone/', ...texSet(['travertine_normal', 'travertine_rough']), use: 'Limestone relief/roughness (colour map retired in V1)', loading: CRIT },
  { id: 'marble_01', category: 'pbr', source: PH + 'marble_01', ...CC0, sourceFile: 'public/assets/textures/marble/', ...texSet(['marble_color', 'marble_normal', 'marble_rough']), use: 'Marble', loading: CRIT },
  { id: 'Metal049A', category: 'pbr', source: AC + 'Metal049A', ...CC0, sourceFile: 'public/assets/textures/metal/Metal049A_1K-JPG_*', ...texSet(['titanium_normal', 'titanium_rough']), use: 'Titanium (spire)', loading: CRIT },
  { id: 'Metal008', category: 'pbr', source: AC + 'Metal008', ...CC0, sourceFile: 'public/assets/textures/metal/Metal008_1K-JPG_*', ...texSet(['bronze_normal', 'bronze_rough']), use: 'Bronze (spire, inlays)', loading: CRIT },
  { id: 'waternormals', category: 'water', source: 'https://github.com/mrdoob/three.js/blob/dev/examples/textures/waternormals.jpg', ...MIT, sourceFile: 'public/assets/textures/water/waternormals.jpg', ...tex('waternormals'), use: 'Water ripples', loading: CRIT },
  { id: 'coastal_cliff_01', category: 'model-photogrammetry', source: PH + 'coastal_cliff_01', ...CC0, sourceFile: 'public/assets/models/coastal_cliff_opt.glb', ...both([`${L3}/models/coastal_cliff.glb`]), use: 'Headland shore rock (2x)', loading: 'hi tier: critical; lo tier: deferred (after first frame)' },
  { id: 'namaqualand_cliff_01', category: 'model-photogrammetry', source: PH + 'namaqualand_cliff_01', ...CC0, sourceFile: 'public/assets/models/namaqualand_cliff_opt.glb', ...both([`${L3}/models/namaqualand_cliff.glb`]), use: 'Foreground boulders (3x)', loading: 'hi tier: critical; lo tier: deferred' },
  { id: 'fern_02', category: 'model-vegetation', source: PH + 'fern_02', ...CC0, sourceFile: 'public/assets/models/fern_opt.glb', hi: { files: [`${L3}/models/fern.glb`], bytes: size(`${L3}/models/fern.glb`) }, lo: { files: [], bytes: 0 }, use: 'Ledge ferns (5x)', loading: 'hi tier only, deferred' },
].map((a) => ({ ...a, ...(a.sourceFile && !a.sourceFile.endsWith('/') && !a.sourceFile.includes('*') ? { sourceBytes: size(a.sourceFile) } : {}) }));

const BELOW_LAZY = 'lazy: loaded only when Below is prepared (verification builds in Checkpoint B); never on the Above startup path';
const activeBelow = [
  { id: 'stone_wall', category: 'pbr-submerged', source: PH + 'stone_wall', ...CC0, sourceFile: 'public/assets/textures/submerged/', ...texSet(['seastone_normal', 'seastone_rough']), use: 'Below stone relief and seabed grain (V1: colour from limestone)', loading: BELOW_LAZY },
  { id: 'arch_monumental', category: 'model', source: 'scripts/blender/build_above_kit.py (Phase 02B kit, reused)', ...OWN, ...both(['public/assets/models/arch_monumental.glb']), use: 'Submerged processional arches (6x)', loading: BELOW_LAZY },
  { id: 'pillar_fluted', category: 'model', source: 'scripts/blender/build_above_kit.py (Phase 02B kit, reused)', ...OWN, ...both(['public/assets/models/pillar_fluted.glb']), use: 'Submerged colonnade, standing and fallen (12x)', loading: BELOW_LAZY },
  { id: 'shared_from_above', category: 'reuse', note: 'Below also reuses (no extra download): kit GLBs, cliff GLBs, travertine/bronze/titanium maps, water normals, backdrop', hi: { files: [], bytes: 0 }, lo: { files: [], bytes: 0 } },
];
const sourceNotLoaded = [
  { id: 'a2_runtime_set', note: 'Checkpoint A2 runtime assets, now optimiser inputs / rollback set; not requested by the landing', files: [
    'public/assets/hdri/cape_hill_1k.hdr', 'public/assets/hdri/cape_hill_backdrop_2k.jpg',
    ...['promenade_left', 'colonnade_loggia', 'sanctuary_dais', 'coastal_cliff_opt', 'namaqualand_cliff_opt', 'fern_opt'].map((n) => `public/assets/models/${n}.glb`),
    ...dirFiles('public/assets/textures/concrete'), ...dirFiles('public/assets/textures/stone'), ...dirFiles('public/assets/textures/marble'),
    'public/assets/textures/water/waternormals.jpg',
    ...['Metal049A_1K-JPG_NormalGL', 'Metal049A_1K-JPG_Roughness', 'Metal008_1K-JPG_NormalGL', 'Metal008_1K-JPG_Roughness'].map((n) => `public/assets/textures/metal/${n}.jpg`),
  ] },
  { id: 'source_stone_wall', note: 'Source of the tiered seastone maps', files: dirFiles('public/assets/textures/submerged') },
  { id: 'legacy_phase02b', note: 'Phase 02B kit + inputs of build_above_kit.py (arch + pillar now reused by Below)', files: [
    ...['plinth_central', 'platform_terrace'].map((n) => `public/assets/models/${n}.glb`),
    'public/assets/hdri/kloofendal_48d_partly_cloudy_puresky_1k.hdr', ...dirFiles('public/assets/models/rock_07'),
  ] },
  { id: 'unused', note: 'Never loaded', files: [
    ...['Metal008_1K-JPG_Color', 'Metal008_1K-JPG_Metalness', 'Metal049A_1K-JPG_Color', 'Metal049A_1K-JPG_Metalness'].map((n) => `public/assets/textures/metal/${n}.jpg`),
    'public/assets/hdri/cape_hill_backdrop.jpg',
  ] },
].map((g) => ({ ...g, bytes: g.files.reduce((s, f) => s + size(f), 0) }));
const rawAuthoring = ['coastal_cliff_01', 'namaqualand_cliff_01', 'fern_02'].map((id) => {
  const files = dirFiles(`assets_src/raw/${id}`);
  return { id, source: PH + id, ...CC0, dir: `assets_src/raw/${id}`, bytes: files.reduce((s, f) => s + size(f), 0), note: 'Authoring input; kept locally, not committed' };
});

const sum = (tier, pred = () => true) => activeAbove.filter((a) => !a.retired).filter(pred).reduce((s, a) => s + a[tier].bytes, 0);
const isCrit = (tier) => (a) => a.loading === CRIT || (tier === 'hi' && a.loading.startsWith('hi tier: critical'));
const manifest = {
  version: '3.2.0', checkpoint: 'V1', generatedBy: 'scripts/assets/build_manifest.mjs',
  paths: 'Relative to client/. Runtime URL = path after "public".',
  tiers: 'hi = desktop / capable devices; lo = phones, small tablets, low memory (src/lakshya3/quality.js)',
  summary: {
    criticalSceneBytes: { hi: sum('hi', isCrit('hi')), lo: sum('lo', isCrit('lo')) },
    deferredSceneBytes: { hi: sum('hi') - sum('hi', isCrit('hi')), lo: sum('lo') - sum('lo', isCrit('lo')) },
    belowLazyBytes: { hi: activeBelow.reduce((s, a) => s + a.hi.bytes, 0), lo: activeBelow.reduce((s, a) => s + a.lo.bytes, 0) },
    notLoadedBytes: sourceNotLoaded.reduce((s, g) => s + g.bytes, 0),
    note: 'Scene bytes exclude JS/CSS/fonts. Everything under public/ ships in dist/ whether loaded or not.',
  },
  activeAbove, activeBelow, sourceNotLoaded, rawAuthoring,
};
fs.writeFileSync(path.join(CLIENT, 'public/assets/ASSET_MANIFEST.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(JSON.stringify(manifest.summary, null, 1));
