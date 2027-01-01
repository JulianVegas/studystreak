# StudyStreak — engagement design evidence

Initial targeted review, 2 January 2027. This is product design evidence, not a systematic review or evidence that StudyStreak itself improves retention or motivation.

## Objective and guardrails

Help learners voluntarily return to their chosen learning routine because the tool is valuable and satisfying. Prioritize sustained learning and confidence calibration over raw app opens, session length, streak preservation, or engagement for its own sake. No artificial urgency, randomized paid rewards, guilt prompts, forced social comparison, or penalties for stopping to rest. Quiet study mode, customizable reminders, accessibility and data ownership are product requirements.

## Evidence

| Source | Finding | Design implication and limitation |
|---|---|---|
| [Sailer & Homner (2020), The Gamification of Learning](https://doi.org/10.1007/s10648-019-09498-w) | Meta-analysis reported g = 0.49 cognitive, 0.36 motivational and 0.25 behavioral; motivational and behavioral effects were less stable in rigor-restricted analyses. | Gamification is a hypothesis worth testing, not evidence that any given points system works. |
| [Li, Hew & Du (2024), gamification and intrinsic motivation](https://doi.org/10.1007/s11423-023-10337-7) | 35 independent interventions, 2,500 participants; intrinsic motivation g = 0.257 (95% CI 0.043–0.471); competence g = 0.277. | Provide meaningful choice and progress, not compulsory challenges. Effects vary and do not establish long-term retention. |
| [Sailer et al. (2017), specific gamification elements](https://doi.org/10.1016/j.chb.2016.12.033) | A randomized simulation found that different combinations of game elements affected different psychological needs. | Design feedback and social presence for their specific purposes. Simulation results are not proof of student learning. |
| [Mekler et al. (2017), points, levels and leaderboards](https://doi.org/10.1016/j.chb.2015.08.048) | An image annotation experiment increased output quantity with game elements without a corresponding gain in intrinsic motivation. | Never reward the number of clicks, minutes, prompts or superficial tasks as though they indicate understanding. |
| [Deci, Koestner & Ryan (1999), external rewards](https://doi.org/10.1037/0033-2909.125.6.627) [PubMed record](https://pubmed.ncbi.nlm.nih.gov/10589297/) | Across 128 studies, expected tangible rewards attached to activity could undermine intrinsic motivation; positive informational feedback enhanced interest. | Use feedback about meaningful achievement rather than making incentives the sole reason to study. Effects depend on reward type and context. |
| [Harkin et al. (2016), goal progress monitoring](https://doi.org/10.1037/bul0000025) | Meta-analysis of 138 randomized studies, 19,951 people, found goal-attainment d = 0.40. | Visibly record progress relative to a learner's own goals and help them adjust. These were diverse behaviors, not specifically academic apps. |
| [Gollwitzer & Sheeran (2006), implementation intentions](https://doi.org/10.1016/S0065-2601(06)38002-1) | Meta-analysis of 94 tests found d = 0.65 for conditional plans specifying when and how to act. | Let learners choose a recurring routine and a backup plan. No need for compulsory reminders. |
| [Lally et al. (2010), real-world habit formation](https://doi.org/10.1002/ejsp.674) | Repeating a behavior in a stable context was associated with increased automaticity; predicted time to near-plateau varied widely. | Allow small consistent routines and rest. The study was not an experiment on study habits, and there is no universal habit-formation duration. |
| [Silverman & Barasch (2023), streak representation](https://doi.org/10.1093/jcr/ucac029) | Seven consumer studies found subsequent engagement could vary with how intact versus broken streaks were displayed; repair softened the contrast. | Offer flexible weekly goals and recovery without falsifying the historical record. This is not evidence of improved grades. |
| [Stothart et al. (2015), notification distraction](https://doi.org/10.1037/xhp0000100) | Notifications disrupted attention-demanding tasks even without phone interaction. | Suppress app notifications during focus; reminder controls, quiet hours and opt-out by default. |
| [Simola et al. (2011), salient advertising and reading](https://doi.org/10.1037/a0024042) | Three eye-tracking experiments found attention capture and disruption of reading. | Preserve an interruption-free learning and revision interface. No animated promotions or commercial interruptions in study sessions. |

## Proposed interaction design

- **Today:** welcoming, uncluttered home screen with the next meaningful task: set an intention, resume a session, or review due work. Provide a useful first session immediately without a required account.
- **Knowledge map:** a visually distinctive but optional view of academic topics and their relationships. Show unstudied, studied, needs review and demonstrated-recall states; don't equate study minutes or self-ratings with verified knowledge. Provide a fully accessible list equivalent.
- **Real milestones:** subtle celebration of a personally meaningful achievement, such as completing the first delayed review or improving on a previously missed concept. Optional motion, sound and no random prize mechanisms. No reward for artificially inflating timer duration.
- **Personal goals:** flexible weekly targets and planned downtime, honest history, no shame for missed days. Help choose a realistic return task rather than demand catching up on an entire backlog.
- **Autonomy:** choose focus mode, topic sequence, colors or themes, and reminder preferences. Notifications serve user-defined study plans rather than maximizing opens.
- **Optional collaboration later:** private study circles, co-focus sessions and shared voluntary goals. No public leaderboard of hours, age or grades. Do not add this until privacy and moderation are designed.
- **Clear endings:** visibly complete a planned session or daily goal and let learners leave; success may mean less time in StudyStreak.

## Validation before expanding the motivational layer

First ship a usable baseline. Compare distinct features with opt-in, controlled evaluations: e.g., plain topic list versus non-competitive knowledge map with identical learning content; flexible weekly goals versus optional daily goals. Keep the evaluation separate from the learning-science pilot and do not collect participant data without appropriate consent and ethics review.

Outcomes: voluntary return to complete intended study (D7/D30 cohorts with declared denominators and academic-calendar exclusions), planned tasks completed, delayed recall and transfer, optional perceived autonomy/fatigue, and distraction or unwanted notification reports. Report missing observations. App-open retention by itself is not learning or well-being. Prioritize changes only if educational and experience measures remain sound; do not optimize solely for session length or purchase conversion.

See [LEARNING_SCIENCE.md](LEARNING_SCIENCE.md) for the wider learning evidence and planned technical development sequence.
