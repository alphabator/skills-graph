# Skills Graph

A personal tracker for the **Skills** one person is building and the **Activities** they do to build them.

## Skills

**Skill**:
A capability the learner is building, measured by its **Score**. A Skill exists on its own, whether or not any **Activity** feeds it.
_Avoid_: Topic, competency, subject

**Score**:
A number from 0 upward that measures how far the learner has progressed in a **Skill**. It equals the Skill's **Initial Score** plus the **Weights** of its Completed **Activities**, and it determines the Skill's **Level**.
_Avoid_: Points, XP, rating

**Initial Score**:
The **Score** the learner gives a **Skill** for what they already know. It is the only part of the Score set by hand.
_Avoid_: Starting level, baseline

**Level**:
The band a **Score** falls into: Beginner (0–50), Intermediate (51–80), Advanced (81–100) or Expert (above 100).
_Avoid_: Rank, tier, grade

## Activities

**Activity**:
Anything the learner does to build one or more **Skills**, such as taking a course or building a project.
_Avoid_: Course (now an **Activity Type**), resource, task

**Activity Type**:
The kind of **Activity** it is: Course, Project or Other.
_Avoid_: Kind, category, format

**Outcomes**:
The learner's free-form notes on an **Activity**, covering both what they expect to gain before starting and what they took away afterwards.
_Avoid_: Objectives, goals, takeaways

**Activity Status**:
Where an **Activity** stands: Planned (not yet started), In Progress, Deferred (paused after starting), Completed or Abandoned. Only a Completed Activity adds to **Scores**.
_Avoid_: State, progress, on hold

**Started Date**:
The day an **Activity** first left Planned. It is cleared only if the Activity returns to Planned.
_Avoid_: Begin date, start

**Finished Date**:
The day an **Activity** became Completed or Abandoned; its **Activity Status** says which. It is cleared whenever the Activity leaves those statuses.
_Avoid_: Completed date, end date, done date

## Shared

**Top Priority**:
A flag the learner can switch on or off at any time to mark a **Skill** or **Activity** as a current focus.
_Avoid_: Favourite, starred, pinned

## Relationships

**Weight**:
How much an **Activity** builds one particular **Skill**: Low (6), Medium (12) or High (18). Each Activity has at most one Weight per Skill.
_Avoid_: Impact, value, importance
