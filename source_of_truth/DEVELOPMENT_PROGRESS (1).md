# PCL --- Development Progress

## Implementation Status, Verification, and Remaining Work

**Purpose:** Track what has actually been implemented and tested in the
PCL project.\
**Last updated:** 2026-12-25\
**Status:** Initial tracking template. No feature is marked complete
without project inspection or test evidence.

------------------------------------------------------------------------

## 1. How to use this document

This file records implementation reality, not product ambition.

-   `SOURCE_OF_TRUTH.md` defines what PCL should do.
-   `TECHNICAL_ARCHITECTURE.md` describes how the system is structured
    or should be structured.
-   This file records what has actually been built, verified, and
    remains incomplete.

Do not mark a feature **Complete** because a screen exists or a prompt
was run. A feature is complete only when its behavior is implemented,
integrated, and tested to an appropriate level.

### Status definitions

  Status        Meaning
  ------------- -----------------------------------------------------------
  Not started   No implementation work verified
  In progress   Work has begun but is incomplete
  Implemented   Code exists, but full verification may be pending
  Testing       Under active functional or integration testing
  Complete      Acceptance criteria passed and evidence recorded
  Blocked       Cannot proceed due to a dependency or unresolved decision
  Deferred      Intentionally postponed with approval

## 2. Project baseline

  -----------------------------------------------------------------------
  Item                                Current record
  ----------------------------------- -----------------------------------
  Product                             PCL --- Projonmo Cricket League

  Target platforms                    Android (three separate Flutter apps)

  Design source                       Screens imported from Google Stitch
                                      into Google AI Studio

  Product specification               `SOURCE_OF_TRUTH.md`

  Architecture reference              `TECHNICAL_ARCHITECTURE.md`

  Current framework                   Flutter / Dart (approved; implementation not yet verified)

  Backend API                         NestJS / Node.js / TypeScript (approved; implementation not yet verified)

  Database                            PostgreSQL (approved; implementation not yet verified)

  Real-time transport                 WebSockets (approved; implementation not yet verified)

  Authentication provider             Not yet selected

  Streaming provider                  Not yet selected

  Deployment environment              Not yet selected
  -----------------------------------------------------------------------

**Baseline note:** Importing Google Stitch screens establishes a design
starting point. It does not, by itself, establish that navigation,
backend, persistence, authentication, scoring, streaming, or
notifications are implemented.

## 3. Application target tracker

Track the three deliverables separately. Shared backend services may support all three apps, but each Android app must have its own build target and application identity.

| App | Audience | Technology | Required access | Build/package identity |
|---|---|---|---|---|
| PCL Super Admin | Platform administrators | Flutter / Dart | Authenticated Super Admin | TBD — verify Android application ID |
| PCL Tournament Admin | Assigned tournament administrators | Flutter / Dart | Authenticated, permission-scoped admin | TBD — verify Android application ID |
| PCL Spectator | Public spectators | Flutter / Dart | Public read-only; no required account | TBD — verify Android application ID |

## 4. Overall feature tracker

Update each status only after inspecting the project and recording
evidence.

  ----------------------------------------------------------------------------------------
  ID             Feature area      Expected outcome          Status         Evidence /
                                                                            notes
  -------------- ----------------- ------------------------- -------------- --------------
  PCL-001        Project           App builds and launches   Not started    
                 foundation        on target platforms                      

  PCL-002        Design system     Shared components,        Not started    
                                   tokens, typography,                      
                                   spacing                                  

  PCL-003        Responsive UI     Layouts work on supported Not started    
                                   mobile sizes                             

  PCL-004        Light and dark    Both themes work          Not started    
                 themes            consistently                             

  PCL-005        English           User-facing English       Not started    
                 localization      strings centralized                      

  PCL-006        Bangla            User-facing Bangla        Not started    
                 localization      strings centralized and                  
                                   verified                                 

  PCL-007        Spectator home    Public tournament and     Not started    
                                   match discovery                          

  PCL-008        Spectator         Home, Matches,            Not started    
                 navigation        Tournaments, Stats, More                 

  PCL-009        Tournament        List and detail views for Not started    
                 browsing          available tournaments                    

  PCL-010        Match browsing    Upcoming, live, and       Not started    
                                   completed match lists                    

  PCL-011        Live match center Live score, overs, teams, Not started    
                                   and match state                          

  PCL-012        Commentary        Ball commentary displayed Not started    
                                   and updated                              

  PCL-013        Scorecards        Batting, bowling, extras, Not started    
                                   and innings details                      

  PCL-014        Team profiles     Team details, roster, and Not started    
                                   performance                              

  PCL-015        Player profiles   Player details and        Not started    
                                   statistics                               

  PCL-016        Tournament        Standings and performance Not started    
                 statistics        leaders                                  

  PCL-017        Admin             Secure Super Admin and    Not started    
                 authentication    Tournament Admin login                   

  PCL-018        Role-based access Server-enforced roles and Not started    
                                   permissions                              

  PCL-019        Super Admin       Platform-wide overview    Not started    
                 dashboard         and controls                             

  PCL-020        Tournament        Create, edit, publish,    Not started    
                 management        archive tournaments                      

  PCL-021        Admin assignment  Assign admins to one or   Not started    
                                   more tournaments                         

  PCL-022        Admin permissions Configure permissions per Not started    
                                   tournament assignment                    

  PCL-023        Tournament Admin  Assigned tournament       Not started    
                 dashboard         operational overview                     

  PCL-024        Team management   Create and edit           Not started    
                                   tournament teams                         

  PCL-025        Player management Create and edit player    Not started    
                                   profiles and rosters                     

  PCL-026        Groups and stages Create groups and         Not started    
                                   tournament stages                        

  PCL-027        Manual            Select teams advancing to Not started    
                 qualification     knockout stages                          

  PCL-028        Fixture           Create and edit match     Not started    
                 management        fixtures                                 

  PCL-029        Match setup       Team selection, toss,     Not started    
                                   openers, opening bowler                  

  PCL-030        Match             Custom overs and          Not started    
                 configuration     match-specific rules                     

  PCL-031        Ball-by-ball      Record supported delivery Not started    
                 scoring           events accurately                        

  PCL-032        Manual score      Authorized and auditable  Not started    
                 updates           score adjustments                        

  PCL-033        Wicket management Dismissal details and     Not started    
                                   batter replacement                       

  PCL-034        Delivery          Edit past deliveries and  Not started    
                 correction        recalculate state                        

  PCL-035        Voice commentary  Bangla/English            Not started    
                                   speech-to-editable-text                  
                                   workflow                                 

  PCL-036        Match             Result and Player of the  Not started    
                 finalization      Match                                    

  PCL-037        Statistics        Update derived            Not started    
                 calculation       player/team/tournament                   
                                   stats                                    

  PCL-038        Real-time         Live updates reach        Not started    
                 synchronization   connected clients                        

  PCL-039        Notifications     Match and tournament      Not started    
                                   event notifications                      

  PCL-040        Live broadcasting Admin can start and end a Not started    
                                   match stream                             

  PCL-041        Replay management Completed stream replay   Not started    
                                   is available                             

  PCL-042        Data persistence  Core records persist      Not started    
                                   reliably                                 

  PCL-043        Data isolation    Tournament data is        Not started    
                                   properly scoped                          

  PCL-044        Security testing  Unauthorized access and   Not started    
                                   writes are blocked                       

  PCL-045        Automated tests   Core logic and flows have Not started    
                                   test coverage                            

  PCL-046        Release readiness Build, configuration,     Not started    
                                   monitoring, release                      
                                   checks                                   
  ----------------------------------------------------------------------------------------

## 5. Current milestone plan

The sequence below is a suggested delivery order. Adjust it to reflect
the actual project state.

### Milestone 1 --- Inspect and stabilize the imported project

-   [ ] Inspect the complete AI Studio project structure.
-   [ ] Identify framework, language, dependencies, and build commands.
-   [ ] Identify which imported screens and components exist.
-   [ ] Identify mock data, placeholders, and unfinished interactions.
-   [ ] Confirm navigation and route structure.
-   [ ] Record actual technology choices in `TECHNICAL_ARCHITECTURE.md`.
-   [ ] Confirm the application builds and launches.

**Exit criteria:** The team understands the imported project and can run
it reliably.

### Milestone 2 --- Design system and application foundation

-   [ ] Establish shared design tokens and reusable components.
-   [ ] Implement role-aware navigation foundations.
-   [ ] Implement light and dark themes.
-   [ ] Implement English and Bangla localization.
-   [ ] Add loading, empty, error, and confirmation states.
-   [ ] Verify key layouts on target screen sizes.

**Exit criteria:** The app has a consistent and testable UI foundation.

### Milestone 3 --- Public spectator experience

-   [ ] Home and tournament discovery.
-   [ ] Tournament details.
-   [ ] Match lists and match details.
-   [ ] Live match center.
-   [ ] Commentary and scorecards.
-   [ ] Team and player profiles.
-   [ ] Statistics and results.
-   [ ] Verify browsing works without spectator login.

**Exit criteria:** A spectator can follow public tournament information
without creating an account.

### Milestone 4 --- Identity and administration

-   [ ] Secure admin authentication.
-   [ ] Super Admin access.
-   [ ] Tournament Admin assignments.
-   [ ] Per-tournament permission enforcement.
-   [ ] Super Admin dashboard.
-   [ ] Tournament Admin dashboard.
-   [ ] Profile and account management where specified.

**Exit criteria:** Each administrator can only perform authorized
actions in the correct scope.

### Milestone 5 --- Tournament operations

-   [ ] Tournament create/edit/publish/archive.
-   [ ] Team and player management.
-   [ ] Group and stage management.
-   [ ] Manual qualification.
-   [ ] Fixture creation and editing.
-   [ ] Match configuration.
-   [ ] Toss and match setup.

**Exit criteria:** An authorized administrator can prepare a tournament
and schedule a match.

### Milestone 6 --- Scoring and results

-   [ ] Implement the authoritative scoring engine.
-   [ ] Validate legal and illegal delivery handling.
-   [ ] Support runs, extras, and wickets.
-   [ ] Support over and innings progression.
-   [ ] Implement commentary.
-   [ ] Implement voice-to-text workflow.
-   [ ] Implement delivery corrections and recalculation.
-   [ ] Generate scorecards.
-   [ ] Finalize results and update statistics.
-   [ ] Test tied matches and Super Over workflow.

**Exit criteria:** A match can be operated from setup through final
result with consistent scorecards and statistics.

### Milestone 7 --- Live services

-   [ ] Real-time score updates.
-   [ ] Notification events and delivery.
-   [ ] Live broadcast integration.
-   [ ] Replay recording and playback.
-   [ ] Failure, reconnect, and retry handling.

**Exit criteria:** Connected spectators can receive live updates and use
configured media/notification services.

### Milestone 8 --- Quality and release

-   [ ] Functional testing.
-   [ ] Integration testing.
-   [ ] End-to-end role journeys.
-   [ ] Security and permission testing.
-   [ ] Performance and reliability checks.
-   [ ] Backup and recovery plan.
-   [ ] Production configuration and secrets.
-   [ ] Release build and deployment checklist.

**Exit criteria:** The release candidate passes the agreed acceptance
criteria.

## 6. Known dependencies and unresolved decisions

Keep this list current. Do not treat an unresolved item as implemented.

  -----------------------------------------------------------------------
  Dependency / decision   Status                  Owner / next action
  ----------------------- ----------------------- -----------------------
  Confirm app framework   Open                    Inspect project files
  and language                                    

  Confirm backend and     Open                    Inspect project files
  database                                        

  Confirm admin           Open                    Identify or select
  authentication                                  provider

  Confirm real-time       Open                    Inspect or select
  update mechanism                                provider

  Confirm media storage   Open                    Select based on
                                                  requirements

  Select live streaming   Open                    Evaluate provider
  and replay service                              options

  Select push             Open                    Confirm platform
  notification service                            support

  Confirm voice           Open                    Verify Bangla and
  recognition approach                            English support

  Define detailed         Open                    Specify and test
  cricket-rule edge cases                         scoring rules

  Decide offline scoring  Deferred / unconfirmed  Product owner decision
  scope                                           
  -----------------------------------------------------------------------

## 7. Bug and issue log

Record reproducible issues. Include steps, expected behavior, actual
behavior, severity, and the affected build or commit.

  --------------------------------------------------------------------------------
  ID         Issue      Severity   Reproduction   Expected   Actual     Status
                                   steps                                
  ---------- ---------- ---------- -------------- ---------- ---------- ----------
  BUG-001    Add issue  TBD                                             Open
             here                                                       

  --------------------------------------------------------------------------------

## 8. Change log

  -----------------------------------------------------------------------
  Date              Change            Reason            Approved by
  ----------------- ----------------- ----------------- -----------------
  2026-12-25        Created initial   Establish         Product owner
                    progress tracker  implementation    
                                      tracking          

  -----------------------------------------------------------------------

## 9. Completion evidence

For each feature marked **Complete**, record at least: - Relevant
screen, module, API, or code location. - Test performed. - Test
result. - Build/version or commit reference, where available. - Known
limitations.

Do not mark a feature complete solely because: - A screen appears in the
app. - A button is visible. - Static sample data is displayed. - An AI
assistant claims implementation is complete. - A design exists in Google
Stitch.

## 10. AI development instructions

When asked to implement or update PCL:

1.  Read `SOURCE_OF_TRUTH.md` for product requirements.
2.  Read `TECHNICAL_ARCHITECTURE.md` for verified architecture and open
    decisions.
3.  Read this file to understand current implementation status.
4.  Inspect the actual code before claiming a feature exists.
5.  Update this tracker after implementation and testing.
6.  Never mark work complete without evidence.
7.  Record blockers and unresolved decisions explicitly.
8.  Keep this file concise, factual, and current.

**Current overall status:** Not yet assessed. Core technology choices are approved, but their implementation must still be verified. Inspect the imported
Google AI Studio project before assigning completion percentages or
declaring milestones complete.


## 11. Approved technology decisions

The product owner has approved this core stack:

| Layer | Approved choice | Implementation status |
|---|---|---|
| Mobile apps | Flutter / Dart | Not yet verified |
| Backend API | NestJS / Node.js / TypeScript | Not yet verified |
| Database | PostgreSQL | Not yet verified |
| Real-time communication | WebSockets | Not yet verified |

These choices are architecture decisions, not implementation-completion claims. Keep feature statuses unchanged until the actual project is inspected and tested.

### Remaining technology selections

- ORM/data-access library and PostgreSQL migration strategy.
- NestJS authentication and authorization implementation.
- NestJS WebSocket adapter/library and real-time deployment configuration.
- Hosting/deployment environment.
- File/media storage, live streaming/replay, and push-notification providers.
- Logging, monitoring, and test tooling.

### Change log

| Date | Change | Reason |
|---|---|---|
| 2026-12-25 | Recorded approved stack: Flutter/Dart + NestJS/Node.js/TypeScript + PostgreSQL + WebSockets. | Product-owner technology decision. |

