// ── 촬영팀 영상 = 옵션 바둑판(2026-12-14 지시) ──────────────────────────
// 「촬영팀 → 영상 추가」를 좌우 칸 줄 대신 바둑판으로: 외관 · 실내 · 선택 → 동선 묶음 → 옵션 칸.
// 칸을 눌러 하나씩 찍고(최소 3초), 찍은 칸만 영상으로 남긴다(모든 칸이 필수는 아님 · 필수 = 기본 컷 12개).
// 목록 원본: data/video-options.json (scripts/build-video-options.mjs 로 생성, 설명: docs/video-options-json.md)
// 근거: 20261118_딜러_숏폼_촬영순서_부위정리.xlsx(20컷 · 6자리 동선) + 나세르 300편 매뉴얼 「11_옵션별_편집규칙」(ruleId)
import raw from "../data/video-options.json";
import { setTourGuide } from "./stages";

export type OptItem = {
  /** 영상 단계 키(VideoStage) = "opt-" + id */
  key: string;
  id: string;
  label: string;
  desc: string;
  /** 0 = 기본 컷(필수) · 1~3 = 편집에 넣는 우선순위 */
  priority: number;
  required: boolean;
  minSec: number;
  recSec: number;
  maxSec: number;
  ruleId: string | null;
  condition: string | null;
  useInVideo: boolean;
  order: number;
  group: string;
  zone: string;
};
export type OptGroup = { id: string; label: string; guide: string; zone: string; items: OptItem[] };
export type OptZone = { id: string; label: string; groups: OptGroup[] };

type RawItem = Omit<OptItem, "key" | "group" | "zone">;
type RawGroup = { id: string; label: string; guide: string; items: RawItem[] };
type RawZone = { id: string; label: string; groups: RawGroup[] };

export const OPT_PREFIX = "opt-";
export const optKey = (id: string) => OPT_PREFIX + id;
export const isOptKey = (k: string) => k.startsWith(OPT_PREFIX);

export const OPT_ZONES: OptZone[] = (raw.zones as RawZone[]).map((z) => ({
  id: z.id,
  label: z.label,
  groups: z.groups.map((g) => ({
    id: g.id,
    label: g.label,
    guide: g.guide,
    zone: z.id,
    items: g.items.map((i) => ({ ...i, key: optKey(i.id), group: g.id, zone: z.id })),
  })),
}));
export const OPT_ITEMS: OptItem[] = OPT_ZONES.flatMap((z) => z.groups.flatMap((g) => g.items)).sort((a, b) => a.order - b.order);
export const OPT_KEYS = OPT_ITEMS.map((i) => i.key);
const BY_KEY = new Map(OPT_ITEMS.map((i) => [i.key, i]));
export const optOf = (k: string) => BY_KEY.get(k) ?? null;
export const OPT_CONDITIONS = raw.conditions as Record<string, string>;
export const OPT_VERSION = raw.catalogVersion;
/** 완성 숏폼 목표 길이(초) */
export const OPT_TARGET = raw.video.targetSec;
export const priorityLabel = (p: number) => (p === 0 ? "필수" : `${p}차`);

/** 예시 그림은 가까운 기존 단계에서 빌려 오고, 안내 글은 칸 설명을 쓴다 */
const GROUP_BASE: Record<string, string> = {
  front_wide: "exterior",
  front_detail: "light-front",
  hood: "engine",
  wheel: "wheel",
  side: "exterior",
  rear: "light-rear",
  driver_door: "in-door",
  cockpit: "in-cluster",
  center: "in-center",
  front_seats: "in-seat",
  rear_seats: "in-rear",
  documents: "feature",
};
const ITEM_BASE: Record<string, string> = {
  tire_spec: "tyre",
  ev_charge_port: "charge",
  power_liftgate: "trunk",
  cargo_space: "trunk",
  seat_fold: "trunk",
  steering_dash: "in-dash",
  console_storage: "in-console",
  panoramic_roof: "in-roof",
};
OPT_ITEMS.forEach((i) => setTourGuide(i.key, ITEM_BASE[i.id] ?? GROUP_BASE[i.group] ?? "feature", i.desc));

/** core.ts 의 DEFAULT_DEFS 에 넣는 단계 정의(이름 · 최소 · 최대 초) */
export const OPT_DEFS = OPT_ITEMS.map((i) => [i.key, { key: i.key, label: i.label, min: i.minSec, max: i.maxSec, hint: i.desc, extra: true, opt: true }] as const);

/** 편집 예상 길이: 훅 3초 + 끝 카드 5초 + 영상에 쓰는 칸 x 3초(최대 목표 길이) */
export function estimateEditSec(doneKeys: string[]) {
  const n = doneKeys.filter((k) => optOf(k)?.useInVideo).length;
  return n ? Math.min(OPT_TARGET, 8 + n * 3) : 0;
}
