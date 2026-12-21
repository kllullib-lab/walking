import type { Region } from '../types/database';

/**
 * 일산동구 12개 행정동 시범 런칭 + 초기 빈 동네(Cold Start) 방지용 '일산동구 전체' 통합 뷰 코드
 */
export const DISTRICT_ALL_CODE = '4128500000';

export const ILSANDONG_REGIONS: Region[] = [
  { code: DISTRICT_ALL_CODE, name: '일산동구 전체', district: '일산동구', city: '고양시', is_active: true },
  { code: '4128559000', name: '장항2동', district: '일산동구', city: '고양시', is_active: true },
  { code: '4128558000', name: '장항1동', district: '일산동구', city: '고양시', is_active: true },
  { code: '4128556000', name: '정발산동', district: '일산동구', city: '고양시', is_active: true },
  { code: '4128555100', name: '마두1동', district: '일산동구', city: '고양시', is_active: true },
  { code: '4128555200', name: '마두2동', district: '일산동구', city: '고양시', is_active: true },
  { code: '4128554100', name: '백석1동', district: '일산동구', city: '고양시', is_active: true },
  { code: '4128554200', name: '백석2동', district: '일산동구', city: '고양시', is_active: true },
  { code: '4128553000', name: '풍산동', district: '일산동구', city: '고양시', is_active: true },
  { code: '4128551000', name: '식사동', district: '일산동구', city: '고양시', is_active: true },
  { code: '4128552100', name: '중산1동', district: '일산동구', city: '고양시', is_active: true },
  { code: '4128552200', name: '중산2동', district: '일산동구', city: '고양시', is_active: true },
  { code: '4128560000', name: '고봉동', district: '일산동구', city: '고양시', is_active: true },
];

export const SELECTABLE_DONGS = ILSANDONG_REGIONS.filter((r) => r.code !== DISTRICT_ALL_CODE);
