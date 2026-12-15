import { useState } from 'react'
import {
  ArrowRight,
  Bank,
  Briefcase,
  Buildings,
  CalendarBlank,
  CheckCircle,
  Clock,
  Handshake,
  House,
  Link,
  Package,
  PencilSimple,
  SlidersHorizontal,
  Wallet,
} from '@phosphor-icons/react'
import { Editor, Field, exampleValue, readNumber, textField } from './forms'
import { choose, copy, names } from './i18n'
import { inputAmount, money, numeric, parseMoney } from './money'
import {
  experiments,
  fit,
  milestones,
  skillNames,
  suggested,
  type Idea,
  type Plan,
  type Scenario,
} from './model'
import type { Locale } from './types'

const icons = [Briefcase, Handshake, Buildings, Package, Link, House, Bank]
function Skills({ l, value }: { l: Locale; value: string }) {
  return (
    <fieldset>
      <legend>{copy(l).skills}</legend>
      <div className="chips">
        {skillNames(l).map((skill, i) => (
          <label key={i}>
            <input
              type="checkbox"
              name="skill"
              value={i}
              defaultChecked={value.split(',').includes(String(i))}
            />
            {skill}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
function Fit({ s, l, idea }: { s: Scenario; l: Locale; idea: Idea }) {
  const t = copy(l),
    f = fit(s.resources, idea)
  return (
    <div className="fit">
      {f.ok ? (
        <span className="pass">
          <CheckCircle size={18} />
          {t.ready}
        </span>
      ) : (
        <>
          {f.missing.length > 0 && (
            <span>
              {t.missing} · {f.missing.map((key) => t[key]).join(', ')}
            </span>
          )}
          {f.incompatible.length > 0 && (
            <span className="error">
              {t.incompatible} ·{' '}
              {f.incompatible.map((key) => t[key]).join(', ')}
            </span>
          )}
        </>
      )}
    </div>
  )
}
function scaleLabel(
  l: Locale,
  key: 'difficulty' | 'scale' | 'risk',
  i: number,
) {
  if (l === 'fr-CA' && key !== 'difficulty')
    return ['Faible', 'Moyen', 'Élevé'][i]
  if (l === 'es-MX' && key === 'risk') return ['Bajo', 'Medio', 'Alto'][i]
  return names(l).levels[i]
}
const factors = ['difficulty', 'risk', 'scale'] as const
export function Explore({
  l,
  s,
  plan,
  change,
  setPlan,
  go,
}: {
  l: Locale
  s: Scenario
  plan: Plan | null
  change: (s: Scenario) => void
  setPlan: (plan: Plan) => void
  go: () => void
}) {
  const [editor, setEditor] = useState<'resources' | 'idea' | 'plan' | null>(
    null,
  )
  const [index, setIndex] = useState(0)
  const t = copy(l),
    n = names(l),
    c = s.currency,
    r = s.resources
  const ideas = suggested(s),
    idea = ideas[index]
  const close = () => setEditor(null)
  const commit = (next: Scenario) => {
    change(next)
    close()
  }
  const skills = skillNames(l)
  return (
    <>
      <p className="intro">{t.ideasNote}</p>
      <div className="resources frame">
        <div>
          <h2>{t.resources}</h2>
          <div className="resource-info">
            <span>
              <SlidersHorizontal />
              {r.skills
                ? r.skills
                    .split(',')
                    .map((i) => skills[Number(i)])
                    .join(', ')
                : t.skills + ' —'}
            </span>
            <span>
              <Clock />
              {r.hours === null
                ? t.hours + ' —'
                : numeric(r.hours, l) +
                  ' h ' +
                  choose(l, '/ week', '/ semana', '/ semaine')}
            </span>
            <span>
              <Wallet />
              {r.capital === null ? t.capital + ' —' : money(r.capital, c, l)}
            </span>
          </div>
        </div>
        <button className="btn" onClick={() => setEditor('resources')}>
          <PencilSimple />
          {t.resources}
        </button>
      </div>
      <div className="ideas">
        {ideas.map((a, i) => {
          const Icon = icons[i],
            active = plan?.currency === c && plan.idea.kind === i
          return (
            <article key={i} className="idea frame">
              <div className="idea-name">
                <Icon weight="duotone" />
                <h2>{n.categories[i]}</h2>
              </div>
              <p>{experiments(l)[i]}</p>
              <dl>
                <div>
                  <dt>{t.skills}</dt>
                  <dd>
                    {a.skills
                      .split(',')
                      .map((id) => skills[Number(id)])
                      .join(', ')}
                  </dd>
                </div>
                <div>
                  <dt>{t.hours}</dt>
                  <dd>{numeric(a.hours, l)}</dd>
                </div>
                <div>
                  <dt>{t.cost}</dt>
                  <dd>{money(a.capital, c, l)}</dd>
                </div>
                <div>
                  <dt>{t.weeks}</dt>
                  <dd>{numeric(a.weeks, l)}</dd>
                </div>
                {factors.map((k) => (
                  <div key={k}>
                    <dt>{t[k]}</dt>
                    <dd>{scaleLabel(l, k, a[k])}</dd>
                  </div>
                ))}
              </dl>
              <Fit s={s} l={l} idea={a} />
              <div className="idea-controls">
                <button
                  className="text-btn"
                  onClick={() => {
                    setIndex(i)
                    setEditor('idea')
                  }}
                >
                  <PencilSimple />
                  {t.assumptions}
                </button>
                {active && (
                  <button className="text-btn" onClick={go}>
                    {t.chosen}
                    <ArrowRight />
                  </button>
                )}
                {fit(s.resources, a).ok && (
                  <button
                    className="btn"
                    onClick={() => {
                      setIndex(i)
                      setEditor('plan')
                    }}
                  >
                    {plan ? t.replace : t.choose}
                    <ArrowRight />
                  </button>
                )}
              </div>
            </article>
          )
        })}
      </div>
      {editor === 'resources' && (
        <Editor
          title={t.resources}
          locale={l}
          close={close}
          onSubmit={(data) => {
            const hours = readNumber(data, 'hours', l),
              capital = parseMoney(textField(data, 'capital'), c, l)
            if (
              (textField(data, 'hours') && hours === null) ||
              (textField(data, 'capital') && capital === null)
            )
              return t.invalid
            commit({
              ...s,
              resources: {
                skills: data.getAll('skill').join(','),
                hours,
                capital,
              },
            })
          }}
        >
          <Skills l={l} value={r.skills} />
          <Field title={t.hours}>
            <input
              name="hours"
              inputMode="decimal"
              defaultValue={r.hours === null ? '' : numeric(r.hours, l)}
            />
          </Field>
          <Field title={t.capital + ' · ' + c}>
            <input
              name="capital"
              inputMode="decimal"
              placeholder={exampleValue(c, l)}
              defaultValue={
                r.capital === null ? '' : inputAmount(r.capital, c, l)
              }
            />
          </Field>
        </Editor>
      )}
      {editor === 'idea' && (
        <Editor
          locale={l}
          title={t.assumptions}
          close={close}
          onSubmit={(data) => {
            const skills = data.getAll('skill').join(','),
              capital = parseMoney(textField(data, 'capital'), c, l),
              hours = readNumber(data, 'hours', l),
              weeks = readNumber(data, 'weeks', l)
            if (!skills || capital === null || !hours || !weeks)
              return t.invalid
            const next = {
              kind: index,
              skills,
              capital,
              hours,
              weeks,
              difficulty: Number(data.get('difficulty')),
              risk: Number(data.get('risk')),
              scale: Number(data.get('scale')),
            }
            commit({
              ...s,
              ideas: [...s.ideas.filter((a) => a.kind !== index), next],
            })
          }}
        >
          <h3>{n.categories[index]}</h3>
          <Skills l={l} value={idea.skills} />
          <div className="pair">
            <Field title={t.hours}>
              <input
                name="hours"
                required
                inputMode="decimal"
                defaultValue={numeric(idea.hours, l)}
              />
            </Field>
            <Field title={t.cost + ' · ' + c}>
              <input
                name="capital"
                required
                inputMode="decimal"
                defaultValue={inputAmount(idea.capital, c, l)}
              />
            </Field>
          </div>
          <Field title={t.weeks}>
            <input
              name="weeks"
              required
              inputMode="decimal"
              defaultValue={numeric(idea.weeks, l)}
            />
          </Field>
          {factors.map((k) => (
            <Field key={k} title={t[k]}>
              <select name={k} defaultValue={idea[k]}>
                {[0, 1, 2].map((i) => (
                  <option value={i} key={i}>
                    {scaleLabel(l, k, i)}
                  </option>
                ))}
              </select>
            </Field>
          ))}
        </Editor>
      )}
      {editor === 'plan' && (
        <Editor
          title={plan ? t.replace : t.choose}
          locale={l}
          close={close}
          label={plan ? t.replace : t.choose}
          onSubmit={(data) => {
            const schedule = textField(data, 'schedule'),
              cap = parseMoney(textField(data, 'cap'), c, l)
            if (!schedule) return t.invalid
            if (
              cap === null ||
              cap < idea.capital ||
              r.capital === null ||
              cap > r.capital
            )
              return t.checkCap
            setPlan({ idea, currency: c, schedule, cap })
            close()
            go()
          }}
        >
          {plan && <p className="error">{t.replaceNote}</p>}
          <h3>
            {n.categories[index]} · {numeric(idea.hours, l)} h
          </h3>
          <p>{experiments(l)[index]}</p>
          <Field title={t.schedule}>
            <input
              name="schedule"
              required
              placeholder={choose(
                l,
                'Saturdays from 9 am',
                'Sábados desde las 9 h',
                'Le samedi dès 9 h',
              )}
            />
          </Field>
          <Field title={t.cap + ' · ' + c} hint={t.checkCap}>
            <input
              name="cap"
              required
              inputMode="decimal"
              defaultValue={inputAmount(idea.capital, c, l)}
            />
          </Field>
        </Editor>
      )}
    </>
  )
}
export function Roadmap({
  l,
  p,
  explore,
}: {
  l: Locale
  p: Plan | null
  explore: () => void
}) {
  const t = copy(l)
  if (!p)
    return (
      <div className="frame empty-plan">
        <CalendarBlank size={40} />
        <h2>{t.noPlan}</h2>
        <p>{t.planNote}</p>
        <button className="btn bright" onClick={explore}>
          {t.explore}
          <ArrowRight />
        </button>
      </div>
    )
  const a = p.idea
  return (
    <>
      <section className="frame plan-head">
        <h2>{names(l).categories[a.kind]}</h2>
        <p>{t.planTerms}</p>
        <div className="resource-info">
          <span>
            <CalendarBlank />
            {p.schedule}
          </span>
          <span>
            {t.hours} · {numeric(a.hours, l)}
          </span>
          <span>
            {t.weeks} · {numeric(a.weeks, l)}
          </span>
          <span>
            <Wallet />
            {t.cap} · {money(p.cap, p.currency, l)}
          </span>
        </div>
      </section>
      <ol className="timeline">
        {milestones(l, a).map(([title, check], i) => (
          <li key={i}>
            <span>
              {t.month} {i + 1}
            </span>
            <div>
              <h3>{title}</h3>
              <p>
                <b>{t.criterion}</b> · {check}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </>
  )
}
