<!--
  등록하기 → 「숏폼을 어떻게 만들까요?」(2026-12-14). 영상이 있을 때만 연다.
  ① AI 자동 편집 맡기기: 영상 + 영상 설명 JSON(manifest)을 서버에 올려 AI가 「이 영상은 컵홀더」를 바로 알고 편집하게 한다.
  ② 폰에서 직접 만들기: 등록(업로드) 뒤 이 폰에서 바로 쇼츠를 만든다(서버가 없으면 바로 만든다).
  props: clips(올릴 영상 설명) · canUpload(서버 연결됨)
  emits: pick(edit) · close()
-->
<script setup lang="ts">
import { computed, ref } from "vue";
import { useDialogFocus } from "../../composables/useDialogFocus";
import { AI_LENGTHS, editRequest, lenLabel, type EditRequest, type ManifestClip } from "../../lib/ai-manifest";
import { OPT_TARGET } from "../../lib/video-options";

const props = defineProps<{ clips: Omit<ManifestClip, "file">[]; canUpload: boolean }>();
const emit = defineEmits<{ pick: [edit: EditRequest]; close: [] }>();
const box = ref<HTMLElement | null>(null);
useDialogFocus(box, () => emit("close"));

const mode = ref<"ai" | "phone">(props.canUpload ? "ai" : "phone");
const len = ref<number>((AI_LENGTHS as readonly number[]).includes(OPT_TARGET) ? OPT_TARGET : 60);
const memo = ref("");
const showList = ref(false);
const total = computed(() => Math.round(props.clips.reduce((t, c) => t + c.durationSec, 0)));
const ok = () => emit("pick", editRequest(mode.value, len.value, memo.value));
</script>
<template>
  <div class="shoot-region" @click.self="emit('close')">
    <div ref="box" class="shoot-region__box shoot-upload shoot-editpick" role="dialog" aria-modal="true" aria-labelledby="shoot-editpick-t">
      <h2 id="shoot-editpick-t">숏폼을 어떻게 만들까요?</h2>
      <p class="shoot-upload__sub">영상 {{ clips.length }}개 · {{ lenLabel(total) }}</p>
      <div class="shoot-editpick__opts" role="radiogroup" aria-label="숏폼 만드는 방법">
        <button type="button" role="radio" :aria-checked="mode === 'ai'" :disabled="!canUpload" :class="{ 'is-on': mode === 'ai' }" @click="mode = 'ai'">
          <b>AI 자동 편집 맡기기<em>추천</em></b>
          <span>영상과 칸 이름표(JSON)를 서버에 올려요. AI가 「이 영상은 컵홀더」처럼 바로 알아보고 숏폼을 멋지게 편집해요.</span>
          <small v-if="!canUpload">업로드 서버가 연결되지 않아 지금은 고를 수 없어요.</small>
        </button>
        <button type="button" role="radio" :aria-checked="mode === 'phone'" :class="{ 'is-on': mode === 'phone' }" @click="mode = 'phone'">
          <b>폰에서 직접 만들기</b>
          <span>{{ canUpload ? "등록한 뒤 이 폰에서 바로 쇼츠를 만들어요." : "이 폰에서 바로 쇼츠를 만들어요." }} 기다리지 않아도 돼요.</span>
        </button>
      </div>
      <template v-if="mode === 'ai'">
        <p class="shoot-editpick__h">완성 숏폼 길이</p>
        <div class="shoot-editpick__chips" role="radiogroup" aria-label="완성 숏폼 길이">
          <button v-for="l in AI_LENGTHS" :key="l" type="button" role="radio" :aria-checked="len === l" :class="{ 'is-on': len === l }" @click="len = l">{{ lenLabel(l) }}</button>
        </div>
        <input v-model="memo" class="shoot-editpick__memo" maxlength="200" placeholder="편집 요청 메모 (선택, 예: 파노라마 선루프를 강조해 주세요)" aria-label="편집 요청 메모" />
        <button type="button" class="shoot-editpick__more" :aria-expanded="showList" @click="showList = !showList">함께 보내는 영상 이름표 {{ showList ? "접기" : "보기" }}</button>
        <ol v-if="showList" class="shoot-editpick__list">
          <li v-for="c in clips" :key="c.n">
            <b>{{ c.label }}</b><span>{{ c.zone ? `${c.zone.label} › ${c.group?.label}` : c.desc || "촬영 단계" }} · {{ c.durationSec }}초</span>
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
