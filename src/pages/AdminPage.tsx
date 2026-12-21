import React, { useState } from 'react';
import { ShieldAlert, Store, MapPin, CheckCircle, XCircle } from 'lucide-react';
import type { AbuseReport, RegionRequest, Sponsor } from '../types/database';

type AdminTab = 'sponsors' | 'reports' | 'regions';

interface AdminPageProps {
  isAdmin: boolean;
  sponsors: Sponsor[];
  reports: AbuseReport[];
  regionRequests: RegionRequest[];
  onToggleSponsor: (sponsorId: string, nextActive: boolean) => Promise<void>;
  onResolveReport: (reportId: string, status: 'resolved' | 'dismissed') => Promise<void>;
  onOpenRegion: (requestId: string) => Promise<void>;
}

export const AdminPage: React.FC<AdminPageProps> = ({
  isAdmin,
  sponsors,
  reports,
  regionRequests,
  onToggleSponsor,
  onResolveReport,
  onOpenRegion,
}) => {
  const [tab, setTab] = useState<AdminTab>('reports');

  if (!isAdmin) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center px-6 text-center">
        <ShieldAlert className="w-10 h-10 text-rose-400 mb-3" />
        <h1 className="text-lg font-black">운영자 전용 페이지</h1>
        <p className="text-xs text-slate-400 mt-1">
          Supabase profiles 테이블에서 is_admin = true 권한이 필요합니다.
        </p>
      </div>
    );
  }

  return (
    <div className="px-4 pt-4 pb-28 max-w-md mx-auto space-y-4">
      <div>
        <h1 className="text-xl font-black">산책왕 초경량 어드민 v2</h1>
        <p className="text-xs text-slate-400">스폰서 관리 · 어뷰징 신고 처리 · 타 지역 개방 승인</p>
      </div>

      {/* 3개 탭 */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-900 border border-slate-800">
        <button
          type="button"
          onClick={() => setTab('reports')}
          className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 ${
            tab === 'reports' ? 'bg-amber-400 text-slate-950' : 'text-slate-400'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          신고 ({reports.filter((r) => r.status === 'pending').length})
        </button>
        <button
          type="button"
          onClick={() => setTab('sponsors')}
          className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 ${
            tab === 'sponsors' ? 'bg-amber-400 text-slate-950' : 'text-slate-400'
          }`}
        >
          <Store className="w-3.5 h-3.5" />
          스폰서 ({sponsors.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('regions')}
          className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 ${
            tab === 'regions' ? 'bg-amber-400 text-slate-950' : 'text-slate-400'
          }`}
        >
          <MapPin className="w-3.5 h-3.5" />
          동네개방 ({regionRequests.length})
        </button>
      </div>

      {/* 신고 처리 탭 */}
      {tab === 'reports' && (
        <div className="space-y-2.5">
          {reports.map((r) => (
            <div key={r.id} className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white">대상: {r.target_nickname || r.target_user_id}</span>
                <span
                  className={`px-2 py-0.5 rounded font-bold ${
                    r.status === 'pending'
                      ? 'bg-rose-500/20 text-rose-300'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {r.status}
                </span>
              </div>
              <p className="text-xs text-slate-300">{r.reason}</p>
              {r.status === 'pending' && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => void onResolveReport(r.id, 'resolved')}
                    className="py-2 rounded-xl bg-rose-600 text-white text-xs font-bold flex items-center justify-center gap-1"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    이상기록 처리
                  </button>
                  <button
                    type="button"
                    onClick={() => void onResolveReport(r.id, 'dismissed')}
                    className="py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold flex items-center justify-center gap-1"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    기각
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 스폰서 관리 탭 */}
      {tab === 'sponsors' && (
        <div className="space-y-2.5">
          {sponsors.map((s) => (
            <div key={s.id} className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-bold">{s.shop_name}</div>
                <div className="text-xs text-slate-400">{s.benefit_text}</div>
              </div>
              <button
                type="button"
                onClick={() => void onToggleSponsor(s.id, !s.is_active)}
                className={`px-3 py-1.5 rounded-xl text-xs font-black shrink-0 ${
                  s.is_active ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'
                }`}
              >
                {s.is_active ? '노출 중' : '비활성'}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* 타 지역 동네 개방 요청 탭 */}
      {tab === 'regions' && (
        <div className="space-y-2.5">
          {regionRequests.map((req) => (
            <div key={req.id} className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex items-center justify-between">
              <div>
                <div className="text-sm font-bold">
                  {req.district_name} {req.region_name}
                </div>
                <div className="text-xs text-amber-400 font-semibold">요청 {req.request_count}표</div>
              </div>
              {req.status === 'opened' ? (
                <span className="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 text-xs font-bold">
                  개방 완료
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => void onOpenRegion(req.id)}
                  className="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-black"
                >
                  원클릭 개방
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
