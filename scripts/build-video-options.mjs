// 촬영팀 영상 옵션 목록(data/video-options.json) 생성기. 실행: node scripts/build-video-options.mjs data/video-options.json
// 항목 표기: [id, 이름, 촬영 안내, 우선순위(0=기본 컷 · 1~3=구글시트 1차~3차), 편집규칙ID|null, 추가속성]
import { writeFileSync } from 'node:fs';

const W = { recSec: 8 }; // 와이드 컷은 8초 권장 (엑셀 기준)

// 2026-12-14 확장: 구글시트 「옵션 설명 · 캡처 전수대장」(300편)에 나온 옵션을 모두 칸으로 넣었다.
// 우선순위 = 300편 중 나온 영상 수 기준(대략 90편 이상 1차 · 25편 이상 2차 · 그 아래 3차) + 편집규칙 마스터 10대 옵션은 한 단계 위.
// 묶음 안에서는 우선순위 순서(필수 → 1차 → 2차 → 3차)로 놓여, 드물고 덜 중요한 칸이 뒤로 간다. 괄호 안 숫자 = 300편 중 나온 영상 수.
const zones = [
  { id: 'exterior', label: '외관', groups: [
    { id: 'front_wide', label: '전면 와이드', guide: '차 앞 운전석 쪽 모서리에 서서 시작해요.', items: [
      ['front34_wide', '앞 3/4 와이드', '운전석 쪽 앞 모서리에서 차 전체가 화면에 들어오게', 0, null, W],
      ['front_low_wide', '로우 와이드', '무릎 높이로 낮춰 앞모습을 천천히', 1, null, W],
      ['convertible_roof', '루프 개폐', '오픈카만. 지붕이 열리는 동작 전체', 2, null, { condition: 'convertible', recSec: 10 }],
    ]},
    { id: 'front_detail', label: '앞코·라이트', guide: '차 정면으로 이동해요. 시동과 라이트를 켜 두세요.', items: [
      ['headlamp_on', '헤드램프 점등', '켜진 헤드램프 근접. 모양이 보이게', 0, 'led'],
      ['emblem', '엠블럼', '앞 엠블럼 근접', 1, null],
      ['grille_bumper', '그릴·범퍼', '그릴에서 범퍼까지 천천히 내려오며', 1, null],
      ['drl_fog', '주간주행등·안개등', '주간주행등이나 안개등이 켜진 모습', 2, null],
      ['front_camera', '전면 카메라', '그릴이나 엠블럼 속 전면 카메라 렌즈', 2, 'surround'],
      ['front_sensor', '앞 주차 센서', '범퍼의 센서 위치를 손가락으로 가리키며', 3, 'parking'],
      ['active_grille', '액티브 그릴 셔터', '그릴 안 날개가 열리고 닫히는 모습', 3, null],
    ]},
    { id: 'hood', label: '본넷·엔진룸', guide: '본넷을 열고 찍은 뒤 꼭 닫아요.', items: [
      ['engine_bay', '엔진룸 전체', '열린 본넷 위에서 엔진룸 전체', 1, 'engine'],
      ['engine_detail', '엔진 커버·배지', '엔진 커버 로고나 배기량 표기 근접', 2, 'power'],
      ['frunk', '프렁크(앞 트렁크)', '전기차만. 앞 트렁크를 열고 안쪽 공간', 3, 'cargo', { condition: 'ev' }],
    ]},
    { id: 'wheel', label: '바퀴', guide: '앞바퀴 옆으로 이동해요.', items: [
      ['wheel_tire', '휠·타이어', '휠 전체에서 타이어 원주까지', 0, 'wheel_size'],
      ['tire_spec', '휠 인치·타이어 규격', '타이어 옆면 규격 글자(예: 245/45R19) 근접', 2, 'wheel_size'],
      ['brake_caliper', '캘리퍼·디스크', '휠 살 사이 캘리퍼와 디스크 접사', 2, 'brake'],
      ['rear_steer', '후륜 조향', '뒷바퀴가 꺾인 모습. 안전한 정차 상태에서만', 3, 'rear_steer'],
    ]},
    { id: 'side', label: '측면', guide: '운전석 쪽 옆면을 따라 뒤로 걸어가요.', items: [
      ['side_profile', '측면 라인', '앞에서 뒤로 걸으며 옆모습 전체', 0, null, W],
      ['side_mirror', '사이드미러·후측방 경고', '미러와 경고등 위치 근접', 2, 'blind'],
      ['carbon_trim', '카본 장식', '카본 미러·립·사이드 스커트 등 카본 무늬 근접', 2, null],
      ['soft_close', '소프트 클로징 도어', '문을 살짝 닫으면 저절로 끌려 닫히는 마지막 순간', 3, 'soft_close'],
      ['side_step', '전동 사이드 스텝', '문을 열면 발판이 내려오는 동작', 3, 'side_step'],
      ['wide_fender', '와이드 펜더·에어로 파츠', '낮은 자세로 펜더 아치나 범퍼 플랩', 3, null],
      ['ev_charge_port', '충전구', '전기차·하이브리드만. 충전구 덮개를 열고 근접', 3, 'ev_fast', { condition: 'ev' }],
    ]},
    { id: 'rear', label: '후면·트렁크', guide: '차 뒤로 이동해요. 트렁크는 찍은 뒤 닫아요.', items: [
      ['taillamp_on', '테일램프 점등', '켜진 테일램프 근접', 0, 'led'],
      ['rear_wide', '뒤 와이드', '차 뒤 정면에서 차 전체', 0, null, W],
      ['exhaust', '배기구', '머플러 팁 근접', 1, null],
      ['rear34_wide', '뒤 3/4 와이드', '조수석 쪽 뒤 모서리에서 차 전체', 1, null, W],
      ['cargo_space', '트렁크 공간', '열린 트렁크 안쪽 전체', 2, 'cargo'],
      ['power_liftgate', '전동 트렁크', '버튼을 누르고 트렁크가 열리는 동작 전체', 2, 'liftgate', { recSec: 8 }],
      ['spoiler', '스포일러', '트렁크 위 스포일러. 전동이면 올라오는 모습', 2, null],
      ['seat_fold', '시트 폴딩', '2열을 접은 뒤 넓어진 적재 공간', 3, 'cargo'],
      ['exhaust_sound', '가변 배기 소리', '배기 모드를 바꾸고 소리가 들리게(소리 켜고 촬영)', 3, null, { recSec: 8 }],
      ['rear_camera_lens', '후방 카메라 렌즈', '번호판 위 렌즈 위치', 3, 'rear_cam'],
      ['rear_sensor', '뒤 주차 센서', '뒤 범퍼 센서를 손가락으로 가리키며', 3, 'parking'],
    ]},
  ]},
  { id: 'interior', label: '실내', groups: [
    { id: 'driver_door', label: '운전석 문', guide: '운전석 문을 열어요.', items: [
      ['door_open_interior', '문 열린 실내', '열린 문 밖에서 실내 전체', 0, null],
      ['door_trim', '도어 트림', '도어 안쪽 마감과 손잡이', 1, null],
      ['door_speaker', '오디오 스피커', '스피커 그릴과 브랜드 로고(부메스터·B&O 등)', 2, 'audio'],
      ['ambient_light', '앰비언트 라이트', '도어·대시보드의 켜진 조명 띠', 2, 'ambient'],
      ['memory_seat_button', '메모리 시트 버튼', '도어의 메모리 버튼(1·2·3) 근접', 3, 'seat_memory'],
      ['door_umbrella', '도어 우산', '도어 안 우산을 꺼내는 동작', 3, null],
    ]},
    { id: 'cockpit', label: '운전석·계기', guide: '운전석에 앉아서 찍어요.', items: [
      ['steering_dash', '스티어링·대시보드', '운전석 시점에서 핸들과 대시보드', 0, null],
      ['cluster_mileage', '계기판 주행거리', '계기판 주행거리 숫자가 읽히게', 0, 'trim'],
      ['paddle_shift', '패들 시프트', '핸들 뒤 패들을 손가락으로 당기는 모습', 2, null],
      ['drive_mode', '드라이브 모드', '모드 버튼을 누르고 계기판이 바뀌는 모습', 2, 'drive_mode'],
      ['performance_screen', '출력·성능 표시', '계기판·화면의 출력·토크·가속 숫자나 성능 화면', 2, 'power'],
      ['hud', '헤드업 디스플레이', '앞유리에 비친 HUD 화면', 2, 'hud'],
      ['cruise_buttons', '크루즈 컨트롤 버튼', '핸들의 차간거리·크루즈 버튼 근접', 3, 'acc'],
      ['airbag', '에어백 표시', '핸들·대시보드·기둥의 AIRBAG 글자', 3, null],
      ['lane_assist', '차로 유지 보조', '버튼이나 계기판의 차로 보조 표시', 3, 'lane'],
      ['tpms', '타이어 공기압 표시', '계기판의 타이어 공기압 화면', 3, null],
      ['digital_mirror', '디지털 룸미러', '룸미러 레버를 당겨 화면으로 바뀌는 모습', 3, 'mirror'],
    ]},
    { id: 'center', label: '센터 화면·콘솔', guide: '운전석에서 오른쪽 가운데를 찍어요.', items: [
      ['center_display', '센터 화면', '센터 화면 전체(내비 또는 홈 화면)', 0, 'display'],
      ['android_auto', 'Android Auto', 'Android Auto 화면 또는 메뉴', 1, 'android'],
      ['carplay', 'Apple CarPlay', 'CarPlay 화면 또는 메뉴', 1, 'carplay'],
      ['wireless_charge', '무선 충전', '패드에 폰을 올리고 충전 표시', 1, 'wireless'],
      ['surround_view', '서라운드 뷰 화면', '360도 주변 화면을 켜서 탑뷰가 보이게', 1, 'surround'],
      ['gear_selector', '기어 레버', '기어 레버나 다이얼 근접', 1, null],
      ['console_storage', '콘솔 수납·냉장', '콘솔 뚜껑을 열고 수납·냉장 공간', 2, null],
      ['climate', '공조 장치', '온도 조절 버튼이나 공조 화면', 2, 'climate'],
      ['usb_c', 'USB-C 단자', '단자 모양과 위치가 보이게', 3, 'usb'],
      ['rear_cam_screen', '후방 카메라 화면', '후진 기어에서 후방 화면', 3, 'rear_cam'],
      ['navigation', '내비게이션', '지도 화면이 켜진 모습', 3, 'display'],
      ['auto_parking', '자동 주차 보조', '주차 보조 버튼이나 화면', 3, 'parking'],
      ['cup_holder', '컵홀더', '앞좌석 컵홀더. 덮개가 있으면 여는 동작까지', 3, null],
      ['voice_command', '음성 명령', '음성 버튼을 누르고 화면에 인식 표시가 뜨는 모습', 3, null],
      ['safety_settings', '긴급 제동 등 안전 설정', '화면의 운전자 보조·안전 설정 메뉴', 3, null],
      ['ev_battery', '배터리·주행가능거리', '전기차만. 배터리 잔량·주행가능거리·충전 화면', 3, 'ev_fast', { condition: 'ev' }],
    ]},
    { id: 'front_seats', label: '앞좌석', guide: '운전석 문 밖에서 좌석을 찍어요.', items: [
      ['seat_wide', '앞좌석 와이드', '운전석·조수석 좌석 전체와 소재', 0, null],
      ['seat_heat', '열선 시트', '열선 버튼을 누르고 불이 켜진 모습 → 좌석', 1, 'seat_heat'],
      ['seat_vent', '통풍 시트', '통풍 버튼·단수 → 좌석 통풍 구멍', 1, 'seat_vent'],
      ['seat_massage', '마사지 시트', '마사지 메뉴나 버튼 → 등받이', 1, 'seat_massage'],
      ['seat_leather', '시트 가죽·소재', '가죽 결·퀼팅·투톤 색이 보이게 근접', 3, null],
      ['seat_power', '전동 시트', '좌석 옆 스위치를 눌러 좌석이 움직이는 모습', 3, 'seat_power'],
      ['bucket_seat', '버킷 시트·헤드레스트 각인', '옆 볼스터나 헤드레스트 로고 근접', 3, null],
      ['seatbelt', '안전벨트 포인트', '색상 벨트나 벨트 버클 디자인', 3, null],
      ['neck_warmer', '목 주변 온풍', '오픈카만. 헤드레스트 아래 온풍구', 3, null, { condition: 'convertible' }],
    ]},
    { id: 'rear_seats', label: '2열·천장', guide: '뒷문을 열고 2열을 찍어요.', items: [
      ['rear_space', '2열 공간', '열린 뒷문에서 2열 전체와 무릎 공간', 0, null],
      ['panoramic_roof', '파노라마 선루프', '실내에서 올려다본 천장 유리. 가능하면 열리는 동작', 1, 'roof'],
      ['rear_independent', '2열 독립 시트·3열', '독립 좌석이나 3열이 보이게', 2, null],
      ['folding_table', '폴딩 테이블', '앞좌석 뒤 테이블을 펼치는 동작', 2, null],
      ['rear_display', '2열 화면', '뒷좌석 모니터(영상·앱 화면)', 3, 'display'],
      ['rear_climate', '2열 공조', '뒷좌석 송풍구와 온도 조절부', 3, 'climate'],
      ['legrest', '레그레스트', '다리 받침이 펼쳐지는 동작', 3, 'seat_legrest'],
      ['rear_seat_heat', '2열 열선·통풍', '뒷좌석 열선·통풍 버튼', 3, 'seat_heat'],
      ['rear_armrest', '2열 암레스트·컵홀더', '암레스트를 내리고 컵홀더·수납', 3, null],
      ['headrest_pillow', '헤드레스트 베개', '헤드레스트 쿠션 근접', 3, null],
      ['starlight', '스타라이트 천장', '불을 끄고 별빛 천장이 보이게', 3, null],
    ]},
  ]},
  { id: 'extra', label: '선택', groups: [
    { id: 'documents', label: '문서', guide: '편집 자료용이에요. 영상에는 직접 안 나올 수 있어요.', items: [
      ['option_sheet', '옵션표·가격표', '옵션표나 가격표를 글자가 읽히게', 3, null, { useInVideo: false }],
      ['spec_sheet', '제원표', '출력·토크·연비 등 제원이 적힌 종이나 화면', 3, null, { useInVideo: false }],
    ]},
  ]},
];

let order = 0;
for (const z of zones) for (const g of z.groups) {
  g.items = g.items.slice().sort((a, b) => a[3] - b[3]).map(([id, label, desc, priority, ruleId, extra = {}]) => ({
    id, label, desc,
    priority,
    required: priority === 0,
    minSec: 3,
    recSec: extra.recSec ?? 5,
    maxSec: 20,
    ruleId,
    condition: extra.condition ?? null,
    useInVideo: extra.useInVideo ?? true,
    order: ++order,
  }));
}

const catalog = {
  schemaVersion: '1.0',
  catalogVersion: '2026-12-14',
  title: '보배드림 직원 전용 숏폼 촬영 옵션 목록',
  video: { targetSec: 90, toleranceSec: 10, minClipSec: 3, aspect: '9:16', width: 1080, height: 1920, fps: 30 },
  priorityLabels: { 0: '기본 컷(필수)', 1: '1차', 2: '2차', 3: '3차' },
  conditions: { convertible: '오픈카만', ev: '전기차·하이브리드만' },
  prep: ['차량 외부 세차·실내 정리', '시동 켜기', '헤드램프·테일램프 켜기', '모든 문·트렁크·본넷 닫기', '폰 세로로 잡기'],
  sources: [
    '20261118_딜러_숏폼_촬영순서_부위정리.xlsx (촬영 순서 20컷·6자리 동선)',
    '나세르 300편 매뉴얼 · 11_옵션별_편집규칙 (ruleId = 정규화 ID)',
    '나세르 300편 매뉴얼 · 옵션 설명 · 캡처 전수대장 (나온 영상 수로 우선순위)',
  ],
  zones,
};

writeFileSync(process.argv[2], JSON.stringify(catalog, null, 2) + '\n');
const items = zones.flatMap(z => z.groups.flatMap(g => g.items));
const core = items.filter(i => i.required);
console.log('묶음', zones.reduce((n, z) => n + z.groups.length, 0), '/ 칸', items.length, '/ 기본 컷', core.length,
  '/ 기본 컷 권장 합계', core.reduce((s, i) => s + i.recSec, 0) + '초',
  '/ 기본 컷 최소 합계', core.reduce((s, i) => s + i.minSec, 0) + '초');
console.log('우선순위별', [0, 1, 2, 3].map(p => p + ':' + items.filter(i => i.priority === p).length).join(' '));
const ids = items.map(i => i.id); console.log('중복 ID', ids.length - new Set(ids).size);
