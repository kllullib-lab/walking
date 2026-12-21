# 🐾 나는야 산책왕이될꺼야 (WalkKing PWA v1.2.0)

> **위치·집 주소 비저장(Zero Location Leak)** 안심 GPS 거리 측정 & 일산동구 동네 산책왕 주간 랭킹 PWA

## v1.2 주요 업그레이드
1. **일러스트 트랙 맵 랭킹**: 외부 지도 API 0건 · 가상 일산 호수공원 20km S자 트랙 위 **TOP 3 + 내 앞 1명 + 나(확대·쫑쫑 애니메이션) + 내 뒤 1명** 선별 노출 + 하단 전체 순위 리스트(`맵 표시` 배지) 상시 노출
2. **산책왕 오리지널 6단계 계급**: `Lv.1 🌱 집 앞 마실견` → `Lv.6 🌟 전설의 산책왕` (구 NRC 컬러 전면 교체)
3. **다견·다인형 최대 3마리 복수 체크**: 동네 랭킹은 보호자 계정 1표 공정 집계, 개별 누적 거리·계급·도장은 선택한 전원 적립
4. **포토카드 완료 도장 & 주간 7칸 완주 도장판**: HTML5 Canvas 우측 하단 `"🐾 산책 완료! MM.DD"` 인장(0 Bytes) + 월~일 7칸 도장(주 5회 「🍀 동네 클로버 화관 프레임」 무료 해금)
5. **아바타 꾸미기 상점 (`/shop`)**: 1~3위 금·은·동 자동 프레임 + 커스텀 프레임·발자국 이펙트·액세서리(베타 무료 체험)
6. **iOS Safari GPS 복귀 방어**: 백그라운드 10초 이상 복귀 시 직선 거리 튐 초기화 + 비차단 인앱 토스트

## 3분 로컬 즉시 실행 (Supabase 키 없이 Demo Mode 자동 실행)
```bash
npm install
npm run dev
```
브라우저에서 `http://localhost:5173` 접속 시 일산동구 10명 데모 랭킹·다견 3마리·주간 도장판·꾸미기 상점을 즉시 체험할 수 있습니다.

## 프로덕션 빌드 및 무결성 감사
```bash
npx tsc --noEmit
npm run build
npm run verify
```

## Supabase 실환경 연동
1. Supabase SQL Editor에 `supabase/000_all_in_one_v12.sql` 1회 실행 (기존 v1.1.2 DB는 `supabase/007_v12_co_partners_and_cosmetics.sql`만 증분 실행)
2. `.env.example`을 `.env`로 복사 후 `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` 입력
