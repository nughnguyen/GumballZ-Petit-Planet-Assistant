/**
 * Tên/nhãn hiển thị vi/en cho dữ liệu trồng cây (cropPlantingData/cropPlanting).
 * Tên tiếng Trung gốc là khóa tra cứu/icon, không render trực tiếp.
 */
import type { FertilizerMaterialDef, FertilizerTypeDef, MarketPlanResult, RecommendedFertilizerCombo } from './cropPlanting';
import type { MutantColorTag, PlantingLevelDef } from './cropPlantingData';

function isVi(language: string): boolean {
  return language.toLowerCase().startsWith('vi');
}

const CROP_NAMES: Readonly<Record<string, { vi: string; en: string }>> = {
  "120006": { vi: "Dưa lưới", en: "Melon" },
  "120025": { vi: "Lúa gạo", en: "Rice" },
  "120038": { vi: "Khoai tây", en: "Potato" },
  "120052": { vi: "Dứa", en: "Pineapple" },
  "120066": { vi: "Bắp cải", en: "Cabbage" },
  "120080": { vi: "Ớt chuông", en: "Pepper" },
  "120094": { vi: "Ngô", en: "Corn" },
  "120108": { vi: "Dâu tây", en: "Strawberry" },
  "120122": { vi: "Dưa chuột", en: "Cucumber" },
  "120136": { vi: "Cà rốt", en: "Carrot" },
  "120150": { vi: "Cà tím", en: "Eggplant" },
  "120164": { vi: "Tỏi", en: "Garlic" },
  "120178": { vi: "Thanh long", en: "Dragon Fruit" },
  "120206": { vi: "Việt quất", en: "Blueberry" },
  "30212": { vi: "Lúa mì", en: "Wheat" },
  "30213": { vi: "Cà chua", en: "Tomato" },
  "30259": { vi: "Chanh dây", en: "Passion Fruit" },
};

const INDUCE_PLANT_NAMES: Readonly<Record<string, { vi: string; en: string }>> = {
  "中灌木丛": { vi: "Bụi cây vừa", en: "Medium Shrub" },
  "丰硕土豆": { vi: "Khoai tây dồi dào", en: "Plump Potato" },
  "丰硕小麦": { vi: "Lúa mì dồi dào", en: "Plump Wheat" },
  "丰硕水稻": { vi: "Lúa gạo dồi dào", en: "Plump Rice" },
  "丰硕甜瓜": { vi: "Dưa lưới dồi dào", en: "Plump Melon" },
  "丰硕番茄": { vi: "Cà chua dồi dào", en: "Plump Tomato" },
  "丰硕百香果": { vi: "Chanh dây dồi dào", en: "Plump Passion Fruit" },
  "丰硕茄子": { vi: "Cà tím dồi dào", en: "Plump Eggplant" },
  "丰硕蓝莓": { vi: "Việt quất dồi dào", en: "Plump Blueberry" },
  "丰硕辣椒": { vi: "Ớt chuông dồi dào", en: "Plump Pepper" },
  "丰硕黄瓜": { vi: "Dưa chuột dồi dào", en: "Plump Cucumber" },
  "南天竹丛": { vi: "Bụi nam thiên trúc", en: "Heavenly Bamboo Shrub" },
  "南天竹丛苗": { vi: "Cây con nam thiên trúc", en: "Nandina Sapling" },
  "土豆": { vi: "Khoai tây", en: "Potato" },
  "堇紫雏菊": { vi: "Cúc họa mi tím violet", en: "Violet Daisy" },
  "塔法花树": { vi: "Cây hoa Taffeh", en: "Taffeh Flower Tree" },
  "大灌木丛": { vi: "Bụi cây lớn", en: "Large Shrub" },
  "奇异卷心菜丛": { vi: "Bụi bắp cải kỳ lạ", en: "Strange Cabbage Bush" },
  "奇异土豆": { vi: "Khoai tây kỳ lạ", en: "Strange Potato" },
  "奇异大蒜": { vi: "Tỏi kỳ lạ", en: "Strange Garlic" },
  "奇异小麦": { vi: "Lúa mì kỳ lạ", en: "Strange Wheat" },
  "奇异水稻": { vi: "Lúa gạo kỳ lạ", en: "Strange Rice" },
  "奇异玉米": { vi: "Ngô kỳ lạ", en: "Strange Corn" },
  "奇异甜瓜": { vi: "Dưa lưới kỳ lạ", en: "Strange Melon" },
  "奇异番茄": { vi: "Cà chua kỳ lạ", en: "Strange Tomato" },
  "奇异百香果": { vi: "Chanh dây kỳ lạ", en: "Strange Passion Fruit" },
  "奇异茄子": { vi: "Cà tím kỳ lạ", en: "Strange Eggplant" },
  "奇异菠萝": { vi: "Dứa kỳ lạ", en: "Strange Pineapple" },
  "奶桃小丽花": { vi: "Thược dược nhỏ hồng đào sữa", en: "Blush Dwarf Dahlia" },
  "奶黄小丽花": { vi: "Thược dược nhỏ kem", en: "Cream Dwarf Dahlia" },
  "奶黄月季": { vi: "Hoa hồng nguyệt quý kem", en: "Cream Mooncycle Rose" },
  "嫣夜紫罗兰": { vi: "Hoa stock hoàng hôn", en: "Twilight Stock" },
  "嫣紫小丽花": { vi: "Thược dược nhỏ tím thạch anh", en: "Amethyst Dwarf Dahlia" },
  "寒霜冰凌花": { vi: "Hoa adonis đông trắng sương", en: "Frostwhite Winter Adonis" },
  "小南天竹丛": { vi: "Bụi nam thiên trúc nhỏ", en: "Small Nandina Bush" },
  "小栀子花丛": { vi: "Bụi dành dành nhỏ", en: "Small Gardenia Bush" },
  "小灌木丛": { vi: "Bụi cây nhỏ", en: "Small Shrub" },
  "小麦": { vi: "Lúa mì", en: "Wheat" },
  "山莓丛": { vi: "Bụi mâm xôi núi", en: "Mountain Raspberry Bush" },
  "摇蓝百子莲": { vi: "Hoa thanh anh xanh nôi", en: "Baby Blue Agapanthus" },
  "星什紫罗兰": { vi: "Hoa stock sao đêm", en: "Nightstar Stock" },
  "星漫风铃草": { vi: "Hoa chuông ren sao", en: "Starlace Bellflower" },
  "杉树": { vi: "Cây linh sam", en: "Fir Tree" },
  "杜鹃花丛": { vi: "Bụi đỗ quyên", en: "Azalea Bush" },
  "栀子花丛苗": { vi: "Cây con dành dành", en: "Gardenia Sapling" },
  "橘朱顶红": { vi: "Hoa loa kèn đỏ cam", en: "Orange Amaryllis" },
  "橙冰凌花": { vi: "Hoa adonis đông cam", en: "Orange Winter Adonis" },
  "橙小丽花": { vi: "Thược dược nhỏ cam", en: "Orange Dwarf Dahlia" },
  "橙美人蕉": { vi: "Hoa dong riềng cam", en: "Orange Canna" },
  "水稻": { vi: "Lúa gạo", en: "Rice" },
  "沙漠玫瑰丛": { vi: "Bụi sứ sa mạc", en: "Desert Rose Shrub" },
  "浅紫矮牵牛": { vi: "Dạ yến thảo tím nhạt", en: "Lavender Petunia" },
  "浅蓝冰凌花": { vi: "Hoa adonis đông xanh trời nhạt", en: "Sky Blue Winter Adonis" },
  "浅蓝矮牵牛": { vi: "Dạ yến thảo xanh trời nhạt", en: "Sky Blue Petunia" },
  "淡粉小丽花": { vi: "Thược dược nhỏ hồng nhạt", en: "Pastel Pink Dwarf Dahlia" },
  "淡粉雏菊": { vi: "Cúc họa mi hồng nhạt", en: "Pastel Pink Daisy" },
  "淡蓝风铃草": { vi: "Hoa chuông xanh trời nhạt", en: "Sky Blue Bellflower" },
  "灌木丛": { vi: "Bụi cây", en: "Shrub" },
  "灿黄百合": { vi: "Hoa ly vàng rực", en: "Golden Yellow Lily" },
  "甜瓜": { vi: "Dưa lưới", en: "Melon" },
  "番茄": { vi: "Cà chua", en: "Tomato" },
  "百香果": { vi: "Chanh dây", en: "Passion Fruit" },
  "禾夏花树": { vi: "Cây hoa Hexia", en: "Hexia Flower Tree" },
  "粉月季": { vi: "Hoa hồng nguyệt quý hồng", en: "Pink Mooncycle Rose" },
  "粉紫罗兰": { vi: "Hoa stock hồng", en: "Pink Stock" },
  "紫大花马齿苋": { vi: "Hoa mười giờ tím", en: "Purple Moss Rose" },
  "紫帝王花": { vi: "Hoa đế vương tím", en: "Purple King Protea" },
  "紫百子莲": { vi: "Hoa thanh anh tím", en: "Purple Agapanthus" },
  "紫矮牵牛": { vi: "Dạ yến thảo tím", en: "Purple Petunia" },
  "紫罗兰": { vi: "Hoa stock tím", en: "Purple Stock" },
  "紫霞月季": { vi: "Hoa hồng nguyệt quý tím khói", en: "Mauve Mooncycle Rose" },
  "紫霞百合": { vi: "Hoa ly tím khói", en: "Mauve Lily" },
  "红冰凌花": { vi: "Hoa adonis đông đỏ", en: "Red Winter Adonis" },
  "红向日葵": { vi: "Hướng dương đỏ", en: "Red Sunflower" },
  "红帝王花": { vi: "Hoa đế vương đỏ", en: "Red King Protea" },
  "红朱顶红": { vi: "Hoa loa kèn đỏ", en: "Red Amaryllis" },
  "红矮牵牛": { vi: "Dạ yến thảo đỏ", en: "Red Petunia" },
  "红美人蕉": { vi: "Hoa dong riềng đỏ", en: "Red Canna" },
  "绿向日葵": { vi: "Hướng dương xanh lá", en: "Green Sunflower" },
  "苹果树": { vi: "Cây táo", en: "Apple Tree" },
  "茄子": { vi: "Cà tím", en: "Eggplant" },
  "草莓": { vi: "Dâu tây", en: "Strawberry" },
  "蓝月季": { vi: "Hoa hồng nguyệt quý xanh", en: "Blue Mooncycle Rose" },
  "蓝白百子莲": { vi: "Hoa thanh anh xanh băng", en: "Blue Ice Agapanthus" },
  "蓝百子莲": { vi: "Hoa thanh anh xanh", en: "Blue Agapanthus" },
  "蓝莓": { vi: "Việt quất", en: "Blueberry" },
  "超大灌木丛": { vi: "Bụi cây siêu lớn", en: "Extra-Large Shrub" },
  "辣椒": { vi: "Ớt chuông", en: "Pepper" },
  "银杏树": { vi: "Bạch quả", en: "Ginkgo" },
  "青夏朱顶红": { vi: "Hoa loa kèn xanh chanh", en: "Lime Amaryllis" },
  "青夏雏菊": { vi: "Cúc họa mi xanh chanh", en: "Lime Daisy" },
  "青小丽花": { vi: "Thược dược nhỏ xanh ngọc", en: "Teal Dwarf Dahlia" },
  "青月季": { vi: "Hoa hồng nguyệt quý xanh ngọc", en: "Teal Mooncycle Rose" },
  "青百合": { vi: "Hoa ly xanh ngọc", en: "Teal Lily" },
  "青紫罗兰": { vi: "Hoa stock xanh ngọc", en: "Teal Stock" },
  "青雏菊": { vi: "Cúc họa mi xanh ngọc", en: "Teal Daisy" },
  "青风铃草": { vi: "Hoa chuông xanh ngọc", en: "Teal Bellflower" },
  "鹤望兰丛": { vi: "Bụi hoa thiên điểu", en: "Bird of Paradise Bush" },
  "黄向日葵": { vi: "Hướng dương vàng", en: "Yellow Sunflower" },
  "黄大花马齿苋": { vi: "Hoa mười giờ vàng", en: "Yellow Moss Rose" },
  "黄小丽花": { vi: "Thược dược nhỏ vàng", en: "Yellow Dwarf Dahlia" },
  "黄瓜": { vi: "Dưa chuột", en: "Cucumber" },
  "黄百合": { vi: "Hoa ly vàng", en: "Yellow Lily" },
  "黄美人蕉": { vi: "Hoa dong riềng vàng", en: "Yellow Canna" },
  "黄雏菊": { vi: "Cúc họa mi vàng", en: "Yellow Daisy" },
  "黄风铃草": { vi: "Hoa chuông vàng", en: "Yellow Bellflower" },
  "黑绒月季": { vi: "Hoa hồng nguyệt quý nhung đen", en: "Black Velvet Mooncycle Rose" },
  "黑绒百合": { vi: "Hoa ly nhung đen", en: "Black Velvet Lily" },
  "黑绒百子莲": { vi: "Hoa thanh anh nhung đen", en: "Black Velvet Agapanthus" },
};

export function cropDisplayName(seedId: number, language: string): string {
  const entry = CROP_NAMES[String(seedId)];
  if (!entry) return `#${seedId}`;
  return isVi(language) ? entry.vi : entry.en;
}

export function inducePlantDisplayName(zhName: string, language: string): string {
  const entry = INDUCE_PLANT_NAMES[zhName];
  if (!entry) return zhName;
  return isVi(language) ? entry.vi : entry.en;
}

const VI_MUTANT_TAGS: Record<MutantColorTag, string> = {
  '变异红': 'Đột biến đỏ',
  '变异黄': 'Đột biến vàng',
  '变异绿': 'Đột biến xanh lá',
  '变异青': 'Đột biến xanh ngọc',
  '变异蓝': 'Đột biến xanh dương',
  '变异紫': 'Đột biến tím',
};

export function mutantTagLabel(tag: MutantColorTag, enLabel: string, language: string): string {
  return isVi(language) ? VI_MUTANT_TAGS[tag] : enLabel;
}

interface ViFertilizerText { name: string; cond: string; effect: string; pitfall: string }

const VI_FERTILIZERS: Record<string, ViFertilizerText> = {
  PROLIFIC: {
    name: 'Phân sai quả',
    cond: 'Trọng số gốc 50% (cao nhất khi không kích hoạt ngưỡng đề chất/tốc sinh)',
    effect: '+60 điểm số lượng, tăng mạnh tỉ lệ một cây ra nhiều quả',
    pitfall: 'Không tác dụng với cây Dồi dào và Vương miện mơ/rực rỡ (chỉ ra 1 quả)',
  },
  SUPERIOR: {
    name: 'Phân đề chất cao cấp',
    cond: 'Ngưỡng ẩn: đạm N ≥ 8 và kali K ≥ 2 → thêm +20% (ưu tiên cao nhất)',
    effect: '+100 điểm phẩm chất, tưới đủ nước thì tỉ lệ vàng 3 sao tăng gấp đôi từ 4% lên 8%',
    pitfall: 'Mỗi lứa cây cả chu kỳ chỉ bón được 1 lần; lựa chọn hàng đầu khi săn sao vàng/Vương',
  },
  FASTER: {
    name: 'Phân tốc sinh kích rễ',
    cond: 'Ngưỡng ẩn: lân P ≥ 6 và kali K ≥ 2 → thêm +20% (chỉ khi chưa kích hoạt đề chất)',
    effect: 'Rút ngắn 1 ngày chín, tự bù 1000 điểm phẩm chất của ngày bị bỏ qua',
    pitfall: 'Hoàn toàn không tác dụng với 5 cây chín 1 ngày (lúa mì/gạo/ớt/tỏi/thanh long)',
  },
};

export function fertilizerName(ft: FertilizerTypeDef, language: string): string {
  return isVi(language) ? VI_FERTILIZERS[ft.id]?.name ?? ft.enName : ft.enName;
}
export function fertilizerCond(ft: FertilizerTypeDef, language: string): string {
  return isVi(language) ? VI_FERTILIZERS[ft.id]?.cond ?? ft.condSummaryEn : ft.condSummaryEn;
}
export function fertilizerEffect(ft: FertilizerTypeDef, language: string): string {
  return isVi(language) ? VI_FERTILIZERS[ft.id]?.effect ?? ft.effectEn : ft.effectEn;
}
export function fertilizerPitfall(ft: FertilizerTypeDef, language: string): string {
  return isVi(language) ? VI_FERTILIZERS[ft.id]?.pitfall ?? ft.pitfallEn : ft.pitfallEn;
}

const VI_FERTILIZER_MATERIALS: Record<string, { name: string; examples: string }> = {
  withered: { name: 'Cây héo / Món bí ẩn', examples: 'Cây héo sau 3 lứa thu hoạch của cây nhiều lứa (N/P/K đều +5, nguyên liệu vạn năng!)' },
  grass: { name: 'Cỏ dại', examples: 'Cỏ dại trên đảo, cỏ nhận hằng ngày từ hộp nhổ cỏ Tika (bổ kali K rẻ nhất!)' },
  bush: { name: 'Bụi cây', examples: 'Các loại bụi cây (cung cấp kali K, điểm số lượng gấp 4 lần cỏ dại)' },
  tree: { name: 'Cây gỗ', examples: 'Cây ăn quả/cây con thường (nguyên liệu kali K cao)' },
  crop_fruit: { name: 'Quả cây trồng / Trái cây', examples: 'Cây còi cọc/thường, táo/mận/xoài lắc từ cây (đạm N cao)' },
  mushroom: { name: 'Nấm', examples: 'Các loại nấm hái ngoài tự nhiên (đạm N cao)' },
  wood_flower_ore: { name: 'Gỗ / Hoa / Quặng', examples: 'Mảnh gỗ, hoa thường thừa, đá thường gặp (bổ đạm N thấp)' },
  resin: { name: 'Nhựa cây', examples: 'Nhựa cây rơi khi gõ cây (đạm N thấp nhưng điểm số lượng rất cao)' },
  fish_bug_sea: { name: 'Cá / Côn trùng / Sinh vật ven biển', examples: 'Cá sao thấp thừa, bọ cánh cứng, cua và sò (lân P cao nhất + điểm số lượng cao)' },
  beach_shell: { name: 'Vật nhặt bãi biển (vỏ sò...)', examples: 'Vỏ sò/sao biển nhặt ven biển (bổ lân P không tốn chi phí)' },
};

export function fertilizerMaterialName(mat: FertilizerMaterialDef, language: string): string {
  return isVi(language) ? VI_FERTILIZER_MATERIALS[mat.id]?.name ?? mat.enName : mat.enName;
}
export function fertilizerMaterialExamples(mat: FertilizerMaterialDef, language: string): string {
  return isVi(language) ? VI_FERTILIZER_MATERIALS[mat.id]?.examples ?? mat.examplesEn : mat.examplesEn;
}

const VI_COMBOS: Record<string, { title: string; note: string }> = {
  'sup-withered': { title: 'Cách vạn năng cây héo', note: '2 cây héo kéo thẳng N=10 & K=10 (kích hoạt đề chất +20%), dùng cây thường bổ điểm.' },
  'sup-crop-weed': { title: 'Quả thường + cỏ dại, không nguyên liệu hiếm', note: '8 cây/quả cây thường gom N=8, kèm 4 cây cỏ dại (nhận miễn phí từ hộp nhổ cỏ Tika) gom K=2, vừa đúng 10 điểm khởi đầu!' },
  'sup-rank1': { title: 'Quả phẩm chất Tốt, ít lần cho bậc lớn', note: 'Quả phẩm chất Tốt mỗi quả cho N=2 và tính 5 điểm, 4 quả là đủ N=8, kèm 4 cây cỏ dại nhanh chóng lấp đầy bậc lớn.' },
  'fast-fish-weed': { title: 'Cá/bọ thường + cỏ dại (tiện tay khi câu cá)', note: '3 cá/côn trùng/sinh vật ven biển thường gom P=6, kèm 4 cây cỏ dại gom K=2 (không bỏ quả đạm cao, tránh cướp ưu tiên đề chất).' },
  'fast-withered-fish': { title: '1 cây héo + cá thường, căn ngưỡng chính xác', note: 'Khéo dùng 1 cây héo cho N=5/P=5/K=5 (kẹt ở N<8 không kích nhầm đề chất), bổ thêm 1 cá thường là P=7 kích hoạt tốc sinh +20%!' },
  'fast-beach': { title: 'Vỏ sò bãi biển + cỏ dại, không tốn chi phí', note: '12 vỏ sò bãi biển (P=6) kèm 4 cây cỏ dại (K=2), nhặt miễn phí suốt quá trình là kích hoạt tốc sinh +20%.' },
  'prolific-wood': { title: 'Mảnh gỗ/hoa thường/cỏ dại thuần gom điểm', note: 'Không trộn cây cỏ K≥2, trực tiếp dùng mảnh gỗ thường, hoa thừa hoặc cây thường gom đủ điểm, yên tâm hưởng 50% tỉ trọng gốc phân sai quả.' },
  'prolific-weed-only': { title: 'Thuần cỏ dại dọn hộp nhổ cỏ', note: 'Thuần cỏ dại (N=0, P=0) tuyệt đối không kích hoạt trọng số hai loại phân kia, tiện tiêu thụ hàng tồn hộp nhổ cỏ Tika.' },
};

export function comboTitle(combo: RecommendedFertilizerCombo, language: string): string {
  return isVi(language) ? VI_COMBOS[combo.id]?.title ?? combo.titleEn : combo.titleEn;
}
export function comboNote(combo: RecommendedFertilizerCombo, language: string): string {
  return isVi(language) ? VI_COMBOS[combo.id]?.note ?? combo.noteEn : combo.noteEn;
}

export function marketAdvice(plan: MarketPlanResult, language: string): string {
  return isVi(language) ? plan.adviceVi : plan.adviceEn;
}

export function plantingLevelRequirements(lv: PlantingLevelDef, language: string): string[] {
  return isVi(language) ? VI_LEVELS[lv.level]?.requirements ?? lv.enRequirements : lv.enRequirements;
}
export function plantingLevelUnlocks(lv: PlantingLevelDef, language: string): string[] {
  return isVi(language) ? VI_LEVELS[lv.level]?.unlocks ?? lv.enUnlocks : lv.enUnlocks;
}

const VI_LEVELS: Record<number, { requirements: string[]; unlocks: string[] }> = {
  1: { requirements: ['Cây Luca lên cấp 2'], unlocks: ['Mở khóa cây Kỳ lạ / Dồi dào', 'Mở khóa hạt lúa gạo, ớt chuông', 'Giới hạn ủ phân một lần 15→20 bao'] },
  2: { requirements: ['Thu hoạch tích lũy 20 cây'], unlocks: ['Mở khóa thùng phân & phân sai quả', 'Mở khóa hạt lúa mì, cà chua', 'Giới hạn ủ phân một lần 20→25 bao'] },
  3: { requirements: ['Thu hoạch tích lũy 40 cây'], unlocks: ['Mở khóa phân đề chất cao cấp', 'Mở khóa hạt khoai tây, cà rốt, dứa', 'Giới hạn ủ phân một lần 25→30 bao'] },
  4: { requirements: ['Thu hoạch tích lũy 40 cây', 'Thu hoạch 2 cây Kỳ lạ'], unlocks: ['Mở khóa hạt dưa lưới, ngô', 'Giới hạn ủ phân một lần 30→35 bao'] },
  5: { requirements: ['Thu hoạch tích lũy 40 cây', 'Thu hoạch 2 cây Dồi dào'], unlocks: ['Mở khóa phân tốc sinh kích rễ', 'Mở khóa hạt bắp cải, cà tím', 'Giới hạn ủ phân một lần 35→40 bao'] },
  6: { requirements: ['Thu hoạch tích lũy 60 cây'], unlocks: ['Mở khóa Vương miện mơ (2×2 Dồi dào+Kỳ lạ)', 'Mở khóa hạt dưa chuột, dâu tây', 'Giới hạn ủ phân một lần 40→45 bao'] },
  7: { requirements: ['Thu hoạch tích lũy 180 cây'], unlocks: ['Giới hạn ủ phân một lần 45→50 bao'] },
  8: { requirements: ['Thu hoạch tích lũy 180 cây', 'Thu hoạch 5 cây Kỳ lạ'], unlocks: ['Giới hạn ủ phân một lần 50→55 bao'] },
  9: { requirements: ['Thu hoạch tích lũy 250 cây', 'Bón phân tích lũy 80 lần'], unlocks: ['Giới hạn ủ phân một lần 55→60 bao'] },
  10: { requirements: ['Thu hoạch tích lũy 300 cây', 'Bón phân tích lũy 100 lần'], unlocks: ['Giới hạn ủ phân một lần 60→65 bao'] },
  11: { requirements: ['Thu hoạch 10 cây Kỳ lạ', 'Thu hoạch 10 cây Dồi dào'], unlocks: ['Giới hạn ủ phân một lần 65→70 bao'] },
  12: { requirements: ['Thu hoạch tích lũy 350 cây', 'Thu hoạch 1 cây vàng/Vương'], unlocks: ['Mở khóa 68 loại Vương rực rỡ (gồm 17 chất liệu hiếm)', 'Danh hiệu: Nông dân lão luyện', 'Giới hạn ủ phân một lần 70→75 bao'] },
};
