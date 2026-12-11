import type { OptionValue } from './interface';

export type ExplorationCategory = 'explore' | 'activity' | 'claim';

export const explorationFeatures = [
  {
    key: 'AssistDialogue',
    category: 'explore' as ExplorationCategory,
    label: 'Đối thoại tự động',
    description: 'Khi phát hiện bong bóng thoại tự động đẩy thoại và xử lý lựa chọn theo cài đặt.',
    defaultValue: true,
  },
  {
    key: 'AssistPickup',
    category: 'explore' as ExplorationCategory,
    label: 'Nhặt tự động',
    description: 'Khi phát hiện gợi ý «[F] Nhặt / Thu thập / Thu hoạch» tự động nhấn phím tương tác nhặt, không chạm nhầm đối thoại NPC.',
    defaultValue: false,
  },
  {
    key: 'AssistAutoJump',
    category: 'explore' as ExplorationCategory,
    label: 'Nhảy tự động',
    description: 'Chạy bản đồ qua chướng ngại thấp hoặc bụi cỏ bật gợi ý nhảy vàng bên phải thì tự động nhấn Space vượt qua.',
    defaultValue: false,
  },
  {
    key: 'AssistAutoSprint',
    category: 'explore' as ExplorationCategory,
    label: 'Chạy nhanh tự động',
    description: 'Khi game ở tiền cảnh, trong lúc di chuyển nhận diện biểu tượng chạy góc dưới phải, tự động nhấn Shift chạy nhanh.',
    defaultValue: false,
  },
  {
    key: 'AssistAutoEat',
    category: 'explore' as ExplorationCategory,
    label: 'Ăn thức ăn tự động',
    description: 'Khi đói bằng 0 và đã cấu hình thức ăn nhanh tự động nhấn Z ăn, chưa cấu hình thức ăn tự bỏ qua.',
    defaultValue: false,
  },
  {
    key: 'AssistFishing',
    category: 'activity' as ExplorationCategory,
    label: 'Nhấc cần tự động',
    description: 'Sau khi quăng cần thủ công giám sát biểu tượng cắn câu, tự động giữ chuột trái thu dây và chống đứt dây vạch đỏ, hỗ trợ thu dây tự động nền.',
    defaultValue: false,
  },
  {
    key: 'AssistAutoCatch',
    category: 'activity' as ExplorationCategory,
    label: 'Bắt ven biển tự động',
    description: 'Cầm kẹp ven biển và màn hình xuất hiện biểu tượng gợi ý bắt vàng thì tự động nhấn chuột trái bắt.',
    defaultValue: false,
  },
  {
    key: 'AssistAutoBug',
    category: 'activity' as ExplorationCategory,
    label: 'Bắt côn trùng tự động',
    description: 'Cầm lưới bắt côn trùng và màn hình xuất hiện biểu tượng gợi ý bắt bướm vàng thì tự động nhấn chuột trái bắt.',
    defaultValue: false,
  },
  {
    key: 'AssistRhythm',
    category: 'activity' as ExplorationCategory,
    label: 'Thử thách nhịp điệu tự động',
    description: 'Tham gia «Thử thách nhịp điệu» sân khấu Alei nhận diện thị giác thuần động tác người dẫn và nhấn phím theo nhịp tự động, không phụ thuộc âm thanh.',
    defaultValue: false,
  },
  {
    key: 'AssistCooking',
    category: 'activity' as ExplorationCategory,
    label: 'Hỗ trợ nấu ăn',
    description: 'Khi nấu ăn tự động nhấn Esc bỏ qua chuyển cảnh nấu và đóng trang «Nhận vật phẩm», không cướp chuột.',
    defaultValue: false,
  },
  {
    key: 'AssistCrafting',
    category: 'activity' as ExplorationCategory,
    label: 'Hỗ trợ chế tạo',
    description: 'Sau khi xác nhận chế tạo thủ công tự động nhấn Esc bỏ qua hoạt ảnh chế tạo và nhấp «Tiếp tục chế tạo» quay về danh sách bàn vẽ, không làm hại chuyển cảnh khác.',
    defaultValue: false,
  },
  {
    key: 'AssistFootprints',
    category: 'claim' as ExplorationCategory,
    label: 'Tự động nhận sổ tay dấu chân',
    description: 'Khi mở thủ công sổ tay dấu chân tự động nhận thẻ thường trú hiển thị và thưởng vòng hằng ngày, nhận xong không ép đóng trang.',
    defaultValue: false,
  },
  {
    key: 'AssistEncyclopedia',
    category: 'claim' as ExplorationCategory,
    label: 'Tự động nhận sưu tầm vạn tượng',
    description: 'Khi mở thủ công sưu tầm vạn tượng hoặc trang con phân loại tự động nhận huy hiệu quà cam và thưởng độ sưu tầm, nhận xong không ép đóng trang.',
    defaultValue: false,
  },
] as const;

export type ExplorationFeature = typeof explorationFeatures[number]['key'];
export type ExplorationSettings = Record<ExplorationFeature, boolean>;
export const EXPLORATION_INSTANCE_ID = 'maapetit-exploration';

export function normalizeExplorationSettings(
  saved?: Partial<ExplorationSettings>,
  legacy?: Record<string, OptionValue>,
): ExplorationSettings {
  return Object.fromEntries(explorationFeatures.map(({ key, defaultValue }) => {
    const old = legacy?.[key];
    const value = typeof saved?.[key] === 'boolean' ? saved[key]
      : old?.type === 'switch' ? old.value
      : old?.type === 'select' ? old.caseName === 'Yes' : defaultValue;
    return [key, value];
  })) as ExplorationSettings;
}
