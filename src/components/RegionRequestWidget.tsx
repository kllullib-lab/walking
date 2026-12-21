import React, { useState } from 'react';
import { MapPin, Send } from 'lucide-react';
import type { RegionRequest } from '../types/database';

interface RegionRequestWidgetProps {
  requests: RegionRequest[];
  onSubmitRequest: (districtName: string, regionName: string) => Promise<void>;
}

export const RegionRequestWidget: React.FC<RegionRequestWidgetProps> = ({
  requests,
  onSubmitRequest,
}) => {
  const [district, setDistrict] = useState('고양시 일산서구');
  const [dong, setDong] = useState('');
  const [doneMsg, setDoneMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dong.trim()) return;
    await onSubmitRequest(district.trim(), dong.trim());
    setDoneMsg(`'${district} ${dong}' 개방 요청이 1표 등록되었어요! (5표 모이면 오픈)`);
    setDong('');
  };

  return (
    <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
      <div className="flex items-center gap-2">
        <MapPin className="w-4 h-4 text-amber-400" />
        <h3 className="text-sm font-bold">우리 동네도 열어주세요! (5표 달성 시 즉시 오픈)</h3>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          placeholder="구 이름 (예: 일산서구)"
          className="w-2/5 rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
        />
        <input
          type="text"
          value={dong}
          onChange={(e) => setDong(e.target.value)}
          placeholder="동 이름 (예: 주엽1동)"
          className="flex-1 rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
          required
        />
        <button
          type="submit"
          className="px-3.5 py-2 rounded-xl bg-amber-400 text-slate-950 font-black text-xs inline-flex items-center gap-1"
        >
          <Send className="w-3.5 h-3.5" />
          요청
        </button>
      </form>

      {doneMsg && <p className="text-xs text-emerald-400">{doneMsg}</p>}

      {requests.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {requests.slice(0, 5).map((r) => (
            <span
              key={r.id}
              className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-slate-300"
            >
              {r.district_name} {r.region_name}{' '}
              <strong className="text-amber-400">{r.request_count}/5표</strong>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
