/* 운영 설정 — 배포 전 이 파일만 수정하면 됩니다. 비밀값은 여기에 절대 넣지 않습니다. */
window.LC_CONFIG = {
  // 구글 시트 서버 주소 (server/Code.gs 를 배포하면 나오는 .../exec 주소)
  // 비워두면 화면은 그대로 동작하고, 기록만 쌓이지 않습니다.
  ENDPOINT: "",

  // 콘텐츠 식별자 (시트에 함께 기록)
  CONTENT_ID: "parent-benefit-v2",

  // 회원만 볼 수 있게 할지. true 면 회원 링크(uid)가 없는 방문자는 카카오 가입 화면을 먼저 봅니다.
  REQUIRE_MEMBER: true,

  // 앱이 배너 링크에 붙여 주는 회원 식별자 이름 (예: ?uid=...&ts=...&sig=...)
  UID_PARAM: "uid",

  // 라이프캐치 카카오 회원가입(로그인) 주소. 가입을 마치면 회원 링크를 붙여 이 페이지로 돌려보내야 합니다.
  SIGNUP_URL: "https://go.lifecatch.co.kr/",

  // 공유할 때 쓰는 이 콘텐츠의 주소. 비워두면 지금 열린 주소를 씁니다.
  SHARE_URL: "",

  // 동의 문구 버전 (문구를 바꾸면 올리세요. 시트에 함께 기록됩니다)
  CONSENT_VERSION: "2026-12-31",

  // 개인정보 처리방침 주소
  PRIVACY_URL: "https://www.lifecatch.co.kr/",

  // 안내 약속 문구
  GUIDE_SLA: "영업일 기준 3일 안에 앱 알림이나 카카오 알림톡으로 보내드릴게요.",

  // 앱이 자체 뒤로 가기 버튼을 띄우면 false 로 바꾸세요.
  SHOW_BACK: true
};
