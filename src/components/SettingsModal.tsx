import React, { useState } from 'react';
import { X, ShieldCheck, AlertOctagon, LogOut, Link2 } from 'lucide-react';
import type { Profile } from '../types/database';
import type { UiThemeMode } from '../utils/uiTheme';

interface SettingsModalProps {
  open: boolean;
  profile: Profile;
  isAnonymous?: boolean;
  uiTheme?: UiThemeMode;
  onChangeUiTheme?: (mode: UiThemeMode) => void;
  onLinkKakao?: () => Promise<void>;
  onClose: () => void;
  onUpdateProfile: (input: { nickname: string; region_code: string }) => Promise<void>;
  onSignOut: () => Promise<void>;
  onDeleteAccount: () => Promise<void>;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  profile,
  isAnonymous = false,
  uiTheme = 'simple',
  onChangeUiTheme,
  onLinkKakao,
  onClose,
  onUpdateProfile,
  onSignOut,
  onDeleteAccount,
}) => {
  const [nickname, setNickname] = useState(profile.nickname);
  const [saving, setSaving] = useState(false);
  const [linking, setLinking] = useState(false);
  const [confirmDeleteText, setConfirmDeleteText] = useState('');
  const [showDeleteBox, setShowDeleteBox] = useState(false);

  if (!open) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname.trim() || saving) return;
    setSaving(true);
    try {
      await onUpdateProfile({ nickname: nickname.trim(), region_code: profile.region_code || 'ALL' });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleLink = async () => {
    if (!onLinkKakao || linking) return;
    setLinking(true);
    try {
      await onLinkKakao();
    } finally {
      setLinking(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-800 p-5 space-y-5 max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black">계정 설정</h2>
          <button type="button" onClick={onClose} className="p-1 text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="text-xs text-slate-400 block mb-1">닉네임</label>
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              maxLength={20}
              className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-white"
              required
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-xl bg-amber-400 text-slate-950 font-black text-sm"
          >
            {saving ? '저장 중...' : '변경사항 저장'}
          </button>
        </form>

        {/* 익명 프로필 유저용 선택형 카카오 백업 연결 */}
        {isAnonymous && onLinkKakao && (
          <div className="rounded-2xl bg-amber-500/10 border border-amber-400/30 p-3.5 space-y-2.5">
            <div className="text-xs text-amber-200 leading-relaxed break-keep">
              <strong>현재 기기 전용 프로필</strong>로 이용 중이에요. 브라우저 캐시를 지우거나 휴대폰을 바꿔도 산책 기록을 잃지 않으려면 카카오를 연결해 두세요.
            </div>
            <button
              type="button"
              disabled={linking}
              onClick={() => void handleLink()}
              className="w-full py-2.5 rounded-xl bg-[#FEE500] text-[#191919] text-xs font-black flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              <Link2 className="w-4 h-4" />
              {linking ? '카카오 연결 중...' : '카카오 계정 연결해서 기록 영구 보관'}
            </button>
          </div>
        )}


        {/* v1.3.8 화면 모드 선택 (밝고 심플한 모드 기본) */}
        {onChangeUiTheme && (
          <div className="space-y-2">
            <label className="text-xs text-slate-400 block">화면 모드</label>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-950 border border-slate-800">
              <button
                type="button"
                onClick={() => onChangeUiTheme('simple')}
                className={`py-2.5 rounded-xl text-xs font-black transition ${
                  uiTheme === 'simple'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-400'
                }`}
              >
                ☀️ 밝고 심플 (기본)
              </button>
              <button
                type="button"
                onClick={() => onChangeUiTheme('dark')}
                className={`py-2.5 rounded-xl text-xs font-black transition ${
                  uiTheme === 'dark'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-400'
                }`}
              >
                🌙 다크 트랙 모드
              </button>
            </div>
          </div>
        )}

        {/* Zero Location Leak 안내 */}
        <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/20 p-3.5 text-xs text-emerald-200 flex gap-2.5">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
          <p className="leading-relaxed">
            산책왕은 <strong>동네 정보·위경도·이동경로·사진을 서버에 저장하지 않습니다.</strong> 오직 닉네임과 산책 거리(m)·시간만 안전하게 기록됩니다.
          </p>
        </div>

        {/* 로그아웃 및 회원탈퇴 (v1.1.1 완전삭제 RPC) */}
        <div className="pt-3 border-t border-slate-800 space-y-2.5">
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="w-full py-2.5 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <LogOut className="w-4 h-4" />
            로그아웃
          </button>

          {!showDeleteBox ? (
            <button
              type="button"
              onClick={() => setShowDeleteBox(true)}
              className="w-full py-2 text-xs text-rose-400/80 underline"
            >
              회원탈퇴 및 내 데이터 완전 삭제
            </button>
          ) : (
            <div className="rounded-2xl bg-rose-950/50 border border-rose-500/40 p-3.5 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-rose-300">
                <AlertOctagon className="w-4 h-4" />
                탈퇴 시 모든 산책 기록·파트너·계정이 영구 삭제됩니다.
              </div>
              <input
                type="text"
                value={confirmDeleteText}
                onChange={(e) => setConfirmDeleteText(e.target.value)}
                placeholder="확인을 위해 '탈퇴'를 입력하세요"
                className="w-full rounded-lg bg-slate-950 border border-rose-500/40 px-3 py-2 text-xs text-white"
              />
              <button
                type="button"
                disabled={confirmDeleteText !== '탈퇴'}
                onClick={() => void onDeleteAccount()}
                className="w-full py-2.5 rounded-xl bg-rose-600 disabled:opacity-40 text-white text-xs font-black"
              >
                영구 탈퇴 실행
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
