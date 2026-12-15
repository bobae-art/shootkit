// AI 자동 편집 맡기기(2026-12-14): 영상마다 「이 영상은 컵홀더」를 알려 주는 설명 JSON(manifest).
// AI가 영상을 열어 보기 전에 칸 이름·위치·촬영 안내·편집 규칙(ruleId)을 알 수 있게 해서 분석 시간을 줄인다.
// 앱(bbm-shorts-staff lib/ai_upload.dart)과 같은 모양. 규격: docs/ai-edit-upload.md
// 2026-12-15: 앱 · 웹 어느 쪽으로 찍어도 서버가 받는 JSON 항목이 같도록 맞췄다(없는 값은 null). aiHint 는 합니다체.
import { def, type Notes } from "./core";
import type { VideoStage } from "./stages";
import { OPT_VERSION, OPT_ZONES, optOf, priorityLabel } from "./video-options";

export type EditMode = "ai" | "phone";
// 길이는 정하지 않는다(2026-12-14) — 서버의 자동화 프롬프트가 영상 정보로 정한다. 메모만 함께 보낸다.
export type EditRequest = { mode: EditMode; memo?: string };
/** 차량 정보: AI 편집 요청 때 촬영팀이 적는다 */
export type Vehicle = { carName: string; carNo: string };
export const lenLabel = (s: number) => (s >= 60 ? (s % 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s / 60}분`) : `${s}초`);

export function editRequest(mode: EditMode, memo = ""): EditRequest {
  const m = memo.trim().slice(0, 200);
  return { mode, ...(m ? { memo: m } : {}) };
}

/** 파일 이름에 쓸 칸 이름: 한글·영문·숫자만 남기고 나머지는 _ (예: 「앞 3/4 와이드」 → 앞_3_4_와이드). 앱과 같은 규칙 */
export function safeName(label: string): string {
  const t = label.replace(/[^0-9A-Za-z\uAC00-\uD7A3]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40);
  return t || "영상";
}

const ZONE_LABEL = new Map(OPT_ZONES.map((z) => [z.id, z.label]));
const GROUP_LABEL = new Map(OPT_ZONES.flatMap((z) => z.groups.map((g) => [g.id, g.label] as const)));

export type ManifestClip = {
  n: number;
  file: string | null;
  stage: string;
  optionId: string | null;
  label: string;
  desc: string;
  zone: { id: string; label: string } | null;
  group: { id: string; label: string } | null;
  priority: number | null;
  priorityLabel: string | null;
  required: boolean | null;
  useInVideo: boolean;
  ruleId: string | null;
  order: number | null;
  durationSec: number;
  note: string | null;
  /** 같은 칸을 몇 번째로 찍었는지(앱만 셈, 웹은 null) */
  take: number | null;
  /** 찍은 시각(앱만 앎, 웹은 null) */
  recordedAt: string | null;
  aiHint: string;
};

/** 영상 한 칸의 설명(촬영팀 = 옵션 바둑판 칸, 딜러 = 촬영 단계) */
export function clipInfo(n: number, stage: VideoStage | undefined, durationSec: number, notes?: Notes, imported = false): Omit<ManifestClip, "file"> {
  const opt = stage ? optOf(stage) : null;
  const note = (stage && notes?.[stage]?.text.trim()) || null;
  if (opt) {
    const zone = { id: opt.zone, label: ZONE_LABEL.get(opt.zone) ?? opt.zone };
    const group = { id: opt.group, label: GROUP_LABEL.get(opt.group) ?? opt.group };
    return {
      n,
      stage: stage!,
      optionId: opt.id,
      label: opt.label,
      desc: opt.desc,
      zone,
      group,
      priority: opt.priority,
      priorityLabel: priorityLabel(opt.priority),
      required: opt.required,
      useInVideo: opt.useInVideo,
      ruleId: opt.ruleId,
      order: opt.order,
      durationSec: Math.round(durationSec * 10) / 10,
      note,
      take: null,
      recordedAt: null,
      aiHint: `이 영상은 「${opt.label}」 장면입니다 (${zone.label} › ${group.label}). 촬영 안내: ${opt.desc}${opt.ruleId ? ` · 편집 규칙: ${opt.ruleId}` : ""}${note ? ` · 촬영자 메모: ${note}` : ""}`,
    };
  }
  const d = stage ? def(stage) : null;
  const label = imported ? "불러온 영상" : d?.label ?? `영상 ${n}`;
  const desc = d?.hint ?? "";
  return {
    n,
    stage: stage ?? "",
    optionId: null,
    label,
    desc,
    zone: null,
    group: null,
    priority: null,
    priorityLabel: null,
    required: null,
    useInVideo: true,
    ruleId: null,
    order: null,
    durationSec: Math.round(durationSec * 10) / 10,
    note,
    take: null,
    recordedAt: null,
    aiHint: imported ? "앨범에서 불러온 영상입니다. 어떤 장면인지는 영상을 보고 판단해 주십시오." : `이 영상은 「${label}」 장면입니다.${desc ? ` 촬영 안내: ${desc}` : ""}${note ? ` · 촬영자 메모: ${note}` : ""}`,
  };
}

/** 사진 한 장의 설명(2026-12-15): 촬영팀은 사진만 찍어도 AI로 보낼 수 있다 */
/** slot = 사진 칸 id(앱과 같은 이름, 예: front-left-45 · other), takenAt = 찍은 시각(웹은 모름 → null) */
export type ManifestPhoto = { n: number; file: string | null; slot: string; label: string; takenAt: string | null; aiHint: string };
export const photoInfo = (n: number, label: string, slot: string): Omit<ManifestPhoto, "file"> => ({
  n,
  slot,
  label,
  takenAt: null,
  aiHint: label === "기타" ? "어느 부위인지 정하지 않은 사진입니다. 사진을 보고 판단해 주십시오." : `이 사진은 「${label}」 사진입니다.`,
});
/** 필수 영상 칸 수(옵션 촬영표 기준) — 앱 summary.requiredTotal 과 같은 값 */
const REQUIRED_TOTAL = OPT_ZONES.reduce((t, z) => t + z.groups.reduce((u, g) => u + g.items.filter((i) => i.required).length, 0), 0);

export function buildManifest(o: {
  role: "dealer" | "crew";
  edit: EditRequest;
  vehicle: Vehicle | null;
  region: { sido: string; gugun: string | null } | null;
  clips: Omit<ManifestClip, "file">[];
  fileOf?: (n: number) => string | null;
  photos?: Omit<ManifestPhoto, "file">[];
  photoOf?: (n: number) => string | null;
  photoCount: number;
  /** 이 촬영의 폰 안 번호(이어 올리기 · 중복 확인용) */
  localShootId: string;
  /** 촬영을 시작한 시각(앱 createdAt 과 같은 뜻). 없으면 지금 */
  createdAt?: string;
}) {
  const clips = o.clips.map((c) => ({ ...c, file: o.fileOf?.(c.n)?.split("/").pop() ?? null }));
  const photos = (o.photos ?? []).map((ph) => ({ ...ph, file: o.photoOf?.(ph.n)?.split("/").pop() ?? null }));
  return {
    manifestVersion: "1.0",
    purpose: o.edit.mode === "ai" ? "ai_edit" : "phone_edit",
    client: "nuxt-shootkit",
    role: o.role,
    localShootId: o.localShootId,
    createdAt: o.createdAt ?? new Date().toISOString(),
    catalogVersion: OPT_VERSION,
    // conditions(오픈카만 · 전기차만)는 앱에서만 고른다 → 웹은 []. 매물번호(listingId)는 2026-12-15 앱 · 웹 모두 뺌
    vehicle: o.vehicle ? { carName: o.vehicle.carName.trim(), carNo: o.vehicle.carNo.trim(), conditions: [] as string[] } : null,
    region: o.region,
    edit: o.edit,
    clips,
    photos,
    summary: {
      photoCount: o.photoCount,
      clipCount: clips.length,
      totalSec: Math.round(clips.reduce((t, c) => t + c.durationSec, 0) * 10) / 10,
      requiredDone: clips.filter((c) => c.required).length,
      requiredTotal: REQUIRED_TOTAL,
    },
  };
}
export type Manifest = ReturnType<typeof buildManifest>;
