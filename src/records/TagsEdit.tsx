import { useEffect, useId, useState, type FormEvent } from 'react';
import { getTags } from '../lists/tags';
import { failureStep, saveWhole, wholePath, type SaveStep, type Whole } from '../save/save';
import { useMayChange } from '../save/useMayChange';
import { Button, System } from '../ui';
import { chosenByGroup, tagGroupsFor, tagProblems, tagsAfter, type TagChoiceGroup } from './tagRules';

type Groups = { at: 'loading' } | { at: 'failed' } | { at: 'ready'; groups: TagChoiceGroup[] };

const sameSet = (a: number[], b: number[]): boolean => a.length === b.length && a.every(id => b.includes(id));

/**
 * The tags on a record, and changing them. It saves through the shared save: the record is read again just before
 * sending and only its tags differ. Checklist items and tags this user cannot see go back untouched (tagsAfter).
 * The server's own rules for a group (a tag is needed, or only one is allowed) are said before sending.
 */
export const TagsEdit = ({ entity, service, record, role, onSaved, locked = false }: {
  /** The record type as the tag service names it, e.g. 'Course'. */
  entity: string;
  /** The record's service in the address, e.g. 'course'. */
  service: string;
  record: Whole & { id: number };
  /** What the role lacks when the server says no, e.g. 'changing courses'. */
  role: string;
  onSaved: (now: Whole) => void;
  /** No change is offered, whatever the role: a cancelled class, for one. */
  locked?: boolean;
}) => {
  const own = useId();
  const path = wholePath(service, record.id);
  const may = useMayChange(path);
  const before = Array.isArray(record.tags) ? record.tags as number[] : [];
  const [found, setFound] = useState<Groups>({ at: 'loading' });
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<number[]>(before);
  const [checked, setChecked] = useState(false);
  const [step, setStep] = useState<SaveStep>({ at: 'idle' });

  useEffect(() => {
    const stop = new AbortController();
    getTags(entity, stop.signal).then(groups => setFound({ at: 'ready', groups: tagGroupsFor(entity, groups) }), () => { if (!stop.signal.aborted) setFound({ at: 'failed' }); });
    return () => stop.abort();
  }, [entity]);

  const groups = found.at === 'ready' ? found.groups : [];
  const shown = chosenByGroup(groups, before);
  const offered = groups.flatMap(group => group.tags.map(tag => tag.id));
  const next = tagsAfter(groups, before, chosen);
  const nothing = sameSet(before.filter(id => offered.includes(id)), chosen.filter(id => offered.includes(id)));
  const problems = tagProblems(groups, chosen);
  const busy = step.at === 'saving';

  const begin = () => { setChosen(before); setChecked(false); setStep({ at: 'idle' }); setOpen(true); };
  const toggle = (id: number) => setChosen(current => current.includes(id) ? current.filter(other => other !== id) : [...current, id]);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setChecked(true);
    if (nothing || busy || Object.keys(problems).length > 0) return;
    setStep({ at: 'saving' });
    saveWhole(path, { tags: record.tags ?? null }, { tags: next }).then(
      now => { setStep({ at: 'saved' }); setOpen(false); onSaved(now); },
      (error: unknown) => {
        const failed = failureStep(error, role);
        setStep(failed);
        // Unknown: the form closes, so the same change cannot be sent a second time blindly.
        if (failed.at === 'unknown') setOpen(false);
      }
    );
  };

  return (
    <section className="card record-section edit-section" aria-labelledby={`${own}-title`}>
      <div className="edit-head">
        <h2 id={`${own}-title`}>Tags</h2>
        {may && !locked && !open && found.at === 'ready' && groups.length > 0 && step.at !== 'unknown' && <System><Button onClick={begin}>Change</Button></System>}
      </div>
      {step.at === 'saved' && <p className="saved-note" role="status">Saved. The tags are now as shown.</p>}
      {step.at === 'unknown' && (
        <p className="banner" role="alert">onCourse did not answer, so it is not known whether the tags were saved. Reload the page and check them before changing anything again.</p>
      )}
      {!open && (
        found.at === 'loading' ? <p className="muted">Loading…</p>
          : found.at === 'failed' ? <p className="muted">The tags could not be loaded.</p>
            : shown.length === 0 ? <p className="muted">{groups.length === 0 ? 'The college has no tags for this kind of record.' : 'No tags.'}</p>
              : (
                <dl className="facts facts-one tag-shown">
                  {shown.map(group => (
                    <div key={group.name}><dt>{group.name}</dt><dd><System className="oc-chips">{group.tags.map(tag => <span className="oc-badge oc-badge--info" key={tag}>{tag}</span>)}</System></dd></div>
                  ))}
                </dl>
              )
      )}
      {open && (
        <System className="edit-form-wrap">
          <form className="tag-form" onSubmit={submit} noValidate>
            {groups.map(group => {
              const problem = checked ? problems[group.id] : undefined;
              const count = group.tags.filter(tag => chosen.includes(tag.id)).length;
              return (
                <fieldset className="tag-group" key={group.id} disabled={busy} aria-describedby={problem ? `${own}-problem-${group.id}` : undefined}>
                  <legend>{group.name} <span className="edit-optional">{[group.needed && 'needed', group.onlyOne && 'one only', `${count} chosen`].filter(Boolean).join(' · ')}</span></legend>
                  <div className="tag-options">
                    {group.tags.map(tag => (
                      <label className="tag-option" key={tag.id}>
                        <input type="checkbox" checked={chosen.includes(tag.id)} onChange={() => toggle(tag.id)} /> <span>{tag.name}</span>
                      </label>
                    ))}
                  </div>
                  {problem && <p className="oc-error" id={`${own}-problem-${group.id}`}>{problem}</p>}
                </fieldset>
              );
            })}
            <p className="edit-hint">Some tag groups are shown on the college website. Changing those tags changes where this appears there.</p>
            {step.at === 'refused' && <p className="banner" role="alert">Nothing was saved. {step.reason}</p>}
            {step.at === 'moved' && <p className="banner" role="alert">Nothing was saved. Someone else changed these tags while you were working. Cancel to see them as they are now.</p>}
            <div className="edit-actions">
              <Button primary type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save'}</Button>
              <Button onClick={() => setOpen(false)} disabled={busy}>Cancel</Button>
              <p className="edit-hint" role="note">{nothing ? 'Nothing has changed yet.' : 'Saves the tags. Nothing else changes.'}</p>
            </div>
          </form>
        </System>
      )}
    </section>
  );
};
