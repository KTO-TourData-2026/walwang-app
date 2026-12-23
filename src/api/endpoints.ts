// 도메인별 API 엔드포인트. path 파라미터가 있으면 함수로 둔다.
// 명세(11.01판, 이메일 인증 추가) 기준. baseURL은 apiClient에서 붙으므로 여기선 경로만.
export const API_ENDPOINTS = {
  user: {
    signUp: "/user/signUp",
    login: "/user/login",
    kakaoLogin: "/user/oauth/kakao",
    kakaoSignUp: "/user/oauth/kakao/signUp",
    kakaoLink: "/user/me/social/kakao", // POST 연동 · DELETE 해제 (이메일 회원만)
    passwordResetSend: "/user/password-reset/send",
    passwordResetConfirm: "/user/password-reset/confirm",
    logout: "/user/logout",
    reissue: "/user/reissue", // refreshToken으로 access 재발급(14일 슬라이딩)
    me: "/user/me", // GET(내 정보) · PATCH(수정) · DELETE(탈퇴)
    profileImage: "/user/me/profile-image", // PUT 등록 · DELETE 삭제
    settings: "/user/me/settings", // PATCH 공개 범위
    myReviews: "/user/me/reviews", // 본인 리뷰 목록(page,size)
    // 이메일은 중복 확인 API 대신 인증번호 발송→확인으로 검증한다(확인 응답의 verificationToken을 signUp에 동봉).
    emailVerificationSend: "/user/email-verification/send",
    emailVerificationConfirm: "/user/email-verification/confirm",
    checkNickname: "/user/check-nickname",
    savedStores: "/user/store",
    savedCourses: "/user/me/saved-courses",
    savedCourseDetail: (courseId: string) =>
      `/user/me/saved-courses/${courseId}`, // PATCH 이름 변경

    passport: "/user/me/passport",
    passportDetail: (passportId: string) => `/user/me/passport/${passportId}`,
    passportDiary: (passportId: string) =>
      `/user/me/passport/${passportId}/diary`, // PUT 저장 · DELETE 삭제
  },
  profile: {
    detail: (userId: string) => `/users/${userId}`,
    reviews: (userId: string) => `/users/${userId}/reviews`,
    passport: (userId: string) => `/users/${userId}/passport`,
    passportDetail: (userId: string, passportId: string) =>
      `/users/${userId}/passport/${passportId}`,
  },
  passport: {
    likes: (passportId: string) => `/passports/${passportId}/likes`, // POST 좋아요 · DELETE 취소
    comments: (passportId: string) => `/passports/${passportId}/comments`, // GET 목록 · POST 작성
    comment: (commentId: string) => `/comments/${commentId}`, // DELETE
    commentReports: (commentId: string) => `/comments/${commentId}/reports`, // POST 신고
  },
  friend: {
    list: "/friends",
    detail: (userId: string) => `/friends/${userId}`, // DELETE 친구 삭제
    requests: "/friends/requests", // GET 목록(box) · POST 요청
    request: (requestId: string) => `/friends/requests/${requestId}`, // DELETE 거절·취소
    accept: (requestId: string) => `/friends/requests/${requestId}/accept`,
    byCode: (friendCode: string) =>
      `/users/by-friend-code/${encodeURIComponent(friendCode)}`,
    block: (userId: string) => `/users/${userId}/block`, // POST 차단 · DELETE 해제
    blocks: "/user/me/blocks",
  },
  store: {
    list: "/stores",
    search: "/stores/search",
    detail: (storeId: string) => `/stores/${storeId}`,
    reviews: (storeId: string) => `/stores/${storeId}/reviews`,
    save: (storeId: string) => `/stores/${storeId}/save`, // POST 저장 · DELETE 해제
    alternatives: (storeId: string) => `/stores/${storeId}/alternatives`, // 거절 대체 장소(size 필수)
  },
  review: {
    base: "/reviews", // POST 등록
    receiptVerify: "/reviews/receipt-verify",
    detail: (reviewId: string) => `/reviews/${reviewId}`, // DELETE
    reports: (reviewId: string) => `/reviews/${reviewId}/reports`, // POST 신고
    tags: "/tags",
  },
  course: {
    recommend: "/courses/recommend",
    base: "/courses", // POST 저장
    compose: "/courses/compose", // POST 장소를 뺀 뒤 경로·거리 재계산(2~5곳)
    detail: (courseId: string) => `/courses/${courseId}`, // GET 상세 · DELETE 삭제
  },
  search: {
    parse: "/search/parse", // POST 문장 → 태그
  },
} as const;
