import { shortDate } from '../format';
import { StepKinds } from '../types';
import type {
  LearningCertificationSuggestion,
  LearningPlan,
  LearningProject,
  LearningResource,
  StepInput,
} from '../types';

const empty: StepInput = {
  title: '',
  kind: StepKinds.Study,
  targetOn: null,
  notes: null,
  provider: null,
  url: null,
  cost: null,
  hours: null,
};

const certificationStep = (cert: LearningCertificationSuggestion): StepInput => ({
  ...empty,
  title: cert.code === '' ? cert.name : `${cert.name} (${cert.code})`,
  kind: StepKinds.Certification,
  notes: [cert.why, cert.validity && `Valid: ${cert.validity}`].filter(Boolean).join(' '),
  provider: cert.issuer || null,
  cost: cert.typicalCost || null,
  hours: cert.prepHours > 0 ? cert.prepHours : null,
});

const resourceStep = (resource: LearningResource): StepInput => ({
  ...empty,
  title: resource.title,

  // A named course is a course; a book, a lab or a community is something you
  // work through, which is what Study means here.
  kind: resource.kind === 'course' ? StepKinds.Course : StepKinds.Study,
  notes: resource.why,
  provider: resource.provider || null,
  url: resource.url || null,
  cost: resource.cost || null,
});

const projectStep = (project: LearningProject): StepInput => ({
  ...empty,
  title: project.title,
  kind: StepKinds.Project,
  notes: [project.build, project.proves && `Shows: ${project.proves}`].filter(Boolean).join(' '),
});

export default function PlanPanel({
  plan,
  researchedAt,
  taken,
  onAdd,
  busy,
}: {
  plan: LearningPlan;
  researchedAt: string | null;
  /** Lowercased titles already on the path — the server dedupes on the same key. */
  taken: Set<string>;
  onAdd: (steps: StepInput[]) => void;
  busy: boolean;
}) {
  /** One line of the plan, with the button that commits it. */
  const line = (input: StepInput, body: React.ReactNode, meta?: string) => {
    const already = taken.has(input.title.toLowerCase());

    return (
      <li key={input.title}>
        <div className="grow">
          <strong>{input.title}</strong>
          {meta && <span className="muted"> {meta}</span>}
          {body}
        </div>

        <button type="button" className="ghost" onClick={() => onAdd([input])} disabled={busy || already}>
          {already ? 'On the path' : 'Add to path'}
        </button>
      </li>
    );
  };

  /** A part of the plan, folded. All of it open at once is several screens. */
  const part = (title: string, count: number, body: React.ReactNode, open = false) =>
    count > 0 && (
      <details open={open}>
        <summary>
          {title} <span className="count">{count}</span>
        </summary>
        {body}
      </details>
    );

  const bullets = (items: string[]) => (
    <ul className="bullets">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );

  return (
    <section className="block">
      <h3>The drafted plan</h3>

      {plan.summary !== '' && <p>{plan.summary}</p>}

      {/* What "prepared" means. For a language goal this is the whole answer to
          "what level am I aiming at", so it gets its own line rather than
          being buried in the summary. */}
      {plan.targetDefinition !== '' && (
        <p>
          <strong>Done means:</strong> {plan.targetDefinition}
        </p>
      )}

      {(plan.assumedLevel !== '' || plan.weeklyHours > 0) && (
        <p className="muted">
          {plan.assumedLevel !== '' && <>Assumed: {plan.assumedLevel}. </>}
          {plan.weeklyHours > 0 && <>Paced at about {plan.weeklyHours} hours a week.</>}
        </p>
      )}

      {part('Before you start', plan.prerequisites.length, bullets(plan.prerequisites))}

      {part(
        'Phases',
        plan.phases.length,
        <ol className="phases">
          {plan.phases.map((phase) => (
            <li key={phase.title}>
              <strong>{phase.title}</strong>
              {phase.weeks > 0 && <span className="muted"> about {phase.weeks} weeks</span>}
              {phase.focus !== '' && <p>{phase.focus}</p>}
              {phase.outcome !== '' && <p className="muted">Ends with: {phase.outcome}</p>}
            </li>
          ))}
        </ol>,
        true,
      )}

      {part(
        'Certifications',
        plan.certifications.length,
        <ul className="rows">
          {plan.certifications.map((cert) =>
            line(
              certificationStep(cert),
              <>
                {cert.why !== '' && <p>{cert.why}</p>}
                <small>
                  {[
                    cert.typicalCost && `Around ${cert.typicalCost}`,
                    cert.prepHours > 0 && `~${cert.prepHours} hours of prep`,
                    cert.validity && `Valid ${cert.validity}`,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </small>
              </>,
              cert.issuer,
            ),
          )}
        </ul>,
      )}

      {part(
        'What to learn with',
        plan.resources.length,
        <ul className="rows">
          {plan.resources.map((resource) =>
            line(
              resourceStep(resource),
              <>
                {resource.why !== '' && <p>{resource.why}</p>}
                <small>
                  {[resource.kind, resource.cost].filter(Boolean).join(' · ')}
                  {/* The link is best-effort — provider and exact title are
                      what actually find it, so they lead and this trails. */}
                  {resource.url !== '' && (
                    <>
                      {' '}
                      <a href={resource.url} target="_blank" rel="noreferrer">
                        Open link
                      </a>
                    </>
                  )}
                </small>
              </>,
              resource.provider,
            ),
          )}
        </ul>,
      )}

      {part(
        'Projects',
        plan.projects.length,
        <ul className="rows">
          {plan.projects.map((project) =>
            line(
              projectStep(project),
              <>
                {project.build !== '' && <p>{project.build}</p>}
                {project.proves !== '' && <small>Shows: {project.proves}</small>}
              </>,
              project.level,
            ),
          )}
        </ul>,
      )}

      {part('Experience to collect', plan.handsOn.length, bullets(plan.handsOn))}
      {part('What usually derails this', plan.risks.length, bullets(plan.risks))}

      {researchedAt && (
        <p className="muted">Drafted {shortDate(researchedAt)}. Prices and course listings move.</p>
      )}
    </section>
  );
}
