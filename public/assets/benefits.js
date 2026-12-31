/* 혜택 데이터 + 개인화 규칙
 * 금액·기준은 매년 1월 고시로 바뀝니다. 연초에 이 파일의 숫자만 갱신하세요.
 * - when(a): 응답값 a 로 노출 여부 판단
 * - cash(a): 현금성 지원 연간 최대액(만원). care(a): 서비스 지원 한도 연간 환산(만원)
 */
(function () {
  function age(a) { return a.ageNum || 60; }
  function has(a, c) { return (a.concerns || []).indexOf(c) > -1; }
  function needsHelp(a) { return a.status !== "independent"; }
  function noGrade(a) { return a.grade === "none" || a.grade === "unknown"; }

  // 2026년 재가급여 월 한도액(원). 2027년에는 등급별 2만3,880원~37만8,500원 인상 예정.
  var LTC_LIMIT = { g1: 2512900, g3: 1528200, g5: 1208900 };
  function ltcMonthly(a) {
    if (a.status === "bedridden") return LTC_LIMIT.g1;
    if (a.status === "daily") return LTC_LIMIT.g3;
    return LTC_LIMIT.g5;
  }
  function man(won) { return Math.round(won / 10000); }

  var BENEFITS = [
    {
      id: "ltc_apply",
      tag: "요양",
      title: "노인장기요양보험 등급 신청",
      amount: function (a) { return "월 최대 약 " + man(ltcMonthly(a)) + "만원 한도 서비스"; },
      why: function (a) {
        return a.status === "independent"
          ? "기억력·거동이 걱정된다고 하셨어요. 일상에 도움이 필요해지기 시작하면 등급을 받아 방문요양·주야간보호를 이용할 수 있어요."
          : "일상생활에 도움이 필요하시다면 장기요양 등급부터 확인해 보세요. 등급을 받으면 요양보호사 방문, 주야간보호, 방문목욕 비용의 85%를 보험이 부담해요.";
      },
      detail: [
        "대상: 만 65세 이상, 또는 치매·뇌혈관질환 등 노인성 질병이 있는 65세 미만",
        "본인부담: 집에서 받는 재가급여 15%, 시설급여 20% (소득에 따라 추가 감경)",
        "등급에 따라 월 한도액이 달라져요 (2026년 1등급 251만 2,900원 ~ 인지지원등급 67만 6,320원)",
        "2027년부터 한도액이 등급별로 인상되고 1·2등급 방문요양 횟수가 늘어나요"
      ],
      how: "국민건강보험공단 지사 방문, ☎1577-1000, 또는 'The건강보험' 앱에서 신청 → 방문조사 → 약 30일 내 등급 판정",
      when: function (a) {
        return a.living !== "facility" && noGrade(a) && (needsHelp(a) || has(a, "memory") || has(a, "mobility")) && (age(a) >= 65 || has(a, "memory"));
      },
      care: function (a) { return needsHelp(a) ? man(ltcMonthly(a) * 0.85 * 12) : 0; },
      priority: 100
    },
    {
      id: "ltc_more",
      tag: "요양",
      title: "장기요양 등급 혜택 더 챙기기",
      amount: function () { return "복지용구 연 160만원 한도 외"; },
      why: function (a) {
        return a.grade === "applying"
          ? "등급 신청 중이시네요. 판정이 나오면 바로 쓸 수 있는 혜택을 미리 알아두세요."
          : "이미 등급이 있으시네요. 등급이 있어도 한도를 다 쓰지 못하거나, 함께 받을 수 있는 혜택을 놓치는 경우가 많아요.";
      },
      detail: [
        "복지용구: 전동침대·휠체어·안전손잡이 등 연 160만원 한도, 본인부담 15%",
        "가족휴가제: 돌보는 가족이 쉴 수 있도록 단기보호·종일 방문요양 지원",
        "본인부담 감경: 소득·재산 기준에 따라 본인부담금 40~60% 감경",
        "2027년: 1등급 3시간 방문요양 월 44회→48회, 2등급 40회→45회로 확대"
      ],
      how: "이용 중인 장기요양기관 또는 국민건강보험공단(☎1577-1000)에 문의",
      when: function (a) { return a.grade === "has" || a.grade === "applying"; },
      cash: function () { return 0; },
      care: function () { return Math.round(160 * 0.85); },
      priority: 95
    },
    {
      id: "basic_pension",
      tag: "생활비",
      title: "기초연금",
      amount: function (a) { return a.who === "both" ? "두 분 합산 월 최대 약 56만원" : "월 최대 34만 9,700원"; },
      why: function (a) {
        return a.pension === "unknown"
          ? "65세 이상 어르신의 약 70%가 대상인데, 신청하지 않으면 받을 수 없어요. 예전에 탈락했어도 기준이 해마다 올라서 다시 신청하면 받는 경우가 많아요."
          : "아직 받지 않고 계시네요. 소득·재산 기준이 매년 올라서, 예전에 탈락했어도 다시 신청하면 받는 경우가 많아요.";
      },
      detail: [
        "대상: 만 65세 이상, 소득인정액이 단독 월 247만원·부부 월 395만 2천원 이하 (2026년 기준)",
        "부부가 함께 받으면 각각 20% 감액돼요",
        "만 65세 생일이 속한 달의 한 달 전부터 신청할 수 있어요",
        "2027년 선정기준액·연금액은 1월 고시 후 달라질 수 있어요"
      ],
      how: "주소지 주민센터, 국민연금공단 지사, 또는 복지로(bokjiro.go.kr)에서 신청 — 자녀가 대리 신청할 수 있어요",
      when: function (a) { return age(a) >= 65 && a.pension !== "yes"; },
      cash: function (a) { return a.who === "both" ? 671 : 420; },
      priority: 90
    },
    {
      id: "pension_soon",
      tag: "생활비",
      title: "기초연금 미리 준비하기",
      amount: function () { return "65세부터 월 최대 34만 9,700원"; },
      why: function () { return "아직 65세 전이시네요. 생일 한 달 전부터 신청할 수 있어서, 미리 알아두면 첫 달부터 빠짐없이 받을 수 있어요."; },
      detail: [
        "신청이 늦어지면 늦어진 기간만큼은 소급해서 받을 수 없어요",
        "소득인정액 기준: 단독 월 247만원·부부 월 395만 2천원 이하 (2026년 기준)"
      ],
      how: "만 65세 생일이 속한 달의 한 달 전부터 주민센터·국민연금공단·복지로에서 신청",
      when: function (a) { return age(a) < 65; },
      priority: 40
    },
    {
      id: "telecom",
      tag: "생활비",
      title: "이동통신 요금 감면",
      amount: function () { return "월 최대 약 1만 1천원"; },
      why: function () { return "기초연금을 받고 계시면 휴대폰 요금도 감면받을 수 있어요. 따로 신청해야 해서 놓치는 분이 많아요."; },
      detail: ["대상: 기초연금 수급자", "월 통신요금의 50%, 최대 약 1만 1천원 감면"],
      how: "통신사 고객센터(☎114), 대리점, 주민센터, 복지로에서 신청",
      when: function (a) { return age(a) >= 65 && a.pension === "yes"; },
      cash: function () { return 13; },
      priority: 50
    },
    {
      id: "dementia_check",
      tag: "치매",
      title: "치매 조기검진",
      amount: function () { return "선별검사 무료"; },
      why: function (a) {
        return has(a, "memory")
          ? "기억력이 걱정된다고 하셨어요. 빨리 발견할수록 진행을 늦출 수 있어서, 가장 먼저 해보시길 권해요."
          : "만 60세부터는 증상이 없어도 무료로 검사받을 수 있어요. 건강하실 때 기준점을 만들어 두면 좋아요.";
      },
      detail: [
        "대상: 만 60세 이상 누구나 (치매안심센터 선별검사 무료)",
        "선별검사에서 인지 저하가 의심되면 진단·감별검사 비용도 소득 기준에 따라 지원",
        "치매로 진단되면 치매안심센터에 등록해 조호물품, 쉼터, 가족 상담을 이용할 수 있어요"
      ],
      how: "거주지 보건소 치매안심센터 방문 또는 치매상담콜센터 ☎1899-9988",
      when: function () { return true; },
      priority: function (a) { return has(a, "memory") ? 98 : 45; }
    },
    {
      id: "dementia_cost",
      tag: "치매",
      title: "치매 치료관리비 지원",
      amount: function () { return "월 최대 3만원 (연 36만원)"; },
      why: function () { return "치매 진단을 받고 약을 드시게 되면 약값과 진료비 본인부담금을 지원받을 수 있어요."; },
      detail: [
        "대상: 치매안심센터에 등록된 만 60세 이상 치매 환자",
        "소득 기준: 기준 중위소득 140% 이하 권고 (기준을 없앤 지자체도 있어요)",
        "치매 약제비·처방 당일 진료비의 본인부담금을 실비 지원"
      ],
      how: "거주지 보건소 치매안심센터에 신청",
      when: function (a) { return has(a, "memory"); },
      cash: function () { return 36; },
      priority: 80
    },
    {
      id: "custom_care",
      tag: "돌봄",
      title: "노인맞춤돌봄서비스",
      amount: function () { return "안부확인·가사지원 무료"; },
      why: function (a) {
        return a.living === "alone"
          ? "따로 지내시는 부모님께 생활지원사가 정기적으로 방문·전화해 안부를 살피고 일상을 도와드려요."
          : "두 분만 지내신다고 하셨어요. 장기요양 등급이 없어도 받을 수 있는 돌봄 서비스예요.";
      },
      detail: [
        "대상: 만 65세 이상 기초생활수급자·차상위·기초연금 수급자 중 돌봄이 필요한 어르신",
        "내용: 안부 확인, 가사 지원, 외출 동행, 사회참여 프로그램",
        "장기요양 등급을 받으면 중복 이용이 어려워요"
      ],
      how: "주소지 주민센터 방문 또는 ☎129(보건복지상담센터)",
      when: function (a) { return age(a) >= 65 && (a.living === "alone" || a.living === "couple") && a.grade !== "has" && a.status !== "bedridden"; },
      priority: 75
    },
    {
      id: "emergency",
      tag: "돌봄",
      title: "응급안전안심서비스",
      amount: function () { return "응급호출기 무료 설치"; },
      why: function () { return "따로 지내시면 넘어지거나 갑자기 아프실 때가 걱정되시죠. 혼자 사시는 부모님 댁에 응급호출기와 감지기를 설치해 119로 바로 연결해 줘요."; },
      detail: ["대상: 만 65세 이상 혼자 사는 어르신 등", "화재·활동량 감지기, 응급호출기 설치 및 응급관리요원 모니터링"],
      how: "주소지 주민센터 또는 지역 노인복지관에 신청",
      when: function (a) { return age(a) >= 65 && a.living === "alone"; },
      priority: 70
    },
    {
      id: "integrated_care",
      tag: "돌봄",
      title: "의료·요양 통합돌봄",
      amount: function () { return "방문진료·돌봄 통합 연계"; },
      why: function () { return "병원이나 시설에 가지 않고 살던 집에서 지내실 수 있도록, 방문진료·요양·일상돌봄을 한 번에 연결해 주는 제도예요."; },
      detail: [
        "2026년 3월 27일부터 전국 시행",
        "대상: 일상생활에 어려움이 있는 만 65세 이상 어르신 등",
        "보건의료·건강관리·장기요양·일상돌봄 4개 분야 서비스를 개인별 계획으로 연계"
      ],
      how: "주소지 읍·면·동 주민센터 또는 국민건강보험공단 지사에 신청",
      when: function (a) { return age(a) >= 65 && needsHelp(a) && a.living !== "facility"; },
      priority: 72
    },
    {
      id: "dental",
      tag: "의료",
      title: "임플란트·틀니 건강보험",
      amount: function () { return "본인부담 30%"; },
      why: function (a) {
        return has(a, "teeth")
          ? "치아가 걱정된다고 하셨어요. 65세부터는 임플란트와 틀니에 건강보험이 적용돼요."
          : "65세부터는 임플란트와 틀니에 건강보험이 적용돼요. 치과 가시기 전에 꼭 확인하세요.";
      },
      detail: ["임플란트: 평생 2개까지 본인부담 30%", "틀니: 7년마다 1회 본인부담 30%", "의료급여·차상위 대상자는 본인부담이 더 낮아요"],
      how: "치과에서 건강보험 적용 대상 여부 확인 후 등록·시술",
      when: function (a) { return age(a) >= 65; },
      priority: function (a) { return has(a, "teeth") ? 78 : 30; }
    },
    {
      id: "vaccine",
      tag: "의료",
      title: "어르신 무료 예방접종",
      amount: function () { return "독감·폐렴구균 무료"; },
      why: function () { return "65세 이상은 폐렴이 가장 위험한 질환 중 하나예요. 매년 독감, 1회 폐렴구균 접종을 무료로 받을 수 있어요."; },
      detail: ["인플루엔자(독감): 매년 가을 무료", "폐렴구균: 만 65세 이상 1회 무료"],
      how: "신분증 지참 후 가까운 지정 의료기관·보건소 방문 (예방접종도우미 nip.kdca.go.kr)",
      when: function (a) { return age(a) >= 65; },
      priority: 25
    },
    {
      id: "facility_cost",
      tag: "요양",
      title: "시설 이용 본인부담 감경",
      amount: function () { return "본인부담 40~60% 감경"; },
      why: function () { return "시설이나 병원에 계시면 매달 비용 부담이 크시죠. 소득·재산 기준에 따라 본인부담금을 줄일 수 있어요."; },
      detail: ["요양시설 본인부담은 20%지만, 감경 대상이면 8~12%로 낮아져요", "식사재료비·상급침실료 등 비급여는 별도예요"],
      how: "국민건강보험공단(☎1577-1000)에 감경 대상 여부 문의",
      when: function (a) { return a.living === "facility"; },
      priority: 85
    }
  ];

  // 결과 화면 '먼저 할 일'에 쓰는 한 줄 행동
  var ACT = {
    ltc_apply: "건강보험공단(1577-1000)에 장기요양 등급 신청하기",
    ltc_more: "이용 중인 기관에 남은 한도와 복지용구 물어보기",
    basic_pension: "주민센터나 복지로에서 기초연금 신청하기",
    pension_soon: "65세 생일 한 달 전에 기초연금 신청 알림 맞춰 두기",
    telecom: "통신사 114에 전화해 요금 감면 신청하기",
    dementia_check: "가까운 치매안심센터에서 무료 검사 예약하기",
    dementia_cost: "치매안심센터에 치료관리비 지원 물어보기",
    custom_care: "주민센터에 노인맞춤돌봄서비스 신청하기",
    emergency: "주민센터에 응급안전안심서비스 신청하기",
    integrated_care: "주민센터에 통합돌봄 상담 신청하기",
    dental: "치과에서 임플란트·틀니 보험 적용 확인하기",
    vaccine: "가까운 병원에서 무료 예방접종 받기",
    facility_cost: "건강보험공단(1577-1000)에 본인부담 감경 물어보기"
  };

  // 자녀(회원 본인)가 받는 혜택
  var CHILD = [
    {
      id: "tax",
      title: "연말정산 부양가족 공제",
      body: "만 60세 이상 부모님(연 소득금액 100만원 이하)은 1인당 150만원, 70세 이상이면 100만원을 더 공제받아요. 따로 살아도 실제로 부양하면 가능해요.",
      when: function () { return true; }
    },
    {
      id: "medical_tax",
      title: "부모님 의료비 세액공제",
      body: "부모님을 위해 낸 병원비·약값은 부모님 나이·소득과 관계없이 의료비 세액공제를 받을 수 있어요.",
      when: function (a) { return has(a, "chronic") || needsHelp(a); }
    },
    {
      id: "leave",
      title: "가족돌봄휴가·휴직",
      body: "부모님 돌봄이 필요하면 연 최대 10일 가족돌봄휴가, 연 최대 90일 가족돌봄휴직을 쓸 수 있어요.",
      when: function (a) { return a.carer === "me" || needsHelp(a); }
    }
  ];

  function stage(a) {
    if (a.living === "facility") return { key: "facility", name: "시설 돌봄 단계", desc: "비용 부담을 줄이고 놓친 혜택을 점검할 때예요." };
    if (a.status === "independent") return { key: "prepare", name: "미리 준비하는 단계", desc: "건강하실 때 검진과 연금부터 챙겨두면 좋아요." };
    if (a.status === "sometimes") return { key: "start", name: "돌봄이 시작되는 단계", desc: "지금 등급과 돌봄 서비스를 알아두면 가족의 부담이 크게 줄어요." };
    return { key: "full", name: "본격 돌봄 단계", desc: "가족만의 힘으로는 버거운 시기예요. 제도가 함께 나눠 질 수 있어요." };
  }

  function evaluate(a) {
    var list = BENEFITS.filter(function (b) { return b.when(a); }).map(function (b) {
      var p = typeof b.priority === "function" ? b.priority(a) : b.priority;
      return {
        id: b.id, tag: b.tag, title: b.title, amount: b.amount(a), why: b.why(a),
        detail: b.detail, how: b.how, priority: p, act: ACT[b.id] || b.title + " 알아보기",
        cash: b.cash ? b.cash(a) : 0, care: b.care ? b.care(a) : 0
      };
    }).sort(function (x, y) { return y.priority - x.priority; });
    var cash = 0, care = 0;
    list.forEach(function (b) { cash += b.cash; care += b.care; });
    return {
      benefits: list,
      child: CHILD.filter(function (c) { return c.when(a); }),
      cash: cash, care: care, total: cash + care,
      stage: stage(a)
    };
  }

  window.LC_BENEFITS = { evaluate: evaluate };
})();
