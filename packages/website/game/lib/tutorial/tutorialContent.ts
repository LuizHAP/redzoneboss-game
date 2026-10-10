/**
 * Tutorial Content Definitions
 *
 * Defines all tutorial steps, content, and metadata for the onboarding system.
 * Each tutorial step includes an ID, title, description, target element selector,
 * and optional action configuration.
 */

import { gamePaths } from '@game/navigation/gamePaths';

/**
 * Action types that can be triggered during tutorial steps
 */
export type TutorialActionType = 'navigate' | 'click' | 'highlight' | 'wait';

/**
 * Configuration for tutorial step actions
 */
export interface TutorialAction {
  type: TutorialActionType;
  target?: string;
  url?: string;
  delay?: number;
}

/**
 * Tutorial step definition
 */
export interface TutorialStep {
  id: string;
  title: string;
  description: string;
  targetSelector?: string;
  action?: TutorialAction;
  placement?: 'top' | 'bottom' | 'left' | 'right' | 'center';
  showProgress?: boolean;
}

/**
 * Tutorial topic configuration
 */
export interface TutorialTopic {
  id: string;
  title: string;
  description: string;
  steps: TutorialStep[];
}

/**
 * FRANCHISE SELECTION TUTORIAL
 * Guides users through selecting their team
 */
const franchiseSelectionSteps: TutorialStep[] = [
  {
    id: 'franchise-welcome',
    title: 'Welcome to EndZone Simulator!',
    description:
      "Let's get started by choosing your franchise. You'll manage this team throughout your career, so choose wisely!",
    placement: 'center',
    showProgress: true,
  },
  {
    id: 'franchise-filters',
    title: 'Browse Teams',
    description:
      'Use these filters to search for teams by name, conference (AFC/NFC), or division. Teams are organized by conference and division.',
    targetSelector: '[data-tutorial-target="franchise-filters"]',
    placement: 'bottom',
    showProgress: true,
  },
  {
    id: 'franchise-conference',
    title: 'Conference Overview',
    description:
      'The NFL has two conferences: AFC (American Football Conference) and NFC (National Football Conference). Each conference has 16 teams.',
    targetSelector: '[data-tutorial-target="conference-section"]',
    placement: 'top',
    showProgress: true,
  },
  {
    id: 'franchise-division',
    title: 'Division Structure',
    description:
      'Each conference is divided into four divisions: North, South, East, and West. Teams in your division are your main rivals!',
    targetSelector: '[data-tutorial-target="division-section"]',
    placement: 'top',
    showProgress: true,
  },
  {
    id: 'franchise-team-card',
    title: 'Team Cards',
    description:
      'Click on any team card to view detailed information including their stadium, roster, and team colors. Pick a team that speaks to you!',
    targetSelector: '[data-tutorial-target="team-card"]',
    placement: 'bottom',
    showProgress: true,
  },
  {
    id: 'franchise-team-details',
    title: 'Team Details',
    description:
      'This modal shows you everything about the team: stadium information, roster preview, and team statistics. When you\'re ready, click "Select Team" to begin your journey.',
    targetSelector: '[data-tutorial-target="team-details-modal"]',
    placement: 'center',
    showProgress: true,
  },
  {
    id: 'franchise-selection-complete',
    title: 'Team Selected!',
    description:
      "Great choice! You're now the head coach and general manager of your franchise. Let's head to the dashboard to see your team.",
    placement: 'center',
    action: {
      type: 'navigate',
      url: gamePaths.dashboard,
      delay: 2000,
    },
    showProgress: true,
  },
];

/**
 * ROSTER MANAGEMENT TUTORIAL
 * Teaches users how to manage their team roster
 */
const rosterManagementSteps: TutorialStep[] = [
  {
    id: 'roster-welcome',
    title: 'Managing Your Roster',
    description:
      'Your roster is the heart of your franchise. Here you can view all your players, manage their status, and build your championship team.',
    placement: 'center',
    showProgress: true,
  },
  {
    id: 'roster-overview-cards',
    title: 'Roster Overview',
    description:
      'These cards show your roster breakdown: Active roster (53 max), Inactive players, Injured Reserve (IR), and Practice Squad (16 max). Managing these limits is crucial!',
    targetSelector: '[data-tutorial-target="roster-overview"]',
    placement: 'bottom',
    showProgress: true,
  },
  {
    id: 'roster-status-tabs',
    title: 'Status Categories',
    description:
      'Use these tabs to filter players by status. Active players are game-ready, while IR and Practice Squad have special rules. Click a tab to see those players.',
    targetSelector: '[data-tutorial-target="roster-status-tabs"]',
    placement: 'bottom',
    showProgress: true,
  },
  {
    id: 'roster-filters',
    title: 'Filter and Sort',
    description:
      'Search for specific players, filter by position group (Offense, Defense, Special Teams), and sort by rating, salary, age, or experience.',
    targetSelector: '[data-tutorial-target="roster-filters"]',
    placement: 'bottom',
    showProgress: true,
  },
  {
    id: 'roster-position-groups',
    title: 'Position Groups',
    description:
      'Players are organized by position. Key positions: QB (Quarterback), RB (Running Back), WR (Wide Receiver), TE (Tight End) on offense; DL, LB, DB on defense.',
    targetSelector: '[data-tutorial-target="position-group"]',
    placement: 'top',
    showProgress: true,
  },
  {
    id: 'roster-player-cards',
    title: 'Player Cards',
    description:
      'Each card shows key player info: name, position, number, overall rating (OVR), age, salary, and contract length. Higher ratings mean better performance!',
    targetSelector: '[data-tutorial-target="player-card"]',
    placement: 'top',
    showProgress: true,
  },
  {
    id: 'roster-player-details',
    title: 'Player Details',
    description:
      'Click any player to see detailed stats, attributes, and contract information. You can also change their status (Active, Inactive, IR, Practice Squad) here.',
    targetSelector: '[data-tutorial-target="player-details-modal"]',
    placement: 'center',
    showProgress: true,
  },
  {
    id: 'roster-salary-cap',
    title: 'Salary Cap Management',
    description:
      'Every team has a salary cap limit. Monitor your spending carefully - going over the cap means penalties! Find this on the Dashboard.',
    placement: 'center',
    showProgress: true,
  },
  {
    id: 'roster-complete',
    title: 'Roster Management Mastered!',
    description:
      'You now know how to manage your roster effectively. Remember: balance talent with cap space, and keep your best players active!',
    placement: 'center',
    showProgress: true,
  },
];

/**
 * GAME SIMULATION TUTORIAL
 * Explains how games work and how to play them
 */
const gameSimulationSteps: TutorialStep[] = [
  {
    id: 'game-welcome',
    title: 'Game Time!',
    description:
      "It's time to hit the field! Learn how to watch and interact with game simulations to lead your team to victory.",
    placement: 'center',
    showProgress: true,
  },
  {
    id: 'game-schedule-access',
    title: 'Accessing Games',
    description:
      'View your schedule from the Dashboard or Schedule page. Click "Play Next Game" to start the next scheduled game, or browse the full season schedule.',
    targetSelector: '[data-tutorial-target="quick-actions"]',
    placement: 'bottom',
    showProgress: true,
  },
  {
    id: 'game-schedule-view',
    title: 'Your Season Schedule',
    description:
      'The schedule shows all 17 regular season games. Green indicates wins, red shows losses, and gray means unplayed. Plan ahead and track your progress!',
    targetSelector: '[data-tutorial-target="schedule-view"]',
    placement: 'top',
    showProgress: true,
  },
  {
    id: 'game-broadcast-ui',
    title: 'Live Game Broadcast',
    description:
      'Watch the game unfold in real-time with our broadcast-style interface. See scores, play-by-play action, and key statistics as they happen.',
    targetSelector: '[data-tutorial-target="game-broadcast"]',
    placement: 'top',
    showProgress: true,
  },
  {
    id: 'game-scoreboard',
    title: 'Scoreboard',
    description:
      'Track the score, current quarter, time remaining, and possession. The team with the ball is highlighted, and timeouts are shown for both teams.',
    targetSelector: '[data-tutorial-target="game-scoreboard"]',
    placement: 'bottom',
    showProgress: true,
  },
  {
    id: 'game-play-by-play',
    title: 'Play-by-Play Feed',
    description:
      'Every play is narrated here: runs, passes, penalties, turnovers, and scores. Big plays are highlighted with special formatting!',
    targetSelector: '[data-tutorial-target="play-by-play"]',
    placement: 'left',
    showProgress: true,
  },
  {
    id: 'game-field-position',
    title: 'Field Position',
    description:
      'The field visualization shows where the ball is, down and distance, and drive progress. Watch as your team marches down the field!',
    targetSelector: '[data-tutorial-target="field-position"]',
    placement: 'top',
    showProgress: true,
  },
  {
    id: 'game-stats',
    title: 'Game Statistics',
    description:
      'View detailed stats for both teams: total yards, passing/rushing yards, turnovers, time of possession, and more. Stats update live during the game.',
    targetSelector: '[data-tutorial-target="game-stats"]',
    placement: 'top',
    showProgress: true,
  },
  {
    id: 'game-simulation-speed',
    title: 'Simulation Controls',
    description:
      'Control the pace: pause to analyze, fast-forward through plays, or watch at normal speed. You can also skip to the final result if desired.',
    targetSelector: '[data-tutorial-target="simulation-controls"]',
    placement: 'top',
    showProgress: true,
  },
  {
    id: 'game-complete',
    title: 'Game Over',
    description:
      "After the game, you'll see final stats and the result is recorded. Wins and losses affect your playoff chances - every game matters!",
    placement: 'center',
    showProgress: true,
  },
];

/**
 * SEASON PROGRESSION TUTORIAL
 * Guides users through season structure and playoff system
 */
const seasonProgressionSteps: TutorialStep[] = [
  {
    id: 'season-welcome',
    title: 'Your Season Journey',
    description:
      'Understand how the season works, from Week 1 through the playoffs and Super Bowl. Your goal: championship glory!',
    placement: 'center',
    showProgress: true,
  },
  {
    id: 'season-structure',
    title: 'Season Structure',
    description:
      'An NFL season has 17 regular season games, followed by playoffs. Play one game at a time or simulate multiple weeks at once.',
    targetSelector: '[data-tutorial-target="season-progress"]',
    placement: 'bottom',
    showProgress: true,
  },
  {
    id: 'season-current-week',
    title: 'Current Week',
    description:
      "This shows which week you're in and your current record (Wins-Losses-Ties). Keep track of your progress throughout the season.",
    targetSelector: '[data-tutorial-target="current-week"]',
    placement: 'bottom',
    showProgress: true,
  },
  {
    id: 'season-standings',
    title: 'Division Standings',
    description:
      'Check the standings to see how you rank in your division and conference. Division winners get automatic playoff spots!',
    targetSelector: '[data-tutorial-target="standings"]',
    placement: 'top',
    showProgress: true,
  },
  {
    id: 'season-playoff-picture',
    title: 'Playoff Picture',
    description:
      'The top 7 teams from each conference make the playoffs: 4 division winners plus 3 wild cards. Track your playoff odds as the season progresses.',
    targetSelector: '[data-tutorial-target="playoff-picture"]',
    placement: 'top',
    showProgress: true,
  },
  {
    id: 'season-team-stats',
    title: 'Season Statistics',
    description:
      'View your season stats: points scored/allowed, total yards, turnover differential. These metrics show how your team is performing.',
    targetSelector: '[data-tutorial-target="team-stats"]',
    placement: 'bottom',
    showProgress: true,
  },
  {
    id: 'season-week-actions',
    title: 'Week Navigation',
    description:
      'Advance to the next week after completing your game. Other games simulate automatically, updating standings and stats.',
    targetSelector: '[data-tutorial-target="week-actions"]',
    placement: 'bottom',
    showProgress: true,
  },
  {
    id: 'season-playoffs',
    title: 'Playoff Time!',
    description:
      'Make the playoffs? Congratulations! The playoff bracket shows Wild Card, Divisional, Conference Championship, and Super Bowl rounds.',
    targetSelector: '[data-tutorial-target="playoff-bracket"]',
    placement: 'top',
    showProgress: true,
  },
  {
    id: 'season-playoff-format',
    title: 'Playoff Format',
    description:
      'Single elimination: lose once and your season is over. Seeds 1-4 are division winners, 5-7 are wild cards. #1 seed gets a first-round bye!',
    targetSelector: '[data-tutorial-target="playoff-format"]',
    placement: 'bottom',
    showProgress: true,
  },
  {
    id: 'season-championship',
    title: 'Road to the Super Bowl',
    description:
      "Win three playoff games (or two if you're the #1 seed) to reach the Super Bowl. Win the championship to cement your legacy!",
    placement: 'center',
    showProgress: true,
  },
  {
    id: 'season-offseason',
    title: 'Offseason & Next Season',
    description:
      'After the season ends, prepare for the next year: draft new players, sign free agents, and build your roster for another championship run.',
    placement: 'center',
    showProgress: true,
  },
];

/**
 * All tutorial topics
 */
export const tutorialTopics: TutorialTopic[] = [
  {
    id: 'franchise-selection',
    title: 'Franchise Selection',
    description: 'Learn how to choose and manage your team',
    steps: franchiseSelectionSteps,
  },
  {
    id: 'roster-management',
    title: 'Roster Management',
    description: 'Master player management and roster building',
    steps: rosterManagementSteps,
  },
  {
    id: 'game-simulation',
    title: 'Game Simulation',
    description: 'Understand how to play and watch games',
    steps: gameSimulationSteps,
  },
  {
    id: 'season-progression',
    title: 'Season Progression',
    description: 'Navigate through the season and playoffs',
    steps: seasonProgressionSteps,
  },
];

/**
 * Get a specific tutorial topic by ID
 */
export function getTutorialTopic(topicId: string): TutorialTopic | undefined {
  return tutorialTopics.find((topic) => topic.id === topicId);
}

/**
 * Get a specific tutorial step by topic and step ID
 */
export function getTutorialStep(topicId: string, stepId: string): TutorialStep | undefined {
  const topic = getTutorialTopic(topicId);
  return topic?.steps.find((step) => step.id === stepId);
}

/**
 * Get all steps across all topics in a flat array
 */
export function getAllTutorialSteps(): TutorialStep[] {
  return tutorialTopics.flatMap((topic) => topic.steps);
}

/**
 * Get the total number of steps in a topic
 */
export function getTopicStepCount(topicId: string): number {
  const topic = getTutorialTopic(topicId);
  return topic?.steps.length ?? 0;
}

/**
 * Get the step index within a topic
 */
export function getStepIndex(topicId: string, stepId: string): number {
  const topic = getTutorialTopic(topicId);
  if (!topic) return -1;
  return topic.steps.findIndex((step) => step.id === stepId);
}

/**
 * Get the next step in a topic
 */
export function getNextStep(topicId: string, currentStepId: string): TutorialStep | undefined {
  const topic = getTutorialTopic(topicId);
  if (!topic) return undefined;

  const currentIndex = getStepIndex(topicId, currentStepId);
  if (currentIndex === -1 || currentIndex === topic.steps.length - 1) {
    return undefined;
  }

  return topic.steps[currentIndex + 1];
}

/**
 * Get the previous step in a topic
 */
export function getPreviousStep(topicId: string, currentStepId: string): TutorialStep | undefined {
  const topic = getTutorialTopic(topicId);
  if (!topic) return undefined;

  const currentIndex = getStepIndex(topicId, currentStepId);
  if (currentIndex <= 0) {
    return undefined;
  }

  return topic.steps[currentIndex - 1];
}

/**
 * Check if a step is the first in its topic
 */
export function isFirstStep(topicId: string, stepId: string): boolean {
  return getStepIndex(topicId, stepId) === 0;
}

/**
 * Check if a step is the last in its topic
 */
export function isLastStep(topicId: string, stepId: string): boolean {
  const topic = getTutorialTopic(topicId);
  if (!topic) return false;
  return getStepIndex(topicId, stepId) === topic.steps.length - 1;
}

/**
 * Default tutorial configuration
 */
export const TUTORIAL_CONFIG = {
  // Default tutorial to start with
  defaultTopicId: 'franchise-selection',

  // Whether to auto-advance to next topic
  autoAdvanceTopics: false,

  // Delay before auto-navigation (if action specified)
  navigationDelay: 2000,

  // Animation durations
  overlayFadeMs: 300,
  spotlightTransitionMs: 500,
  tooltipSlideMs: 250,

  // Spotlight styling
  spotlightBorderRadius: 8,
  spotlightPadding: 8,

  // Tooltip positioning
  tooltipOffset: 16,
  tooltipMaxWidth: 400,
} as const;
