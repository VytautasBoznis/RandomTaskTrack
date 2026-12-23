import { BellPlus, Pencil, Search, Trash2 } from 'lucide-react';
import { deleteCredential, remindCredential, researchCredential } from '../api';
import { countdown, shortDate } from '../format';
import { useBusy, useRunningJob } from '../hooks';
import { confirmFirst } from '../ui/confirm';
import { RenewalKinds } from '../types';
import type { HeldCredential, LearningGoal } from '../types';

export default function CredentialCard({
  credential,
  goals,
  onChanged,
  onDeleted,
  onEdit,
  fail,
}: {
  credential: HeldCredential;
  goals: LearningGoal[];
  onChanged: (credential: HeldCredential) => void;
  onDeleted: () => Promise<void>;
  onEdit: () => void;
  fail: (e: unknown) => void;
}) {
  const { busy, run } = useBusy(fail);

  useRunningJob<{ credential: HeldCredential }>({ 'credential-renewal': 'look' }, (id) => id === credential.id, run, (result) =>
    onChanged(result.credential),
  );

  const expires = credential.renewalKind === RenewalKinds.Expires;
  const lapsed = expires && (credential.daysUntilExpiry ?? 0) < 0;
  const goal = goals.find((item) => item.id === credential.goalId) ?? null;
  const renewal = credential.renewal;

  const look = () => run('look', async () => onChanged(await researchCredential(credential.id)));

  const remind = () => run('remind', async () => onChanged(await remindCredential(credential.id, null)));

  const remove = async () => {
    if (!(await confirmFirst(`Delete "${credential.name}"?`))) {
      return;
    }

    run('delete', async () => {
      await deleteCredential(credential.id);
      await onDeleted();
    });
  };

  const facts: [string, string][] = renewal
    ? [
        ['How to renew', renewal.renewal],
        ['Cost', renewal.cost],
        ['If it lapses', renewal.ifLapsed],
        ['Notes', renewal.notes],
      ]
    : [];

  return (
    <article className="detail">
      <header className="detail-head">
        <h2>
          {credential.name}
          {credential.code && <span className="badge">{credential.code}</span>}
        </h2>

        <p className="muted">
          {[credential.issuer, `Earned ${shortDate(credential.earnedOn)}`, goal && `For: ${goal.title}`]
            .filter(Boolean)
            .join(' · ')}
        </p>

        <div className="actions">
          {/* Offered whatever the kind: on a permanent one it does not change the
              dates, it fills in how the programme actually works. */}
          <button type="button" onClick={look} disabled={busy !== null}>
            <Search />{' '}
            {busy === 'look' ? 'Looking up…' : credential.researchedAt ? 'Look up again' : 'Look up renewal'}
          </button>

          {expires && !credential.task && (
            <button type="button" className="ghost" onClick={remind} disabled={busy !== null}>
              <BellPlus /> Remind me
            </button>
          )}

          <button type="button" className="ghost" onClick={onEdit} disabled={busy !== null}>
            <Pencil /> {expires ? 'Edit or renew' : 'Edit'}
          </button>

          <button type="button" className="danger" onClick={remove} disabled={busy !== null}>
            <Trash2 /> Delete
          </button>
        </div>
      </header>

      {/* The one line that differs per group, and the reason renewal_kind is a
          tri-state: a permanent credential says so rather than showing an empty
          countdown, and an unchecked one asks rather than implying "never". */}
      <div className="callout">
        {expires ? (
          <p className={lapsed || credential.isRenewable ? 'late' : undefined}>
            {lapsed ? 'Lapsed' : 'Expires'} {credential.expiresOn && shortDate(credential.expiresOn)},{' '}
            {countdown(credential.daysUntilExpiry ?? 0)}.{credential.isRenewable && !lapsed && ' Renewable now.'}
          </p>
        ) : (
          <p>
            {credential.renewalKind === RenewalKinds.Permanent
              ? 'Does not expire.'
              : 'Nobody has checked whether this expires.'}
          </p>
        )}
        {credential.task && <p className="muted">Reminder on the board for {shortDate(credential.task.dueOn)}</p>}
      </div>

      {renewal && (
        <section className="block">
          <h3>Renewal</h3>

          <dl className="facts">
            {facts
              .filter(([, value]) => value !== '')
              .map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            {renewal.officialUrl !== '' && (
              <div>
                <dt>Stated at</dt>
                <dd>
                  <a href={renewal.officialUrl} target="_blank" rel="noreferrer">
                    {renewal.officialUrl}
                  </a>
                </dd>
              </div>
            )}
          </dl>

          {credential.researchedAt && (
            <p className="muted">
              Checked {shortDate(credential.researchedAt)}. Issuers change these, so confirm before you rely on it.
            </p>
          )}
        </section>
      )}

      {credential.notes !== '' && <p className="own-note">{credential.notes}</p>}
    </article>
  );
}
