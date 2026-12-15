// 차량번호(2026-12-14 정책): 웹·앱 모두 차량번호가 첫 필수값이다. 적어야 사진·영상 촬영으로 넘어간다.
// 형식: 12가3456 · 123가4567 · 서울12가3456(옛 지역 번호판). 띄어쓰기는 빼고 본다.
export const normCarNo = (s: string) => s.replace(/\s+/g, "");
export const CAR_NO_RE = /^([가-힣]{2})?\d{2,3}[가-힣]\d{4}$/;
export const carNoValid = (s: string) => CAR_NO_RE.test(normCarNo(s));
/** 비었으면 「적어 주세요」, 형식이 틀리면 「형식」 안내, 맞으면 "" */
export const carNoError = (s: string) => (!normCarNo(s) ? "차량번호를 적어 주십시오" : carNoValid(s) ? "" : "차량번호 형식을 확인해 주십시오 (예: 12가3456)");
