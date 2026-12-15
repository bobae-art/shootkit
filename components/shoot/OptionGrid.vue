<script setup lang="ts">
// ── 촬영팀 영상 옵션 바둑판(2026-12-14 지시) ─────────────────────────────
// 좌우 칸 줄 대신 외관 · 실내 · 선택 탭 → 동선 묶음 → 옵션 칸(3열). 칸을 누르면 카메라로 가서 그 칸을 찍는다.
// props
//   stages: VideoStage[]   — 단계 키 목록(VideoCapture 의 stages, 옵션 칸 순서)
//   durations: number[]    — 단계별 찍은 길이(0 = 안 찍음)
//   current: number        — 지금 고른 단계 번호
// emits
//   pick   [i: number]     — 칸을 눌렀을 때(그 단계로 가서 찍는다)
//   close  []              — 닫기(촬영 화면 X 와 같다)
//   finish []              — 촬영 끝내기
import { computed, ref } from "vue";
import Mask from "./Mask.vue";
import { mmss } from "../../lib/core";
import { rd } from "../../lib/site";
import type { VideoStage } from "../../lib/stages";
import { OPT_CONDITIONS, OPT_TARGET, OPT_ZONES, estimateEditSec, optOf, priorityLabel, type OptItem } from "../../lib/video-options";

const props = defineProps<{ stages: VideoStage[]; durations: number[]; current: number }>();
const emit = defineEmits<{ pick: [i: number]; close: []; finish: [] }>();

const idx = computed(() => new Map(props.stages.map((k, i) => [k as string, i])));
const durOf = (it: OptItem) => props.durations[idx.value.get(it.key) ?? -1] ?? 0;
const zones = computed(() =>
  OPT_ZONES.map((z) => ({ ...z, groups: z.groups.map((g) => ({ ...g, items: g.items.filter((i) => idx.value.has(i.key)) })).filter((g) => g.items.length) })).filter((z) => z.groups.length),
);
const curZone = optOf(props.stages[props.current] ?? "")?.zone;
const zone = ref(zones.value.find((z) => z.id === curZone)?.id ?? zones.value[0]?.id ?? "");
const shown = computed(() => zones.value.find((z) => z.id === zone.value) ?? zones.value[0]);

const doneKeys = computed(() => props.stages.filter((_, i) => props.durations[i] > 0) as string[]);
const total = computed(() => props.durations.reduce((s, d) => s + d, 0));
const reqItems = computed(() => props.stages.map((k) => optOf(k)).filter((i): i is OptItem => Boolean(i?.required)));
const reqDone = computed(() => reqItems.value.filter((i) => durOf(i) > 0).length);
const est = computed(() => estimateEditSec(doneKeys.value));
const zoneCount = (z: { groups: { items: OptItem[] }[] }) => {
  const all = z.groups.flatMap((g) => g.items);
  return `${all.filter((i) => durOf(i) > 0).length}/${all.length}`;
};
const groupDone = (g: { items: OptItem[] }) => g.items.filter((i) => durOf(i) > 0).length;
const meta = (it: OptItem) => (durOf(it) > 0 ? mmss(durOf(it)) : it.condition ? OPT_CONDITIONS[it.condition] ?? "" : `권장 ${it.recSec}초`);
</script>

<template>
  <div class="shoot-ogrid" role="dialog" aria-modal="true" aria-label="영상 촬영표">
    <header class="shoot-ogrid__top">
      <button type="button" class="shoot-ogrid__x" aria-label="닫기" @click="emit('close')"><Mask :src="rd('close-outline')" /></button>
      <h2>영상 촬영표</h2>
      <span class="shoot-ogrid__x" />
    </header>
    <!-- 2026-12-15 사용자 요청: 사진과 헷갈리지 않게 「영상」임을 분명히 -->
    <p class="shoot-ogrid__what">이 표는 <b>영상</b>을 찍는 칸입니다. 사진은 등록 화면의 「사진 추가」에서 찍습니다.</p>
    <div class="shoot-ogrid__sum" role="status">
      <span><b :class="reqDone === reqItems.length ? 'is-ok' : 'is-accent'">{{ reqDone }}/{{ reqItems.length }}</b>필수 영상</span>
      <span><b>{{ doneKeys.length }}</b>찍은 영상</span>
      <span><b>{{ mmss(total) }}</b>찍은 길이</span>
      <span><b>{{ mmss(est) }}</b>예상 편집</span>
    </div>
    <div class="shoot-ogrid__bar" role="img" :aria-label="`필수 ${reqDone}/${reqItems.length} · 목표 ${mmss(OPT_TARGET)}`">
      <i :style="{ width: `${reqItems.length ? (reqDone / reqItems.length) * 100 : 0}%` }" />
    </div>
    <div class="shoot-ogrid__tabs" role="tablist">
      <button
        v-for="z in zones"
        :key="z.id"
        type="button"
        role="tab"
        :aria-selected="z.id === shown?.id"
        :class="z.id === shown?.id ? 'is-on' : ''"
        @click="zone = z.id"
      >
        {{ z.label }} 영상 <small>{{ zoneCount(z) }}</small>
      </button>
    </div>
    <div v-if="shown" :key="shown.id" class="shoot-ogrid__body">
      <section v-for="(g, gi) in shown.groups" :key="g.id" class="shoot-ogrid__group">
        <h3>
          <i>{{ gi + 1 }}</i>{{ g.label }}<small :class="groupDone(g) === g.items.length ? 'is-ok' : ''">{{ groupDone(g) }}/{{ g.items.length }}</small>
        </h3>
        <p class="shoot-ogrid__guide">{{ g.guide }}</p>
        <div class="shoot-ogrid__tiles">
          <button
            v-for="it in g.items"
            :key="it.key"
            type="button"
            :class="`shoot-ogrid__tile ${durOf(it) > 0 ? 'is-done' : ''} ${idx.get(it.key) === current ? 'is-current' : ''}`"
            :aria-label="`${it.label} ${durOf(it) > 0 ? `다시 찍기 · ${mmss(durOf(it))}` : '찍기'}${it.required ? ' · 필수' : ''}`"
            @click="emit('pick', idx.get(it.key) ?? 0)"
          >
            <span class="shoot-ogrid__tile-top">
              <em :class="it.required ? 'is-req' : ''">{{ priorityLabel(it.priority) }}</em>
              <Mask v-if="durOf(it) > 0" :src="rd('checkmark-fill')" cls="shoot-ogrid__check" />
            </span>
            <strong>{{ it.label }}</strong>
            <small class="shoot-ogrid__desc">{{ it.desc }}</small>
            <span class="shoot-ogrid__meta">{{ meta(it) }}</span>
          </button>
        </div>
      </section>
    </div>
    <div class="shoot-ogrid__foot">
      <button type="button" class="shoot-ogrid__finish" :disabled="!doneKeys.length" @click="emit('finish')">
        {{ doneKeys.length ? `촬영 끝내기 · ${doneKeys.length}개 영상` : "칸을 눌러 영상 촬영을 시작합니다" }}
      </button>
    </div>
  </div>
</template>
