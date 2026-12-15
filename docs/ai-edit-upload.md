# AI 자동 편집 업로드 규격 (v1.0 · 2026-12-14, 사진 목록 추가 2026-12-15)

촬영이 끝나면 웹(촬영키트)과 앱(보배 숏폼 촬영 · 직원) 모두 마지막에 **「숏폼을 어떻게 만들까요?」** 를 물어요.

| 고르는 것 | 하는 일 |
|---|---|
| **AI 자동 편집 맡기기** (추천) | 사진·영상 + **설명 JSON(manifest)** 을 서버에 올림 → 서버가 AI 편집 대기열에 넣음. 2026-12-15부터 촬영팀은 **사진만, 영상만, 둘 다** 어느 경우든 보낼 수 있어요(웹·앱 같음). |
| **폰에서 직접 만들기** | 폰 안에서 합치기·숏폼 만들기 (웹은 등록 업로드 뒤 쇼츠 자동 만들기) |

manifest 는 영상마다 **「이 영상은 컵홀더」** 같은 이름표(칸 이름·위치·촬영 안내·편집 규칙 ruleId·촬영자 메모)를 붙여서,
AI 가 영상을 열어 장면을 알아내는 시간을 줄이고 바로 편집 규칙을 고를 수 있게 해요.

---

## 1. 주소 (기존 촬영키트 업로드와 같음 + 필드 2개 추가)

| 순서 | 요청 | 본문 | 응답 |
|---|---|---|---|
| ① | `POST /api/shoots` | `{ role, region, planned, client, items, edit, manifest }` | `{ ok, id }` |
| ② | `PUT /api/shoots/{id}/files/{photo\|video}/{nn}-{이름}.{확장자}` | 파일 그대로(content-type = 파일 형식) | `{ pathname, url, size }` |
| ③ | `POST /api/shoots/{id}/submit` | `{ files, edit, manifest }` | `{ id, photos, videos, submittedAt, edit, editStatus, manifestUrl }` |
| ④ | `GET /api/shoots/{id}` | – | 기존 값 + `edit`, `editStatus`, `manifestUrl` |

- 파일 이름 = **번호-칸 이름**: `07-컵홀더.mp4`, `01-앞_3_4_와이드.mp4` (웹·앱 같음, 촬영팀 영상). 촬영팀 사진도 같은 규칙: `photo/01-좌측_전면_45.jpg`, `photo/02-정면.jpg`, 칸을 안 정한 사진은 `03-기타.jpg` (2026-12-15). 칸 이름의 띄어쓰기·기호는 `_` 로 바꿔요. 주소에서는 한글이 `%EC…` 로 바뀌어 오니 풀어서 저장해 주세요. manifest `clips[].file` 이 이 이름과 같아요.
- ③ 에서도 `edit`·`manifest` 를 다시 보내요. ①에는 파일 경로를 모르니 `file: null`, ③ 에는 실제 파일 이름이 들어가요. **③ 값을 최종으로 저장해 주세요.**
- 같은 촬영을 다시 submit 하면(직원이 방식을 바꿈) `edit` 을 새 값으로 바꿔 주세요. `mode: "phone"` 이면 AI 대기열에서 빼요.

## 2. 서버에 부탁드리는 것 (2026-12-14 지금 서버 기준)

지금 시험 서버(Laravel, `121-78-125-73.sslip.io`)는 ①에서 `edit`·`manifest` 를 저장하지 않고, ② 파일 주소가 바뀌어 404 가 나요(웹·앱 모두 업로드 실패). 앱의 ①은 「보낸 값이 올바르지 않아요」(사진 0장 `planned.photo: 0` · 소재지 없음으로 보임)로 거절돼요.

1. **②의 파일 올리기 주소** — 바뀌었다면 새 주소를 알려 주세요(웹 `lib/upload.ts`, 앱 `lib/ai_upload.dart` 를 맞춰요). 확인 번호(id)는 이제 26자(ULID)여도 괜찮아요.
2. **`edit`·`manifest` 저장** — `shoots` 표에 `edit jsonb`, `manifest jsonb`, `edit_status text`(queued · editing · done · failed) 칸 추가.
3. **manifest.json 파일** — submit 때 `shoots/{id}/manifest.json` 으로도 저장(각 clip 에 `url`·`size` 붙여서) → AI 편집기가 이 파일 하나만 읽으면 되게.
4. **영상 개수 한도** — 지금 영상 12개까지만 받아요. 촬영팀은 필수만 14개, 최대 90칸이라 **최소 100개**로 올려 주세요.
5. **소재지·차량번호** — 2026-12-15부터 소재지 칸은 앱·웹 모두 없어요(항상 `sido: "미입력"`). 딜러·촬영팀 모두 `region.sido` 가 `"미입력"` 이어도 받아 주세요. 대신 ①에 `vehicle: { carNo, carName }` 이 함께 와요(차량번호 필수, 차량명 선택).
6. (선택) AI 편집이 끝나면 `editStatus: "done"` 과 완성 영상 주소(`result.url`)를 ④ 로 볼 수 있게.

규격대로 받는 시험 서버: `shootkit-api/시험용_AI편집_서버.mjs` (node 하나로 실행, 내 컴퓨터에서만). 웹·앱 둘 다 이 서버로 끝까지 올라가는 것을 확인했어요.

## 3. edit (편집 요청)

```json
{ "mode": "ai", "memo": "헤드램프를 강조해 주세요" }
```

| 칸 | 뜻 |
|---|---|
| `mode` | `"ai"` = AI 자동 편집 맡기기 · `"phone"` = 폰에서 직접 만들기(서버 편집 안 함) |
| (길이) | 보내지 않아요. 숏폼 길이·구성은 서버의 자동화 프롬프트가 영상 정보로 정해요. |
| `memo` | 직원이 적은 편집 요청(선택, 200자까지) |

## 4. manifest (영상 설명 JSON)

```json
{
  "manifestVersion": "1.0",
  "purpose": "ai_edit",
  "client": "bbm-shorts-staff-android",
  "role": "crew",
  "localShootId": "94d76c0045306a90",
  "createdAt": "2026-12-15T06:40:35.224Z",
  "catalogVersion": "2026-12-14",
  "vehicle": { "carName": "그랜저 IG 3.0 익스클루시브", "carNo": "12가3456", "conditions": [] },
  "region": null,
  "edit": { "mode": "ai", "memo": "파노라마 선루프를 강조해 주세요" },
  "clips": [
    {
      "n": 7,
      "file": "07-테일램프_점등.mp4",
      "stage": "opt-taillamp_on",
      "optionId": "taillamp_on",
      "label": "테일램프 점등",
      "desc": "켜진 테일램프 근접",
      "zone":  { "id": "exterior", "label": "외관" },
      "group": { "id": "rear", "label": "후면·트렁크" },
      "priority": 0, "priorityLabel": "필수", "required": true,
      "useInVideo": true,
      "ruleId": "led",
      "order": 25,
      "durationSec": 3.6,
      "note": null,
      "take": 1,
      "recordedAt": "2026-12-15T06:40:58.169Z",
      "aiHint": "이 영상은 「테일램프 점등」 장면입니다 (외관 › 후면·트렁크). 촬영 안내: 켜진 테일램프 근접 · 편집 규칙: led"
    }
  ],
  "photos": [
    { "n": 1, "file": "01-좌측_전면_45.jpg", "slot": "front-left-45", "label": "좌측 전면 45°", "takenAt": "2026-12-15T06:40:41.393Z", "aiHint": "이 사진은 「좌측 전면 45°」 사진입니다." }
  ],
  "summary": { "photoCount": 15, "clipCount": 14, "totalSec": 58.9, "requiredDone": 12, "requiredTotal": 12 }
}
```

> **앱 · 웹 같은 모양(2026-12-15)**: 직원은 앱으로도, 웹으로도 찍어요. 어느 쪽으로 찍든 **서버가 받는 칸 이름과 구조는 똑같아요**(파일 이름 규칙 `nn-칸_이름.mp4/jpg` 도 같음). 다른 것은 아래뿐이에요.
> - `client`: 앱 = `bbm-shorts-staff-android`, 웹 = `nuxt-shootkit` (어디서 찍었는지)
> - 한쪽만 아는 값은 다른 쪽이 `null` 로 보내요: `take`·`recordedAt`·`takenAt`(앱만 앎), `note`(웹만 적을 수 있음), `region`은 2026-12-15부터 앱·웹 모두 소재지 칸이 없어 늘 `null`(①의 `region` 은 `{ sido: "미입력", gugun: null }`), `conditions`는 2026-12-15부터 앱·웹 모두 늘 `[]`(오픈카·전기차 고르기를 없애고 모든 칸을 보여 줌)
> - 매물번호 · 직원 이름은 2026-12-15부터 앱 · 웹 모두 보내지 않아요.
> - 시각(`createdAt`·`recordedAt`·`takenAt`)은 모두 UTC(끝이 `Z`)
> - ① 처음 요청(`POST /api/shoots`)의 manifest 는 `file` 이 `null`, ③ 등록 확인(`submit`)의 manifest 에 실제 파일 이름이 들어가요.

| 칸 | 뜻 · AI 가 쓰는 법 |
|---|---|
| `label` · `aiHint` | **이 영상이 무엇인지.** 영상을 분석하지 않고도 장면을 알 수 있어요. 자막 문구 초안에도 써요. |
| `optionId` · `ruleId` | 옵션 목록(`assets/catalog.json` = 웹 `data/video-options.json`)의 칸 ID · 「11_옵션별_편집규칙」 규칙 ID. 컷 길이·효과를 규칙표에서 바로 찾아요. |
| `zone` · `group` · `order` | 차 한 바퀴 동선 순서. 편집 순서의 기본값. |
| `priority` · `required` | 0 = 필수(기본 컷), 1~3 = 넣는 순서. 숏폼에 다 못 넣으면 숫자가 작은 것부터 넣어요. |
| `photos[]` (2026-12-15) | 함께 올린 **사진 목록**: 번호 `n`, 서버에 올라간 파일 이름 `file`, 사진 칸 ID `slot`(예: `front-left-45`, 앱·웹 같은 ID), 어느 부위 사진인지 `label`·`aiHint`. 칸을 정하지 않은 사진은 `label: "기타"`. 사진이 없으면 `[]`. 영상이 없으면 `clips` 가 `[]` 이고 사진만으로 숏폼을 만들어 주세요. `summary.photoCount` 에 장수가 있어요. 찍은 시각 `takenAt` 은 앱만 알아요(웹은 null). |
| `useInVideo` | false 면 숏폼에 넣지 않는 참고 영상(서류 등). |
| `note` | 촬영자가 그 칸에 적은 메모(예: 「운전석 앞범퍼 작은 흠집」). 웹에서만 적을 수 있어요(앱은 null). |
| `stage` | 칸의 내부 이름(`opt-` + optionId). 딜러 영상은 촬영 단계 이름. |
| `take` · `recordedAt` | 같은 칸을 몇 번째로 찍었는지 · 찍은 시각. 앱만 알아요(웹은 null). |
| `localShootId` | 폰 안의 촬영 번호. 같은 촬영을 다시 올리면 같은 값이에요. |
| `vehicle.carNo` · `vehicle.carName` | **차량번호는 필수**(웹·앱 모두 촬영 시작 전에 맨 먼저 적어야 촬영으로 넘어가요, 띄어쓰기 뺀 형태 예: `12가3456`). **차량명은 선택**이라 빈 글자(`""`)로 올 수 있어요(웹은 `conditions: []`). 차량명이 비었으면 자동화 프롬프트는 영상 정보만으로 소개해 주세요. 차량번호는 매물 확인에 써요(숏폼 화면에 번호를 넣을지는 서버 쪽에서 정해 주세요). |

웹(딜러 촬영 단계)처럼 옵션 칸이 아닌 영상은 `optionId`·`zone`·`ruleId` 가 `null` 이고 `label`·`desc` 만 있어요. 앨범에서 불러온 영상은 `label: "불러온 영상"` 이라 AI 가 직접 봐야 해요.

## 5. 파일 위치

| 어디 | 파일 |
|---|---|
| 앱 | `lib/ai_upload.dart`(manifest·올리기), `lib/screens/ai_request_screen.dart`, `lib/screens/result_screen.dart`(고르기) |
| 웹 | `lib/ai-manifest.ts`, `lib/upload.ts`, `components/shoot/EditChoice.vue`, `components/shoot/ShootRegister.vue` |
| 시험 서버 | `shootkit-api/시험용_AI편집_서버.mjs` |

앱 서버 주소는 빌드할 때 바꿀 수 있어요: `flutter build apk --dart-define=API=https://새서버주소` (기본값 = 지금 시험 서버).
