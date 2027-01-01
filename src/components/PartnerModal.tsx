import React, { useState } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import type { LeagueType, Partner } from '../types/database';
import { uploadAvatar, deleteAvatar } from '../utils/avatarUpload';

interface PartnerModalProps {
  open: boolean;
  partners: Partner[];
  onClose: () => void;
  onAddPartner: (input: { name: string; breed: string; league: LeagueType; emoji: string }) => Promise<void>;
  onDeletePartner: (partnerId: string) => Promise<void>;
  onRenamePartner?: (partnerId: string, name: string) => Promise<void>;
  userId?: string;
  avatarUrl?: string | null;
  onAvatarChange?: (url: string | null) => void;
}

const DOG_EMOJIS = ['🐶', '🐕', '🐩', '🐕‍🦺', '🦴'];
const DOLL_EMOJIS = ['🧸', '🐰', '🐱', '🦊', '🐥'];

export const PartnerModal: React.FC<PartnerModalProps> = ({
  open,
  partners,
  onClose,
  onAddPartner,
  onDeletePartner,
  onRenamePartner,
  userId,
  avatarUrl,
  onAvatarChange,
}) => {
  const [name, setName] = useState('');
  const [breed, setBreed] = useState('');
  const [league, setLeague] = useState<LeagueType>('dog');
  const [emoji, setEmoji] = useState('🐶');
  const [submitting, setSubmitting] = useState(false);
  const [photo, setPhoto] = useState<string | null>(avatarUrl ?? null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const handlePhoto = async (f: File | undefined) => { if(!f) return; if(!userId){setPhotoError('로그인 후 사진을 올릴 수 있어요.');return;} try{const u=await uploadAvatar(f,userId);setPhoto(u);onAvatarChange?.(u);}catch(e){setPhotoError(e instanceof Error?e.message:'사진 업로드에 실패했어요.');} };

  if (!open) return null;

  const emojiList = league === 'dog' ? DOG_EMOJIS : DOLL_EMOJIS;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onAddPartner({
        name: name.trim(),
        breed: breed.trim() || (league === 'dog' ? '사랑스러운 댕댕이' : '소중한 솜뭉치'),
        league,
        emoji,
      });
      setName('');
      setBreed('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-800 p-5 space-y-4 max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black">산책 파트너 관리</h2>
          <button type="button" onClick={onClose} className="p-1 text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 기존 파트너 목록 */}
        <div className="space-y-2">
          {partners.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between rounded-2xl bg-slate-950 border border-slate-800 px-3.5 py-2.5"
            >
              <div className="text-sm">
                <span className="mr-1.5">{p.emoji}</span>
                {editId === p.id ? (
                  <span className="inline-flex items-center gap-1">
                    <input value={editName} onChange={(e)=>setEditName(e.target.value)} maxLength={20} className="rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 text-sm text-white w-28" />
                    <button type="button" onClick={()=>{if(editName.trim()){void onRenamePartner?.(p.id, editName.trim());setEditId(null);}}} className="text-[11px] font-black text-amber-300">저장</button>
                  </span>
                ) : (
                  <>
                    <strong>{p.name}</strong>
                    <button type="button" onClick={()=>{setEditId(p.id);setEditName(p.name);}} className="ml-2 text-[11px] font-bold text-slate-400">수정</button>
                  </>
                )}
                <span className="text-xs text-slate-400 ml-1.5">
                  {p.breed} · {p.league === 'doll' ? '솜뭉치 리그' : '강아지 리그'}
                </span>
              </div>
              {partners.length > 1 && (
                <button
                  type="button"
                  onClick={() => void onDeletePartner(p.id)}
                  className="p-1.5 text-slate-500 hover:text-rose-400"
                  aria-label="파트너 삭제"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>

        {/* 신규 파트너 추가 폼 */}
        <form onSubmit={handleSubmit} className="space-y-3 pt-3 border-t border-slate-800">
          <p className="text-xs font-bold text-amber-400">새 파트너 추가</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setLeague('dog');
                setEmoji('🐶');
              }}
              className={`py-2.5 rounded-xl text-xs font-bold border ${
                league === 'dog'
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : 'bg-slate-950 text-slate-400 border-slate-800'
              }`}
            >
              🐶 강아지 리그
            </button>
            <button
              type="button"
              onClick={() => {
                setLeague('doll');
                setEmoji('🧸');
              }}
              className={`py-2.5 rounded-xl text-xs font-bold border ${
                league === 'doll'
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : 'bg-slate-950 text-slate-400 border-slate-800'
              }`}
            >
              🧸 솜뭉치 리그
            </button>
          </div>

          <label className="flex items-center gap-3 rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 cursor-pointer">
            {photo ? <img src={photo} alt="" className="w-10 h-10 rounded-full object-cover" /> : <span className="text-xl">📷</span>}
            <span className="text-xs font-bold text-slate-300">본인 강아지 사진 넣기</span>
            <input type="file" accept="image/*" className="hidden" onChange={(e)=>void handlePhoto(e.target.files?.[0])} />
          </label>
          <p className="text-[11px] text-slate-400">원본 사진과 위치 정보(EXIF)는 저장되지 않으며, 트랙 표시용 작은 썸네일만 저장됩니다.</p>
          {photoError && <p className="text-[11px] text-rose-400">{photoError}</p>}
          {photo && userId && <button type="button" onClick={()=>{void deleteAvatar(userId);setPhoto(null);onAvatarChange?.(null);}} className="text-[11px] font-bold text-rose-400">사진 삭제</button>}
          <div className="flex gap-2">
            {emojiList.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => setEmoji(e)}
                className={`w-10 h-10 rounded-xl text-lg border ${
                  emoji === e ? 'bg-amber-400/20 border-amber-400' : 'bg-slate-950 border-slate-800'
                }`}
              >
                {e}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={20}
            placeholder="이름 (예: 초코, 몽이, 뽀삐)"
            className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-white"
            required
          />
          <input
            type="text"
            value={breed}
            onChange={(e) => setBreed(e.target.value)}
            maxLength={20}
            placeholder={league === 'dog' ? '견종 (예: 말티즈, 웰시코기)' : '종류 (예: 곰인형, 10cm 솜인형)'}
            className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-white"
          />

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-amber-400 text-slate-950 font-black text-sm flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            파트너 등록하기
          </button>
        </form>
      </div>
    </div>
  );
};
