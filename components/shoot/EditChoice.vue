<!--
  등록하기 → 「숏폼을 어떻게 만드시겠습니까?」(2026-12-14). 촬영팀이면 늘 연다(2026-12-15: 사진만 있어도 AI로 보낼 수 있다).
  ① AI 자동 편집 맡기기: 영상(파일 이름 = 칸 이름, 예: 07-컵홀더.mp4) + 차량번호(필수)·차량명(선택)·영상 정보 JSON(manifest)을 서버에 올린다.
     차량 정보는 등록 화면 맨 위에서 이미 적은 값이 채워져 있다(여기서 고치면 등록 화면에도 반영).
     숏폼 길이는 고르지 않는다 — 서버 자동화 프롬프트가 정한다. 편집 요청 메모만 받는다.
  ② 폰에서 직접 만들기: 등록(업로드) 뒤 이 폰에서 바로 쇼츠를 만든다(서버가 없으면 바로 만든다).
  props: clips(올릴 영상 설명) · canUpload(서버 연결됨) · vehicle(전에 적은 차량 정보)
  emits: pick(edit, vehicle) · close()
-->
<script setup lang="ts">
import { computed, ref } from "vue";
import { useDialogFocus } from "../../composables/useDialogFocus";
import { carNoError, normCarNo } from "../../lib/car-no";
import { editRequest, lenLabel, safeName, type EditRequest, type ManifestClip, type Vehicle } from "../../lib/ai-manifest";

const props = defineProps<{ clips: Omit<ManifestClip, "file">[]; photoCount?: number; canUpload: boolean; vehicle: Vehicle | null }>();
const emit = defineEmits<{ pick: [edit: EditRequest, vehicle: Vehicle | null]; close: [] }>();
const box = ref<HTMLElement | null>(null);
useDialogFocus(box, () => emit("close"));

const mode = ref<"ai" | "phone">(props.canUpload ? "ai" : "phone");
const carName = ref(props.vehicle?.carName ?? "");
const carNo = ref(props.vehicle?.carNo ?? "");
const memo = ref("");
const showList = ref(false);
const tried = ref(false);
const noErr = computed(() => carNoError(carNo.value));
const total = computed(() => Math.round(props.clips.reduce((t, c) => t + c.durationSec, 0)));
const fileName = (c: Omit<ManifestClip, "file">) => `${String(c.n).padStart(2, "0")}-${safeName(c.label)}.mp4`;
const ok = () => {
  if (mode.value === "ai" && noErr.value) return void (tried.value = true);
  emit("pick", editRequest(mode.value, memo.value), mode.value === "ai" ? { carName: carName.value.trim(), carNo: normCarNo(carNo.value) } : null);
};
</script>
<template>
  <div class="shoot-region" @click.self="emit('close')">
    <div ref="box" class="shoot-region__box shoot-upload shoot-editpick" role="dialog" aria-modal="true" aria-labelledby="shoot-editpick-t">
      <h2 id="shoot-editpick-t">숏폼을 어떻게 만드시겠습니까?</h2>
      <p class="shoot-upload__sub">{{ [photoCount ? `사진 ${photoCount}장` : "", clips.length ? `영상 ${clips.length}개 · ${lenLabel(total)}` : ""].filter(Boolean).join(" · ") }}</p>
      <div class="shoot-editpick__opts" role="radiogroup" aria-label="숏폼 만드는 방법">
        <button type="button" role="radio" :aria-checked="mode === 'ai'" :disabled="!canUpload" :class="{ 'is-on': mode === 'ai' }" @click="mode = 'ai'">
          <b>AI 자동 편집 맡기기<em>추천</em></b>
          <span v-if="clips.length">사진·영상과 차량·영상 정보(JSON)를 서버에 올립니다. 영상 파일 이름이 「07-컵홀더.mp4」처럼 칸 이름이라 AI가 바로 알아보고 숏폼을 편집합니다.</span>
          <span v-else>사진과 차량 정보(JSON)를 서버에 올립니다. AI가 사진으로 숏폼을 편집합니다.</span>
          <small v-if="!canUpload">업로드 서버가 연결되지 않아 지금은 고를 수 없습니다.</small>
        </button>
        <button type="button" role="radio" :aria-checked="mode === 'phone'" :class="{ 'is-on': mode === 'phone' }" @click="mode = 'phone'">
          <b>폰에서 직접 만들기</b>
          <span>{{ canUpload ? "등록한 뒤 이 폰에서 바로 쇼츠를 만듭니다." : "이 폰에서 바로 쇼츠를 만듭니다." }} 기다리지 않아도 됩니다.</span>
        </button>
      </div>
      <template v-if="mode === 'ai'">
        <p class="shoot-editpick__h">차량 정보</p>
        <input v-model="carNo" class="shoot-editpick__memo" maxlength="20" placeholder="차량번호 (필수, 예: 12가3456)" aria-label="차량번호 (필수)" :aria-invalid="tried && Boolean(noErr)" />
        <small v-if="tried && noErr" class="shoot-editpick__err">{{ noErr }}</small>
        <input v-model="carName" class="shoot-editpick__memo" maxlength="60" placeholder="차량명 (선택, 예: 그랜저 IG 3.0 익스클루시브)" aria-label="차량명 (선택)" />
        <input v-model="memo" class="shoot-editpick__memo" maxlength="200" placeholder="편집 요청 메모 (선택, 예: 파노라마 선루프를 강조해 주십시오)" aria-label="편집 요청 메모" />
        <button v-if="clips.length" type="button" class="shoot-editpick__more" :aria-expanded="showList" @click="showList = !showList">올라갈 영상 파일 이름 {{ showList ? "접기" : "보기" }}</button>
        <ol v-if="showList" class="shoot-editpick__list">
          <li v-for="c in clips" :key="c.n">
            <b>{{ c.label }}</b><span>{{ fileName(c) }} · {{ c.durationSec }}초</span>
          </li>
        </ol>
      </template>
      <div class="shoot-upload__row">
        <button type="button" @click="emit('close')">취소</button>
        <button type="button" class="is-main" data-autofocus @click="ok">{{ mode === "ai" ? "AI 편집 요청 · 올리기" : canUpload ? "등록하고 쇼츠 만들기" : "쇼츠 만들기" }}</button>
      </div>
    </div>
  </div>
</template>
