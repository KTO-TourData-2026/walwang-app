<div align="center">

<img src="assets/images/logo.png" alt="TripPaw 로고" width="120" />

# TripPaw: 나만의 반려견 산책코스 🦮

### **"우리 아이, 여기 들어갈 수 있을까?"**

실제 방문자의 인증 리뷰로 쌓아 올린 견종 크기별 반려견 동반 정보

<br />

![공모전](https://img.shields.io/badge/2026_관광데이터_활용_공모전-지정과제_6-1E88E5?style=flat-square)
![Platform](https://img.shields.io/badge/Platform-Android-3DDC84?style=flat-square&logo=android&logoColor=white)
![Version](https://img.shields.io/badge/version-v2.0.2-FF8A3D?style=flat-square)
![KTO OpenAPI](https://img.shields.io/badge/한국관광공사-KorPetTourService2-0055A4?style=flat-square)

<br />

[📲 원스토어에서 받기](https://m.onestore.co.kr/v2/ko-kr/app/0001008911) · [📦 최신 릴리즈 (v2.0.2 APK)](https://github.com/KTO-TourData-2026/walwang-app/releases/tag/v2.0.2)

<br />

<img width="1024" height="578" alt="11111" src="https://github.com/user-attachments/assets/5780f73b-d79e-48d3-adbc-59cfcfbf7dd5" />

</div>

<br />

## 📖 프로젝트 소개

반려견 동반 가능 여부는 매장마다 기준과 안내 방식이 제각각이고, 이를 미리 확인할 만한 **신뢰할 수 있는 데이터셋이 거의 없습니다.** 한국관광공사 API의 공식 데이터에서도 동반 가능 여부가 명시된 매장은 극히 일부이며, "반려견 동반 가능"이라고 적혀 있어도 **대형견은 거절되는 경우**가 많습니다. 그 결과 반려인은 헛걸음과 현장 갈등을 반복합니다.

**TripPaw**는 한국관광공사 OpenAPI의 공식 관광정보에서 출발해, **영수증과 반려견 사진으로 이중 인증한 실제 방문자 리뷰**를 누적하여 공식 데이터가 채우지 못하는 영역을 사용자가 직접 완성해 나가는 서비스입니다.

> **2026 관광데이터 활용 공모전 · 지정과제 6** — 팀 **왈왕(WalWang)** · 2026.08 ~ 2026.09 · Android 앱 · 서울 성동구 MVP에서 **전국**으로 확대
> 반려견 동반 여행·나들이를 계획하지만 사전 확인 수단이 없는 반려인을 위해 만들었습니다.

### 🐾 기존 서비스 vs TripPaw

|             | 기존 서비스                       | **TripPaw**                                                     |
| ----------- | --------------------------------- | --------------------------------------------------------------- |
| 데이터 출처 | 매장이 일방적으로 게시하는 안내문 | 공식 데이터 + **실제 방문자 리뷰**가 누적되며 확장되는 데이터셋 |
| 신뢰성      | 검증 없는 후기·광고성 리뷰        | **영수증 OCR(방문) + 반려견 사진(동반)** 이중 인증              |
| 판정 단위   | 동반 가능 / 불가                  | **소·중형견 / 대형견** 크기별 `가능 · 미확인 · 불가`            |
| 최신성      | 한 번 등록된 정보가 그대로 고착   | **시간 가중치**로 최근 리뷰를 더 크게 반영                      |
| 정보의 깊이 | 출입 가능 여부만               | 리뷰 텍스트 + **약 20종 해시태그** (테라스 한정, 전용 메뉴 등)  |
| 참여 동기   | 리뷰 작성은 의무·귀찮은 일        | 내 반려견 사진이 **하나뿐인 도장**이 되어 **여권**에 모이고, **일기·친구**와 함께 남기는 수집 경험 |

<br />

## 📌 목차

- [📖 프로젝트 소개](#-프로젝트-소개)
- [✨ 주요 기능](#-주요-기능)
- [🧭 핵심 사용자 흐름](#-핵심-사용자-흐름)
- [🧠 How It Works](#-how-it-works)
- [🌐 활용 공공데이터 · API](#-활용-공공데이터--api)
- [🏗 시스템 아키텍처](#-시스템-아키텍처)
- [🛠 기술 스택](#-기술-스택)
- [📁 FE 프로젝트 구조](#-fe-프로젝트-구조)
- [🚀 발전 계획](#-발전-계획)
- [👥 팀 소개](#-팀-소개)

<br />

## ✨ 주요 기능

### 🗺 #동반가능매장조회 - 지도 기반 매장 탐색 및 크기별 동반 가능 여부 확인

<div align="center">

|                 지도 기반 매장 조회             |            매장 상세         |               리뷰 전체보기<br/>(들어갔어요)               |               리뷰 전체보기<br/>(거절당했어요)               | 동반 정보 출처 |
| :---: | :---: | :---: | :---: | :---: |
| <img width="1080" height="2400" alt="screen_20260921_053305" src="https://github.com/user-attachments/assets/c6d99258-14f2-49a3-887b-39af04719a2d" /> | <img width="900" height="2000" alt="image" src="https://github.com/user-attachments/assets/10aa495a-f39e-48b2-873c-c7ca421a66f3" /> | <img width="1080" height="2400" alt="image" src="https://github.com/user-attachments/assets/1e2cc021-0a99-40c9-9d1d-15e3c1ed2bbe" /> | <img width="1080" height="2400" alt="image" src="https://github.com/user-attachments/assets/ec0910cd-c4f6-44db-94e1-d28c389a8d12" /> | <img width="1080" height="2400" alt="동반 정보 출처" src="https://github.com/user-attachments/assets/cc263ea1-771c-4f02-aebe-0297295662c6" /> |

</div>

- **전국**의 반려견 동반 가능 매장을 지도에서 조회합니다. 지도를 옮기면 보이는 지역의 매장을 다시 불러옵니다.
- 매장 이름으로 검색하면 **지도 중심에서 가까운 순**으로 보여주고, 선택한 매장으로 지도를 이동합니다.
- **소·중형견 / 대형견 필터**로 내 반려견이 입장 가능한 매장을 즉시 확인합니다.
- 매장 상세에서 크기별 `가능 / 미확인 / 불가` 상태, 인기 해시태그, 최근 리뷰를 확인합니다.
- 공식 출처로 검증된 매장은 **동반 정보의 출처**(한국관광공사, 한국문화정보원 등)를 함께 표시합니다.
- 각 상태는 인증 리뷰의 누적 비율과 시간 가중치로 **자동 산정**됩니다. → [판정 로직](#1-크기별-동반-가능-판정)

### 🧾 #리뷰_들어갔어요 — 영수증 OCR 인증 기반 리뷰 작성

<div align="center">

<table>
  <thead>
    <tr>
      <th align="center">영수증 촬영-OCR 인증</th>
      <th align="center">반려견 사진 촬영</th>
      <th align="center" colspan="2">'들어갔어요' 리뷰 작성<br/>(사진 · 크기 · 해시태그 · 텍스트 10자 이상 입력)</th>
      <th align="center">리뷰 작성 완료<br/>(도장 실시간 지급)</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td align="center"><img width="180" alt="screen_20260921_070342" src="https://github.com/user-attachments/assets/dba58434-af99-4f61-bdc0-f33a04e5a9b0" /></td>
      <td align="center"><img width="180" alt="screen_20260921_070422" src="https://github.com/user-attachments/assets/a7165226-e325-4321-8786-2962e040b7d1" /></td>
      <td align="center"><img width="180" alt="screen_20260921_065745" src="https://github.com/user-attachments/assets/e521c02c-d63c-44e9-93f5-6cb16f642e75" /></td>
      <td align="center"><img width="180" alt="screen_20260921_065824" src="https://github.com/user-attachments/assets/b5ed6d37-2fdf-4450-ac63-b64e7cb742b1" /></td>
      <td align="center"><img width="180" alt="screen_20260921_062857" src="https://github.com/user-attachments/assets/875ea3fe-2f9e-4d34-b4f3-310016eb056f" /></td>
    </tr>
  </tbody>
</table>
</div>

- 방문 후 **[들어갔어요]** 를 선택하면 영수증을 촬영해 **OCR로 상호명을 대조**, 실제 방문을 인증합니다. 이미 사용한 영수증은 다시 쓸 수 없습니다.
- 반려견 사진, 반려견 크기, 해시태그(약 20종), 최소 10자의 텍스트를 입력합니다.
- 입력한 해시태그와 리뷰 텍스트는 **코스 추천 데이터**로 활용됩니다.
- 리뷰 등록과 동시에 반려견 사진으로 만든 **도장을 실시간으로 지급**합니다.

### 🚫 #리뷰_거절당했어요 — 거절 매장 인근의 동반 가능 매장 추천

<div align="center">

| '거절당했어요' 리뷰 작성<br/>(허위 리뷰 경고) | 리뷰 작성 완료<br/>(인근 동반 가능 매장 추천) | 리뷰 신고 |
| :---: | :---: | :---: |
| <img width="1080" height="2400" alt="image" src="https://github.com/user-attachments/assets/85247a53-f704-4793-b398-f5fd0c86e93c" /> | <img width="1080" height="2400" alt="image" src="https://github.com/user-attachments/assets/54727d6a-68c8-40e8-b25d-20ee277fda8a" /> | <img width="1080" height="2400" alt="왈왕_4_신고모달" src="https://github.com/user-attachments/assets/15ea50ee-61c4-438d-8db6-e9c8f031001b" /> |

</div>

- **[거절당했어요]** 리뷰는 별도 인증 없이 작성할 수 있습니다.
- 대신 **허위 리뷰 작성 시 계정 정지 가능성**을 명시하고, **리뷰 신고**(허위·도배성) 기능으로 악용을 막습니다.
- 작성을 마치면 해당 매장 **인근의 같은 크기 반려견이 이용 가능한 매장**을 즉시 추천해, 헛걸음을 대체 방문으로 전환합니다.

### 🐶 #강아지도장_여권 — AI 기반 도장 생성과 여권 꾸미기 · 일기

<table width="100%">
  <thead>
    <tr>
      <th align="center" width="33%">마이페이지 여권<br/>(도장 · 날짜)</th>
      <th align="center" width="33%">여권 색상 선택<br/>(표지 · 속지)</th>
      <th align="center" width="33%">도장 상세<br/>(사진 · 매장 · 일기)</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td align="center"><img width="90%" alt="walwang-passport" src="https://github.com/user-attachments/assets/8e1b15f9-3f76-45e5-beae-df163d785919" /></td>
      <td align="center"><img width="90%" alt="여권 색상 선택" src="https://github.com/user-attachments/assets/628aef0a-9bf2-4f15-8a3a-f99a258a8921" /></td>
      <td align="center"><img width="90%" alt="도장 상세" src="https://github.com/user-attachments/assets/b5e6095c-0985-4018-9ffc-cb1e6cbe5232" /></td>
    </tr>
  </tbody>
</table>

- 업로드한 반려견 사진에서 **AI가 반려견 영역만 분리**해 세상에 하나뿐인 도장을 만듭니다.
- 마이페이지 **여권** 화면에 날짜와 함께 도장이 수집됩니다.
- 여권의 **표지 5색 · 속지 5색**을 골라 나만의 여권으로 꾸밉니다.
- 도장마다 그날의 **일기**(최대 200자)를 쓰고, 도장 상세에서 방문한 매장으로 바로 이동합니다.
- 일기가 있는 도장에는 다른 사용자가 **좋아요와 댓글**을 남길 수 있고, 부적절한 댓글은 신고할 수 있습니다.
- 반려견 인식에 실패하면 강아지 아이콘 도장을 대신 표시합니다.

### 👥 #친구_프로필 — 친구와 함께 소통

<div align="center">

<table>
  <thead>
    <tr>
      <th align="center">친구 추가<br/>(친구 코드)</th>
      <th align="center">친구 요청 관리</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td align="center"><img width="250" alt="친구 추가" src="https://github.com/user-attachments/assets/2e1d2464-cfc1-4281-926c-f6063f8cfca6" /></td>
      <td align="center"><img width="250" alt="친구 요청 관리" src="https://github.com/user-attachments/assets/f38778d3-05bc-464b-91a8-ff1f4a4abae2" /></td>
    </tr>
  </tbody>
</table>

</div>

- 리뷰 작성자를 누르면 **사용자 프로필**에서 그 사람의 리뷰와, 공개 범위에 따라 여권을 볼 수 있습니다.
- **친구 코드**나 사용자 프로필로 친구를 요청하고, 친구 목록과 받은·보낸 요청을 관리합니다.
- 여권 공개 범위를 **전체 / 친구 / 비공개** 중에서 정합니다. 기본값은 비공개입니다.
- **프로필 사진**을 등록할 수 있습니다.
- 사용자를 **차단**하면 서로의 프로필·여권·댓글을 볼 수 없고, 차단한 사용자의 리뷰도 표시되지 않습니다.

### 🧭 #맞춤코스추천 — 문장 검색과 장소 편집을 지원하는 맞춤 산책 코스 추천

<table width="100%">
  <thead>
    <tr>
      <th align="center" width="20%">추천 조건 선택</th>
      <th align="center" width="20%">문장으로<br/>해시태그 찾기</th>
      <th align="center" width="20%">코스 추천 결과<br/>(거리 · 도보 시간)</th>
      <th align="center" width="20%">주변<br/>가볼 만한 곳</th>
      <th align="center" width="20%">장소 편집</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td align="center"><img width="90%" alt="추천 조건 선택" src="https://github.com/user-attachments/assets/e1b132e5-8a83-41c6-b8c7-a1b601b65968" /></td>
      <td align="center"><img width="90%" alt="문장으로 해시태그 찾기" src="https://github.com/user-attachments/assets/b1b0a16f-4d48-4ffb-89bb-a2451e78473c" /></td>
      <td align="center"><img width="90%" alt="코스 추천 결과" src="https://github.com/user-attachments/assets/b72163c8-00d7-4308-b43f-fa00f22698b8" /></td>
      <td align="center"><img width="90%" alt="주변 가볼 만한 곳" src="https://github.com/user-attachments/assets/be093d5a-96d9-40f2-8be2-79cae68381d2" /></td>
      <td align="center"><img width="90%" alt="장소 편집" src="https://github.com/user-attachments/assets/d345a8d0-9e81-486d-99f1-ac3d44e1792f" /></td>
    </tr>
  </tbody>
</table>

- **출발지, 반려견 크기, 목적(산책·식사·카페·쇼핑·놀이), 소요 시간, 해시태그(최대 5개)** 를 고르면 코스를 추천합니다.
- _"조용하고 반려견 메뉴가 따로 있었으면 좋겠어요"_ 처럼 **문장으로 입력하면 어울리는 해시태그를 찾아** 선택해 줍니다.
- 출발지로 고른 매장을 **코스의 첫 장소로 포함**할 수 있습니다.
- 선택한 태그와 실제 리뷰의 해시태그·본문을 **임베딩 유사도**로 비교해 매장을 선정합니다.
- 장소 간 **도보 경로·거리·소요 시간**을 지도에 표시합니다.
- 추천 결과에서 가고 싶지 않은 장소를 빼면 남은 장소로 **경로·거리·시간을 다시 계산**합니다.
- 코스 인근의 **반려동물 동반 가능 공원·관광지**(한국관광공사)를 함께 제안합니다.

### 🔖 #코스장소저장 — 코스/장소 저장

<div align="center">

| 장소 저장 | 코스 저장  |
| :---: | :---: |
| <img width="1080" height="2400" alt="image" src="https://github.com/user-attachments/assets/08a2b81a-72bd-4915-8e61-43830cf6dd0d" /> | <img width="1080" height="2400" alt="image" src="https://github.com/user-attachments/assets/a56d9b18-6878-401f-bc91-55f08616d666" /> |

</div>

- 매장 상세와 코스 추천 결과 화면에서 **장소 또는 코스를 저장**합니다.
- 저장 탭에서 **장소별 · 코스별**로 나눠 조회합니다.
- 저장한 코스는 **이름을 수정**하고 **상세 경로를 다시 확인**할 수 있습니다.

### 🔐 #카카오로그인 — 카카오 로그인 · 가입

<table width="100%">
  <thead>
    <tr>
      <th align="center" width="33%">로그인</th>
      <th align="center" width="33%">카카오 가입<br/>(닉네임 · 약관 동의)</th>
      <th align="center" width="33%">비밀번호 재설정<br/>(이메일 회원)</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td align="center"><img width="90%" alt="로그인" src="https://github.com/user-attachments/assets/0517a945-f713-40e0-a92c-5012e804ba7b" /></td>
      <td align="center"><img width="90%" alt="카카오 가입" src="https://github.com/user-attachments/assets/e2942672-8217-4260-bf01-d31bdaa6fbda" /></td>
      <td align="center"><img width="90%" alt="비밀번호 재설정" src="https://github.com/user-attachments/assets/8cf4522b-33c8-4266-8935-91decd11b9b8" /></td>
    </tr>
  </tbody>
</table>

- 카카오 인증 후 **닉네임과 약관 동의만으로 가입**합니다. 신규 가입은 카카오로만 받습니다.
- 기존 이메일 회원은 그대로 로그인할 수 있고, 프로필 편집에서 **카카오 계정을 연동·해제**할 수 있습니다.
- 비밀번호를 잊은 이메일 회원은 **메일로 받은 코드**로 재설정합니다.

<br />

## 🧭 핵심 사용자 흐름

지도에서 매장을 확인하고, 방문한 뒤 리뷰를 남기면, 그 결과가 다시 지도에 반영되고 도장이 쌓이는 **데이터 선순환 구조**입니다.

<img width="1640" height="880" alt="핵심 사용자 흐름@1x" src="https://github.com/user-attachments/assets/5a20620f-e8de-4aab-beb3-e2e828ed9828" />


<br />

## 🧠 How It Works

### 1. 크기별 동반 가능 판정

리뷰는 **소·중형견 / 대형견** 구간별로 따로 집계되며, 각 구간의 상태는 아래 규칙으로 산정됩니다.

- ✅ **가능** — 동반 입장 리뷰가 **4건 이상**이면서 전체의 **70% 이상**
- ⛔ **불가** — 거절 리뷰가 **3건 이상**이면서 전체의 **55% 이상**
- ❔ **미확인** — 위 조건을 모두 충족하지 않는 경우

한국관광공사 등 **공식 출처로 검증된 매장은 리뷰가 적어도 '가능'** 으로 표시합니다. 단, 리뷰로 '불가'가 확정된 크기는 '불가'로 표시합니다.

집계에는 **시간 가중치(지수 감쇠)** 가 적용됩니다. 리뷰 작성일로부터 **90일마다 가중치가 절반**으로 줄어들되, 리뷰가 적은 매장에서 오래된 리뷰가 지나치게 무력화되지 않도록 **최소 가중치(0.3)** 를 둡니다. 덕분에 과거에 '가능'이었던 매장도 최근 반대 리뷰가 쌓이면 **빠르게 상태가 바뀌어**, 정보가 고착되지 않습니다.

### 2. 영수증 OCR 방문 인증

```
영수증 촬영 → AI 서버 · Google Cloud Vision OCR
   ├─ 상호명 추출 → 매장 상호명과 대조
   └─ 사업자등록번호 · 거래일시 · 승인번호 · 결제 금액 추출 → SHA-256 해시 (영수증 지문)
        → 백엔드가 이미 사용한 영수증인지 확인
   → 상호명이 일치하고 처음 쓰는 영수증이면 리뷰 작성 허용
   → 리뷰 등록 시 영수증 지문 저장
```

같은 영수증으로 리뷰를 반복해서 쓰지 못하도록 **영수증 지문**으로 재사용을 막습니다. 지문은 해시값으로만 전달·저장하며, 추출한 원본 값과 영수증 사진은 저장하지 않습니다.

### 3. AI 도장 생성

```
반려견 사진 → YOLOv8n (COCO class 16 · dog, 반려견 영역 탐지) → rembg · U2Net (배경 제거) → 도장 이미지 생성
                     └─ 인식 실패 시 → 🐶 강아지 아이콘 기본 도장
```

세그멘테이션은 메모리를 많이 쓰는 작업이라, `asyncio.Semaphore` + `asyncio.to_thread`로 요청을 **직렬화**해 메모리 제한 환경(EC2)에서의 OOM을 방지합니다.

### 4. 문장으로 해시태그 찾기

```
문장 입력 (최대 100자)
   → AI 서버가 문장을 절 단위로 분리 → 절마다 임베딩 (text-embedding-3-small)
   → 태그 19개의 예시 문장 456개와 코사인 유사도 비교
   → 절마다 가장 가까운 태그 선택, 유사도 0.61 이상만 채택
   → 점수가 높은 순으로 최대 5개 반환
        └─ 맞는 태그가 없으면 → 사용자가 태그를 직접 선택
```

"시끄럽지 않은 곳"과 같은 **부정·회피 표현은 따로 처리**해 반대 뜻의 태그가 선택되지 않도록 합니다.

### 5. 맞춤 코스 추천

```
[사전] 백엔드가 매장별 해시태그 + 리뷰 텍스트를 AI 서버로 전송
   → AI 서버가 임베딩(text-embedding-3-small)을 생성해 반환 → 백엔드가 pgvector에 저장

사용자 입력 (출발지 · 크기 · 목적 · 소요 시간 · 해시태그)
   → AI 서버가 선택 태그를 쿼리 임베딩으로 변환해 반환
   → 후보 매장 필터: 해당 크기 '가능' 판정  또는  공식 반려동물 동반 정보(한국관광공사 · 한국문화정보원)와 매칭
   → 백엔드가 pgvector 코사인 유사도로 매장 검색·랭킹 → 매장 선정
        └─ 출발 매장을 코스에 넣도록 선택한 경우 → 첫 장소로 포함
   → TMAP 보행자 경로 API로 장소 간 경로·거리·시간 산출
        └─ 호출 실패 시 → 총 거리·시간을 직선거리로 계산 (경로선은 표시하지 않음)
   → 코스 인근 공원·관광지(KorPetTourService2) 함께 제안

장소 편집 → 뺀 장소를 제외하고 경로·거리·시간 재계산
```

> 코스 추천에서 AI 서버는 **임베딩 값만 반환**하고, 벡터 저장·검색과 랭킹은 백엔드가 수행합니다.

<br />

## 🌐 활용 공공데이터 · API

### 한국관광공사 반려동물 동반여행 서비스 (`KorPetTourService2`)

`areaBasedList2`로 반려동물 동반 가능 여행지 정보를 실시간 조회합니다. 전국 서비스에 맞춰 **요청 위치 주변의 시군구별로** 조회합니다.

- **조회 기준 전환** — 실측 당시 전국 9,685건 중 `areaCode`가 채워진 건은 542건(**6%**)에 불과해 지역 기준 조회가 불가능했습니다. 법정동 코드(`lDongRegnCd` · `lDongSignguCd`)로 전환해 **커버리지 99.9%** 를 확보했습니다. 분류 역시 `cat1~3`이 대부분 공백이어서 `lclsSystm1~3`을 사용했습니다.
- **매장 매칭** — 조회된 장소를 **상호명 유사도 + 좌표 거리** 기준의 단계별 규칙으로 서비스 매장과 매칭합니다. 매칭된 매장은 리뷰가 쌓이기 전 단계에서 동반 가능 여부의 **보조 근거**로 표시되고, 코스 추천 후보에도 포함됩니다. 분류 코드로 선별한 공원·관광지는 코스 인근 추천에 활용합니다.
- **처리 방식** — 응답은 요청 처리 시점에만 사용하며 데이터베이스에 저장하지 않습니다.

### 기타 API · 파일데이터

| 데이터                                                      | 활용                                                                                   |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| 소상공인시장진흥공단 상가(상권)정보                         | 전국 매장 기본정보(상호명·주소·업종·좌표) 구축                                         |
| 한국문화정보원 전국 반려동물 동반 가능 문화시설 위치 데이터 | 매장명·좌표로 매칭해 동반 정보 출처 표시, 지도, 코스 추천 후보, 거절 시 인근 매장 추천 |
| Google Cloud Vision API                                     | 영수증 텍스트 인식(OCR) 기반 방문 인증                                                 |
| OpenAI Embeddings API (`text-embedding-3-small`)            | 코스 추천 유사도 검색, 문장에서 해시태그 찾기                                          |
| TMAP 보행자 경로 API (SK텔레콤)                             | 추천 코스의 도보 경로·거리·소요 시간 산출                                              |
| 네이버 지도 API (네이버클라우드)                            | 매장 탐색 지도 및 코스 경로 표시                                                       |
| 카카오 로그인 API                                           | 카카오 계정 로그인·가입·연동                                                           |
| Resend                                                      | 비밀번호 재설정 메일 발송                                                              |

<br />

## 🏗 시스템 아키텍처

<img width="1640" height="880" alt="시스템 아키텍처@1x" src="https://github.com/user-attachments/assets/f91f3465-b000-4973-a938-5486666b1ca1" />


- [**`walwang-app`**](https://github.com/KTO-TourData-2026/walwang-app) — Android 앱. 지도·리뷰·도장·여권·친구·코스 추천 UI.
- **`walwang-be`** _(private)_ — Spring Boot REST API. 매장·리뷰·동반 판정·코스 추천, 카카오 로그인, 프로필·친구·차단, 여권 일기·좋아요·댓글, 문장으로 태그 찾기, 공간 쿼리와 벡터 검색, 외부 API 연동, 관리자 콘솔.
- **`walwang-ai`** _(private)_ — FastAPI 단일 마이크로서비스. 영수증 OCR(상호명 대조 · 재사용 방지용 영수증 지문), 반려견 탐지·배경 제거(도장 생성), 문장에서 해시태그 추출, 태그·리뷰 임베딩 생성.

<br />

## 🛠 기술 스택

### 📱 Frontend

| 분류           | 스택                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework      | ![Expo](https://img.shields.io/badge/Expo_SDK_57-000020?style=flat-square&logo=expo&logoColor=white) ![React Native](https://img.shields.io/badge/React_Native_0.86-61DAFB?style=flat-square&logo=react&logoColor=black) ![React](https://img.shields.io/badge/React_19-61DAFB?style=flat-square&logo=react&logoColor=black)                                                                                                                                                                   |
| Language       | ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)                                                                                                                                                                                                                                                                                                                                                                                |
| Routing        | ![Expo Router](https://img.shields.io/badge/Expo_Router-000020?style=flat-square&logo=expo&logoColor=white)                                                                                                                                                                                                                                                                                                                                                                                    |
| State · Data   | ![Zustand](https://img.shields.io/badge/Zustand-443E38?style=flat-square&logo=react&logoColor=white) ![TanStack Query](https://img.shields.io/badge/TanStack_Query-FF4154?style=flat-square&logo=reactquery&logoColor=white) ![Axios](https://img.shields.io/badge/Axios-5A29E4?style=flat-square&logo=axios&logoColor=white)                                                                                                                                                                  |
| Form           | ![React Hook Form](https://img.shields.io/badge/React_Hook_Form-EC5990?style=flat-square&logo=reacthookform&logoColor=white) ![Zod](https://img.shields.io/badge/Zod-3E67B1?style=flat-square&logo=zod&logoColor=white)                                                                                                                                                                                                                                                                        |
| Auth | ![Kakao Login](https://img.shields.io/badge/Kakao_Login-FEE500?style=flat-square&logo=kakaotalk&logoColor=black) ![Expo SecureStore](https://img.shields.io/badge/Expo_SecureStore-000020?style=flat-square&logo=expo&logoColor=white) |
| Map            | ![Naver Map](https://img.shields.io/badge/Naver_Map-03C75A?style=flat-square&logo=naver&logoColor=white)                                                                                                                                                                                                                                                                                                                                                                                       |
| UI · Animation | ![Reanimated](https://img.shields.io/badge/Reanimated-6B52AE?style=flat-square) ![React Native SVG](https://img.shields.io/badge/React_Native_SVG-FFB13B?style=flat-square&logo=svg&logoColor=black) ![Lucide](https://img.shields.io/badge/Lucide-F56565?style=flat-square&logo=lucide&logoColor=white) |
| Build · Deploy | ![EAS](https://img.shields.io/badge/EAS_Build-000020?style=flat-square&logo=expo&logoColor=white) ![ONE store](https://img.shields.io/badge/ONE_store-FF3C00?style=flat-square)                                                                                                                                                                                                                                                                                                                |
| Test | ![Jest](https://img.shields.io/badge/Jest-C21325?style=flat-square&logo=jest&logoColor=white) ![React Native Testing Library](https://img.shields.io/badge/React_Native_Testing_Library-E33332?style=flat-square&logo=testinglibrary&logoColor=white) |
| Code Quality   | ![ESLint](https://img.shields.io/badge/ESLint-4B32C3?style=flat-square&logo=eslint&logoColor=white) ![Prettier](https://img.shields.io/badge/Prettier-F7B93E?style=flat-square&logo=prettier&logoColor=black) ![Husky](https://img.shields.io/badge/Husky-42B983?style=flat-square) ![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white) ![CodeRabbit](https://img.shields.io/badge/CodeRabbit-FF570A?style=flat-square) |

### 🗄 Backend

| 분류             | 스택                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Language · Build | ![Java 17](https://img.shields.io/badge/Java_17-007396?style=flat-square&logo=openjdk&logoColor=white) ![Gradle](https://img.shields.io/badge/Gradle-02303A?style=flat-square&logo=gradle&logoColor=white)                                                                                                                                                                                                                                                                                                                                                                    |
| Framework        | ![Spring Boot 4.1.0](https://img.shields.io/badge/Spring_Boot_4.1.0-6DB33F?style=flat-square&logo=springboot&logoColor=white) ![Spring Web MVC](https://img.shields.io/badge/Spring_Web_MVC-6DB33F?style=flat-square&logo=spring&logoColor=white) ![Spring Security](https://img.shields.io/badge/Spring_Security-6DB33F?style=flat-square&logo=springsecurity&logoColor=white) ![Bean Validation](https://img.shields.io/badge/Bean_Validation-6DB33F?style=flat-square&logo=spring&logoColor=white)                                                                         |
| ORM · Database   | ![Spring Data JPA](https://img.shields.io/badge/Spring_Data_JPA-6DB33F?style=flat-square&logo=spring&logoColor=white) ![Hibernate Spatial](https://img.shields.io/badge/Hibernate_Spatial-59666C?style=flat-square&logo=hibernate&logoColor=white) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white) ![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=flat-square&logo=supabase&logoColor=white) ![Redis](https://img.shields.io/badge/Redis-DC382D?style=flat-square&logo=redis&logoColor=white) ![PostGIS](https://img.shields.io/badge/PostGIS-4169E1?style=flat-square&logo=postgresql&logoColor=white) ![pgvector](https://img.shields.io/badge/pgvector-4169E1?style=flat-square&logo=postgresql&logoColor=white) |
| Auth · Security  | ![JWT (jjwt)](https://img.shields.io/badge/JWT_%28jjwt%29-000000?style=flat-square&logo=jsonwebtokens&logoColor=white) ![BCrypt](https://img.shields.io/badge/BCrypt-338033?style=flat-square) ![TOTP](https://img.shields.io/badge/TOTP-5C6BC0?style=flat-square) ![Kakao Login](https://img.shields.io/badge/Kakao_Login-FEE500?style=flat-square&logo=kakaotalk&logoColor=black) |
| Storage · Mail | ![Supabase Storage](https://img.shields.io/badge/Supabase_Storage-3FCF8E?style=flat-square&logo=supabase&logoColor=white) ![Resend](https://img.shields.io/badge/Resend-000000?style=flat-square&logo=resend&logoColor=white) |
| View · Docs      | ![Mustache](https://img.shields.io/badge/Mustache-E34F26?style=flat-square&logo=mustache&logoColor=white) ![SpringDoc OpenAPI](https://img.shields.io/badge/SpringDoc_OpenAPI-85EA2D?style=flat-square&logo=swagger&logoColor=black)                                                                                                                                                                                                                                                                                                                                          |
| Image · Test     | ![Thumbnailator](https://img.shields.io/badge/Thumbnailator-FF8A3D?style=flat-square) ![JUnit 5](https://img.shields.io/badge/JUnit_5-25A162?style=flat-square&logo=junit5&logoColor=white)                                                                                                                                                                                                                                                                                                                                                                                   |
| Infra · CI/CD    | ![AWS EC2](https://img.shields.io/badge/AWS_EC2-FF9900?style=flat-square&logo=amazonec2&logoColor=white) ![Nginx](https://img.shields.io/badge/Nginx-009639?style=flat-square&logo=nginx&logoColor=white) ![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white)                                                                                                                                                                                                                                          |

Hibernate Spatial로 PostGIS 공간 쿼리(좌표·거리 기반 매장 검색)를, pgvector로 코스 추천 유사도 검색을 처리합니다. 반려견 사진과 도장 이미지는 Supabase Storage에 저장하고, 관리자 콘솔은 Mustache로 렌더링합니다.

### 🤖 AI

| 분류      | 스택                                                                                                                                                                                                                                      |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Language  | ![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white) ![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)                                |
| Vision    | ![YOLOv8n](https://img.shields.io/badge/YOLOv8n-111F68?style=flat-square&logo=ultralytics&logoColor=white) ![rembg](https://img.shields.io/badge/rembg_%28U2Net%29-FF6F00?style=flat-square)                                              |
| OCR       | ![Google Cloud Vision](https://img.shields.io/badge/Google_Cloud_Vision-4285F4?style=flat-square&logo=googlecloud&logoColor=white)                                                                                                        |
| Embedding | ![OpenAI](https://img.shields.io/badge/OpenAI_text--embedding--3--small-412991?style=flat-square&logo=openai&logoColor=white) ![pgvector](https://img.shields.io/badge/pgvector-4169E1?style=flat-square&logo=postgresql&logoColor=white) |
| Infra     | ![AWS EC2](https://img.shields.io/badge/AWS_EC2-FF9900?style=flat-square&logo=amazonec2&logoColor=white)                                                                                                                                  |

<br />

## 📁 FE 프로젝트 구조

```
walwang-app/
├── .github/              # CI(포맷 · 린트 · 타입 · 테스트) · 이슈/PR 템플릿
├── assets/               # 이미지 · 아이콘 · 폰트
├── docs/                 # PRD · 사용자 흐름 · API 구조 · 컨벤션 · 코드 스타일 · CI
│   ├── improvements/     # 개선 기록
│   └── troubleshooting/  # 문제 해결 기록
├── scripts/              # 오픈소스 라이선스 목록 생성 등
├── src/
│   ├── __tests__/        # 주요 기능 테스트 (세션 · 코스 · 친구 · 도장 등)
│   ├── api/              # axios 인스턴스 · 인터셉터 · 에러 처리 · 도메인별 API 함수
│   ├── app/              # expo-router 라우트 (= 화면)
│   │   ├── (auth)/       # 로그인 · 카카오 가입 · 비밀번호 재설정
│   │   ├── (main)/       # 하단 탭: 저장 · 지도 · 마이(여권)
│   │   ├── store/[placeId]/    # 매장 상세 · 리뷰 전체보기
│   │   ├── review/[placeId]/   # 결과 선택 → 영수증 → 사진 → 작성 → 완료
│   │   ├── recommend/    # 코스 추천 조건 · 결과
│   │   ├── user/[userId]/      # 사용자 프로필 · 다른 사용자의 도장 상세
│   │   ├── my/           # 내 리뷰 · 도장 상세 · 프로필 편집 · 친구 · 차단 목록
│   │   ├── onboarding.tsx
│   │   └── index.tsx     # 진입 게이트 (토큰 확인 후 분기)
│   ├── components/       # 재사용 UI
│   │   ├── ui/           # 공용 부품 (버튼 · 입력칸 · 아바타 등)
│   │   └── …             # 기능별: auth · friend · map · place · recommend · review · stamp · user 등
│   ├── constants/        # 테마 · 팔레트 · 라벨
│   │   └── legal/        # 약관 · 처리방침 · 오픈소스 라이선스
│   ├── hooks/            # 커스텀 훅 — 호출하는 API 파일과 같은 이름의 폴더로 구분
│   │   └── …             # user · profile · passport · friend · store · review · course · search
│   ├── mocks/            # 개발용 목 데이터
│   ├── stores/           # zustand 스토어
│   ├── types/            # API 응답 타입
│   └── utils/            # 날짜 · 이미지 · 입력 검증 등
└── app.config.ts         # 네이티브 설정 단일 소스
```

<br />

## 🚀 발전 계획

> v2.0에서 **전국 확대**와 **문장으로 해시태그 찾기**를 적용했습니다. 다음 단계는 아래와 같습니다.

**[확장성] 지역별 리뷰 확충** — 전국으로 넓힌 지도 위에 실제 방문 리뷰를 쌓습니다. 반려견 동반 여행 수요가 높은 강원·제주·부산부터 리뷰를 늘려 여행지 단위 정보 인프라로 성장합니다.

**[확장성] 자연어 코스 추천 고도화** — 지금은 문장에서 해시태그만 찾습니다. 반려견 크기와 목적까지 해석해 _"대형견과 갈 수 있는 한적한 야외 카페 코스"_ 같은 질의 하나로 코스를 추천합니다.

**[확장성] 여권 공유 카드** — 도장과 짧은 글을 카드 이미지로 만들어 저장하고 공유할 수 있게 합니다.

**[확장성] Google Play 출시** — 원스토어에 이어 Google Play로 배포 채널을 넓힙니다.

**[지속성] 인증 체계 고도화** — 사진 위치 정보(EXIF)와 매장 위치를 대조해 **방문·동반·위치 삼중 검증**을 완성하고, 실내 촬영 여부까지 확인합니다.

**[지속성] 지역 연계 및 데이터 역제공** — 지자체·지역관광기구(RTO)·상권과 제휴한 권역별 스탬프 투어를 운영하고, 누적 리뷰·해시태그를 비식별 통계로 가공해 지자체와 매장에 제공합니다.

<br />

## 👥 팀 소개

<div align="center">

| <img src="https://github.com/nyoeng.png" width="120" /> | <img src="https://github.com/getOffWork102.png" width="120" /> | <img src="https://github.com/min212.png" width="120" /> |
| :-----------------------------------------------------: | :------------------------------------------------------------: | :-----------------------------------------------------: |
|                  경북대학교 컴퓨터학부                  |                     경북대학교 컴퓨터학부                      |                  경북대학교 컴퓨터학부                  |
|                       **한나영**                        |                           **노현경**                           |                       **진유민**                        |
|                        Frontend                         |                            Backend                             |                           AI                            |
|          [@nyoeng](https://github.com/nyoeng)           |       [@getOffWork102](https://github.com/getOffWork102)       |          [@min212](https://github.com/min212)           |

</div>

<br />

<div align="center">

**TripPaw 🦮 — 헛걸음 없는 반려견 나들이**

</div>
