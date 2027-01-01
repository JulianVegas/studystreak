# StudyStreak 2.0 — learning-science evidence and product decisions

**Version:** 0.1, 2 January 2027. **Status:** initial targeted literature review and proposed product/evaluation plan, not a systematic review or a validation of StudyStreak.

## Objective

Help learners retain and apply what they study, without requiring more time, more screen time, or uninterrupted daily activity. Track effort as context, not as a proxy for learning.

We prioritized peer-reviewed meta-analyses, systematic reviews, and controlled studies. The targeted search covered retrieval practice, spacing, interleaving, feedback, self-monitoring, break-taking and streaks. Sources differ in populations, tasks and outcomes; effect sizes cannot be added or translated into a promised percentage grade improvement. This review has not independently re-extracted primary study data or assessed risk of bias across the entire literature.

## Evidence-to-feature decisions

| Feature | Evidence assessment | Evidence-informed decision | Product-specific unknown |
|---|---|---|---|
| Active recall | Strong | After learning a topic, offer short-answer, free recall and problem prompts with notes hidden. Reveal a learner-authored or verified answer after the attempt. | Prompt quality, friction, uptake, delayed retention. |
| Spaced review | Strong | Schedule follow-up practice across days and allow review horizons, due dates, rescheduling and manual overrides. | Best schedule for different materials and users; never label an unvalidated scheduler as optimal. |
| Mixed problem practice | Conditional | Group related problem types, allow initial blocked practice, then offer mixed practice where selecting the method is part of learning. | Which topics benefit from mixing; not suitable for every text or vocabulary task. |
| Self-explanation and feedback | Supported with limitations | Let learners explain a concept or solution in their own words; provide explicit answers/rubrics and record corrections. | Self-scoring consistency, transfer, usefulness of the prompt. |
| Learning dashboard and weekly planning | Supported for monitoring, specific planner untested | Combine learning evidence (attempt outcomes, dates, coverage) with effort and deadlines. Offer a brief review: what improved, what remains weak, what to do next. | Whether the planner improves completion or retention compared with a plain log. |
| Focus timer and breaks | Mixed; breaks support well-being | Offer a stopwatch, configurable intervals, freeform pauses and user-controlled breaks. Do not prescribe 25/5 as universally superior. | Individual fatigue and adherence; duration is not a proxy for learning. |
| Flexible streaks and rest days | Indirect behavioral evidence | Let users choose days and flexible weekly commitments; distinguish planned rest from work, preserve factual history, and avoid guilt or forced activity. | Whether the design reduces abandonment without encouraging compulsive use. |
| Cross-device sync | Usability/infrastructure, not a learning intervention | Keep local-first storage, backups and offline support; consider opt-in sync only after privacy, identity, conflict resolution, operating costs and security are designed. | Adoption, accessibility, reliability, consent. |

## Selected evidence ledger

1. **Dunlosky et al. (2013), Psychological Science in the Public Interest.** [Review of ten learning strategies](https://doi.org/10.1177/1529100612453266). Rated self-testing and spaced practice broadly useful; self-explanation and interleaving promising but more context-dependent. Rereading and highlighting alone received lower utility assessments. These are learning strategies, not proof that an app implementing them will improve outcomes.
2. **Roediger & Karpicke (2006), Psychological Science.** [Controlled experiments](https://doi.org/10.1111/j.1467-9280.2006.01693.x). Participants learned prose and either recalled it or restudied it. Restudy helped the very short-delay test more; recall practice benefited subsequent retention at longer delays. Immediate confidence was not a reliable substitute for later memory.
3. **Agarwal, Nunes & Blunt (2021), Educational Psychology Review.** [Classroom retrieval review](https://doi.org/10.1007/s10648-021-09595-9). Reviewed 50 experiments involving 5,374 learners; 57% of 49 reported effects were medium or large. Most experiments were conducted in Western, affluent settings and the criteria excluded online retrieval practice, so transfer to an independent online app is a hypothesis. [Author-hosted full text](https://pdf.poojaagarwal.com/Agarwal_etal_2021_EDPR.pdf).
4. **Latimier, Peyre & Ramus (2021), Educational Psychology Review.** [Spaced retrieval meta-analysis](https://doi.org/10.1007/s10648-020-09572-8), 29 studies. Spaced versus massed retrieval had g = 0.74; overall expanding versus equal spacing did not differ significantly (g = 0.034). This supports spacing, not a universal progressively increasing interval rule.
5. **The Distributed Practice Effect on Classroom Learning (2025), Behavioral Sciences.** [Applied meta-analysis](https://doi.org/10.3390/bs15060771). 22 reports, 31 effects, over 3,000 participants; d = 0.54 (95% CI 0.31–0.77) favoring spacing, with large heterogeneity (I² ≈ 92%). Alternative analyses excluding unequal test delays still favored spacing. Treat the average as evidence of the principle, not a guaranteed personal gain.
6. **Cepeda et al. (2008), Psychological Science.** [Spacing intervals experiment](https://doi.org/10.1111/j.1467-9280.2008.02209.x), over 1,350 people. The best gap depended on how far away the final retention test was. Facts studied here do not establish one schedule for all university material.
7. **Brunmair & Richter (2019), Psychological Bulletin.** [Interleaving meta-analysis](https://doi.org/10.1037/bul0000209), 59 studies. Overall g = 0.42; mathematical tasks g = 0.34, whereas word-learning studies favored blocked practice (g = −0.39). Do not indiscriminately mix unrelated material.
8. **Bisra et al. (2018), Educational Psychology Review.** [Self-explanation meta-analysis](https://doi.org/10.1007/s10648-018-9434-x), 64 reports, 69 effects, pooled g = 0.55. This supports prompting learners to generate their own explanations, rather than presenting a polished explanation before they try.
9. **Wisniewski, Zierer & Hattie (2020), Frontiers in Psychology.** [Feedback meta-analysis](https://pubmed.ncbi.nlm.nih.gov/32038429/). 435 studies and over 61,000 participants, pooled d = 0.48. Feedback effects vary substantially, so prefer specific corrective information and an opportunity to retry over generic praise.
10. **Dignath et al. (2023), Educational Psychology Review.** [Monitoring-tool meta-analysis](https://doi.org/10.1007/s10648-023-09718-4): 32 intervention studies, 3,492 participants; academic achievement d = 0.42, self-regulated learning d = 0.19, motivation d = 0.17. Tools considering both study behavior and understanding performed comparatively well. Analytics alone are not guaranteed to change behavior.
11. **Albulescu et al. (2022), PLOS ONE.** [Micro-break meta-analysis](https://doi.org/10.1371/journal.pone.0272460), 22 samples, N = 2,335. Small improvements in vigor and fatigue; overall performance improvement not statistically significant. The populations and tasks were varied; no specific fixed interval is established.
12. **Understanding effort regulation (2023), British Journal of Educational Psychology.** [87 university students, one-day study intervention](https://doi.org/10.1111/bjep.12593). Predetermined breaks were associated with more favorable subjective experiences and similar task completion in less time; no difference in task completion or invested mental effort.
13. **Smits, Wenzel & de Bruin (2025), Behavioral Sciences.** [94 university students, two-hour study intervention](https://doi.org/10.3390/bs15070861). Compared flexible breaks, 25/5 intervals and Flowtime. No overall difference in productivity, task completion or flow; fatigue rose more quickly under the fixed timer. No universal winner.
14. **Göksu, Wiradhany & de Bruin (2026), Behavioral Sciences.** [176 university students, controlled reading task](https://doi.org/10.3390/bs16071158). No significant comprehension-performance difference; self-directed breaks produced more positive subjective experiences. The authors note limited sensitivity of the performance measure.
15. **Silverman & Barasch (2023), Journal of Consumer Research.** [Seven studies of logged streaks](https://doi.org/10.1093/jcr/ucac029). Displaying an intact streak increased subsequent engagement relative to displaying a broken one; a repair option softened the difference. This is behavioral evidence rather than academic attainment evidence. Use flexible goals as a design hypothesis, not a proven learning intervention.
16. **Donoghue & Hattie (2021), Frontiers in Education.** [Meta-analysis of ten learning techniques](https://doi.org/10.3389/feduc.2021.581216). 242 studies, 1,619 effects; spacing and practice testing stood out. Many outcomes were factual rather than deep or far-transfer measures. The product must separately measure conceptual understanding and applications.

## Proposed learning loop

1. **Plan:** choose a subject, concrete topic, outcome and available time; optionally use a deadline or exam date.
2. **Learn:** a user-controlled timer or manual log, with optional reminders and pauses. Reading and worked examples remain legitimate learning activities.
3. **Retrieve:** attempt one to three questions, solve a problem, sketch a diagram, or explain a concept without notes. Allow skip; record an attempted versus completed distinction.
4. **Check and correct:** compare against a trusted answer or rubric. Record result and optional confidence before seeing the answer. A confidence rating is not verified mastery.
5. **Schedule:** review on a later day, prioritizing due topics and weaker attempts; show why the review is due. Start with a documented, configurable simple spacing policy, not a claim of prediction accuracy. Keep revision events separate from study time; avoid penalizing a missed day.
6. **Reflect weekly:** review due items, retention by topic, actual versus planned time, upcoming assessments and optional workload/fatigue. Suggest a small next action, not a productivity ranking.

## Proposed implementation sequence

- **2.0 alpha A — study-session foundation:** data migration and backup compatibility; courses/terms, topics, session modes, timing/resume persistence, manual logs, flexible weekly goals, break controls, and accessible navigation. Include original-data migration tests. No cloud requirement.
- **2.0 alpha B — learning engine:** topic-linked retrieval prompts, answer reveal and correction, self-directed outcome rating, review queue and transparent scheduling rules. Include deterministic boundary and time-zone tests. Keep original study records accessible.
- **2.0 beta — academic planner and analytics:** assessments and due dates, workload planning, honest coverage and delayed recall metrics, accessible charts and CSV export. Distinguish zero observations from zero success; separate self-rated from objectively scored tests; show counts, missing outcomes and denominators.
- **Later — evidence and sync:** optional consent-based pilot; only after deciding account system, user control, encrypted transport, conflict handling, export/delete and costs should cloud sync be implemented. No silent analytics or uploading study notes. No open-ended AI grading without verification.

## How we would test whether the product helps

### Technical and usability checks (no efficacy claim)

- Each feature should state the evidence it is meant to operationalize and acceptance criteria.
- Keep existing study history through migration; recover timer state after reload; allow offline use and export/restore. Test keyboard, focus, contrast and reduced motion, plus mobile and desktop.
- Record task completion, errors and time required in synthetic walkthroughs; invite voluntary individual feedback after the alpha is usable.

### Private single-learner exploratory pilot (proposal, no data collected)

- Use two or more matched pairs of previously unfamiliar study topics from openly licensed or self-created learning material; screen prior knowledge first. Prepare scoring rubrics and unseen transfer questions in advance.
- Counterbalance which topic is studied with the StudyStreak recall-plus-spacing flow and which with an equal-time review-only comparison. Allocate the same total study time and learning materials, with the same delayed test dates, and log additional exposures.
- Primary endpoint: percentage correct on an independently prepared 7-day delayed assessment. Secondary: 21-day retention, unseen application problems, study minutes, perceived effort and accessibility. Score from the fixed rubric without reference to condition when feasible.
- Record missed tests, adverse/frustrating experiences, changes to the plan and complete denominators. Report per-topic data, not a manufactured aggregate or statistical significance from one learner. Equal time and delayed test timing help interpretation; topic differences, non-blinding and learning carry-over remain limitations.
- Do not treat this as a clinical intervention, official assessment, validated learning gain, or generalizable academic research. Do not publish personal data. The learner may opt out at any time.

### Future independent evaluation

If pursuing a public efficacy claim, design a preregistered, adequately powered study with independent reviewers, appropriate comparison conditions, delayed learning and transfer outcomes, accessibility and burden measures. Seek appropriate ethics review and informed consent before recruiting participants or collecting their research data. No study has been started or approved.

## Claim discipline

"Evidence-informed study tools" is appropriate once the product implements the cited methods. "Proven to improve grades", "scientifically optimized", or a promised learning-gain percentage is not appropriate without direct, credible evaluation of the actual product. Engagement, screen time, streaks and self-reported fluency are not evidence of learning on their own.
