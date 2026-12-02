import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, Lock, Sparkles } from '@getpapillon/papicons';
import { useStore } from '@/state/Store';
import { useTheme } from '@/state/Theme';
import { badgeTier } from '@/lib/gamification';
import { CHARACTERS, isCharacterUnlocked } from '@/lib/characters';
import { CustomAvatar } from '@/components/CustomAvatar';
import { Bar, PageTitle } from '@/components/ui';
import { fmtNum } from '@/lib/utils';

export default function CharactersPage() {
  const { state, setCharacter } = useStore();
  const { filiere } = useTheme();
  const tier = badgeTier(state);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleEquip = async (id: string) => {
    setPending(id);
    setError(null);
    try {
      await setCharacter(id);
    } catch {
      setError('Impossible d’équiper ce personnage pour le moment. Réessaie plus tard.');
    } finally {
      setPending(null);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <Link to="/profil" className="inline-flex items-center gap-1.5 text-xs font-extrabold text-muted hover:text-ink">
        <ArrowLeft size={14} />
        <span>Retour au profil</span>
      </Link>

      <PageTitle
        title="Personnages"
        sub="Débloqués par palier d'XP : ton XP n'est jamais retirée pour en équiper un."
        icon={<Sparkles size={28} />}
      />

      <p className="card p-4 text-xs font-semibold text-muted">
        Tes badges customisent aussi ton personnage aux yeux de tout le monde (profil, classement, messages) :
        une étoile pour un badge commun, un anneau lumineux pour un rare, une aura pour un épique, et une
        couronne pour un légendaire. Palier actuel : <span className="font-extrabold text-ink">{['Aucun', 'Commun', 'Rare', 'Épique', 'Légendaire'][tier]}</span>.
      </p>

      {error && <p className="card border-2 border-red-200 bg-red-50 p-3 text-xs font-bold text-red-700">{error}</p>}

      <div className="grid gap-3 sm:grid-cols-2">
        {CHARACTERS.map((c) => {
          const unlocked = isCharacterUnlocked(state.xp, c.id);
          const equipped = (state.characterId ?? CHARACTERS[0].id) === c.id;
          const ratio = Math.min(1, state.xp / Math.max(1, c.xpRequired));
          return (
            <div
              key={c.id}
              className={`card flex flex-col items-center gap-2 p-4 text-center transition ${
                equipped ? 'border-2 border-brand/50 shadow-card' : 'border border-line/70'
              } ${!unlocked ? 'opacity-80' : ''}`}
            >
              <div className="relative">
                <CustomAvatar
                  characterId={c.id}
                  filiere={filiere}
                  badgeTier={unlocked ? tier : 0}
                  size={72}
                />
                {!unlocked && (
                  <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-ink text-white shadow-sm">
                    <Lock size={12} />
                  </span>
                )}
              </div>
              <div>
                <p className="font-display text-sm font-extrabold text-ink">{c.name}</p>
                <p className="text-[11px] font-bold text-muted">{c.tagline}</p>
              </div>

              {unlocked ? (
                <button
                  type="button"
                  disabled={equipped || pending === c.id}
                  onClick={() => handleEquip(c.id)}
                  className={`btn !px-4 !py-1.5 text-xs font-extrabold gap-1.5 ${
                    equipped ? 'btn-soft' : 'btn-primary'
                  }`}
                >
                  {equipped ? (
                    <>
                      <Check size={14} />
                      <span>Équipé</span>
                    </>
                  ) : (
                    <span>{pending === c.id ? 'Équipement…' : 'Équiper'}</span>
                  )}
                </button>
              ) : (
                <div className="w-full space-y-1">
                  <Bar value={ratio} h={6} />
                  <p className="text-[10px] font-bold text-muted">
                    {fmtNum(state.xp)} / {fmtNum(c.xpRequired)} XP
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
