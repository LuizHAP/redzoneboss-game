/**
 * QuickStartGuide Component
 *
 * Comprehensive guide component with sections covering all game basics:
 * getting started, franchise management, roster tips, simulation, and season flow.
 * Uses tabbed interface for easy navigation between topics.
 */

import {
  BookOpen,
  Users,
  PlayCircle,
  Trophy,
  ChevronRight,
  Shield,
  Target,
  TrendingUp,
  Calendar,
  Award,
  DollarSign,
  Activity,
} from 'lucide-react';
import * as React from 'react';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@game/components/ui/card/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@game/components/ui/tabs/tabs';
import { cn } from '@game/lib/utils';

/**
 * Props for QuickStartGuide component
 */
export interface QuickStartGuideProps {
  /** Optional CSS class name */
  className?: string;
  /** Default tab to show (defaults to 'getting-started') */
  defaultTab?: string;
}

/**
 * Section component for consistent formatting
 */
interface GuideSectionProps {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
  className?: string;
}

const GuideSection: React.FC<GuideSectionProps> = ({ icon, title, children, className }) => (
  <div className={cn('mb-6', className)}>
    <div className="flex items-center gap-2 mb-3">
      <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary/10 text-primary">
        {icon}
      </div>
      <h3 className="text-lg font-semibold">{title}</h3>
    </div>
    <div className="ml-10 space-y-3 text-sm text-muted-foreground leading-relaxed">{children}</div>
  </div>
);

/**
 * Tip component for highlighting important information
 */
interface TipProps {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning';
}

const Tip: React.FC<TipProps> = ({ children, variant = 'default' }) => {
  const variantStyles = {
    default: 'bg-muted border-muted-foreground/20',
    success: 'bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800',
    warning: 'bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800',
  };

  return (
    <div className={cn('p-3 rounded-lg border', variantStyles[variant])}>
      <div className="flex items-start gap-2">
        <Target className="h-4 w-4 mt-0.5 shrink-0" />
        <div className="text-sm">{children}</div>
      </div>
    </div>
  );
};

/**
 * List item component
 */
interface ListItemProps {
  children: React.ReactNode;
}

const ListItem: React.FC<ListItemProps> = ({ children }) => (
  <div className="flex items-start gap-2">
    <ChevronRight className="h-4 w-4 mt-0.5 shrink-0 text-primary" />
    <div>{children}</div>
  </div>
);

/**
 * QuickStartGuide Component
 *
 * Displays comprehensive help content organized into tabbed sections.
 * Each section covers a different aspect of the game with clear,
 * scannable content and helpful tips.
 */
export const QuickStartGuide: React.FC<QuickStartGuideProps> = ({
  className,
  defaultTab = 'getting-started',
}) => {
  return (
    <div className={cn('w-full max-w-4xl mx-auto', className)}>
      <Tabs defaultValue={defaultTab} className="w-full">
        {/* Tab Navigation */}
        <TabsList className="grid w-full grid-cols-4 mb-6">
          <TabsTrigger value="getting-started" className="flex items-center gap-1.5">
            <BookOpen className="h-4 w-4" />
            <span className="hidden sm:inline">Getting Started</span>
            <span className="sm:hidden">Start</span>
          </TabsTrigger>
          <TabsTrigger value="roster" className="flex items-center gap-1.5">
            <Users className="h-4 w-4" />
            <span className="hidden sm:inline">Roster</span>
            <span className="sm:hidden">Roster</span>
          </TabsTrigger>
          <TabsTrigger value="games" className="flex items-center gap-1.5">
            <PlayCircle className="h-4 w-4" />
            <span className="hidden sm:inline">Games</span>
            <span className="sm:hidden">Games</span>
          </TabsTrigger>
          <TabsTrigger value="season" className="flex items-center gap-1.5">
            <Trophy className="h-4 w-4" />
            <span className="hidden sm:inline">Season</span>
            <span className="sm:hidden">Season</span>
          </TabsTrigger>
        </TabsList>

        {/* Getting Started Tab */}
        <TabsContent value="getting-started">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-5 w-5" />
                Getting Started
              </CardTitle>
              <CardDescription>
                Welcome to Redzone Boss! Learn the basics of managing your franchise.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <GuideSection icon={<Shield className="h-5 w-5" />} title="Choosing Your Franchise">
                <p>
                  Your first decision is selecting which NFL team to manage. This choice sets the
                  foundation for your entire career.
                </p>
                <div className="space-y-2 mt-3">
                  <ListItem>
                    <strong>Browse Teams:</strong> Teams are organized by conference (AFC/NFC) and
                    division (North, South, East, West)
                  </ListItem>
                  <ListItem>
                    <strong>View Details:</strong> Click any team card to see their stadium, roster
                    preview, and team colors
                  </ListItem>
                  <ListItem>
                    <strong>Consider Carefully:</strong> Look at the team's current roster strength
                    and salary cap situation
                  </ListItem>
                </div>
                <Tip variant="success">
                  <strong>Tip:</strong> New to football? Choose a team with a strong roster (higher
                  overall ratings) to make your first season easier.
                </Tip>
              </GuideSection>

              <GuideSection icon={<Target className="h-5 w-5" />} title="Understanding Your Role">
                <p>
                  As the franchise manager, you're responsible for all aspects of team operations:
                </p>
                <div className="space-y-2 mt-3">
                  <ListItem>
                    <strong>Roster Management:</strong> Build and maintain a competitive 53-man
                    roster
                  </ListItem>
                  <ListItem>
                    <strong>Salary Cap:</strong> Manage finances and stay under the salary cap limit
                  </ListItem>
                  <ListItem>
                    <strong>Game Strategy:</strong> Watch games and make strategic decisions
                  </ListItem>
                  <ListItem>
                    <strong>Season Planning:</strong> Navigate through 17 games and chase the
                    playoffs
                  </ListItem>
                </div>
              </GuideSection>

              <GuideSection
                icon={<Activity className="h-5 w-5" />}
                title="Navigating the Dashboard"
              >
                <p>The Dashboard is your home base, showing key information at a glance:</p>
                <div className="space-y-2 mt-3">
                  <ListItem>
                    <strong>Quick Actions:</strong> Access important features like playing games or
                    managing your roster
                  </ListItem>
                  <ListItem>
                    <strong>Season Progress:</strong> Track your wins, losses, and current week
                  </ListItem>
                  <ListItem>
                    <strong>Salary Cap Status:</strong> Monitor your team's financial health
                  </ListItem>
                  <ListItem>
                    <strong>Roster Summary:</strong> See position breakdowns and depth chart status
                  </ListItem>
                </div>
                <Tip>
                  <strong>Pro Tip:</strong> Check the Dashboard regularly to stay on top of your
                  team's status and upcoming games.
                </Tip>
              </GuideSection>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Roster Management Tab */}
        <TabsContent value="roster">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Roster Management
              </CardTitle>
              <CardDescription>
                Master the art of building and maintaining a championship roster.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <GuideSection
                icon={<Users className="h-5 w-5" />}
                title="Understanding Roster Limits"
              >
                <p>NFL teams must manage several roster categories with strict limits:</p>
                <div className="space-y-2 mt-3">
                  <ListItem>
                    <strong>Active Roster (53 max):</strong> Players eligible to play in games
                  </ListItem>
                  <ListItem>
                    <strong>Inactive:</strong> Healthy players not on the active roster
                  </ListItem>
                  <ListItem>
                    <strong>Injured Reserve (IR):</strong> Injured players out for extended time
                  </ListItem>
                  <ListItem>
                    <strong>Practice Squad (16 max):</strong> Developmental players not yet
                    game-ready
                  </ListItem>
                </div>
                <Tip variant="warning">
                  <strong>Important:</strong> You must have exactly 53 active players to play games.
                  Going over this limit will require roster cuts.
                </Tip>
              </GuideSection>

              <GuideSection icon={<Award className="h-5 w-5" />} title="Player Ratings">
                <p>Understanding player ratings helps you build a competitive team:</p>
                <div className="space-y-2 mt-3">
                  <ListItem>
                    <strong>Overall (OVR):</strong> Combined rating of all player attributes (0-99
                    scale)
                  </ListItem>
                  <ListItem>
                    <strong>Position Groups:</strong> QB, RB, WR, TE (Offense); DL, LB, DB
                    (Defense); K, P (Special Teams)
                  </ListItem>
                  <ListItem>
                    <strong>Key Positions:</strong> Quarterback (QB) is the most important position,
                    followed by pass rushers and cornerbacks
                  </ListItem>
                </div>
                <Tip variant="success">
                  <strong>Strategy:</strong> Prioritize elite talent at QB, edge rusher (DE/OLB),
                  and cornerback. These positions have the biggest impact on wins.
                </Tip>
              </GuideSection>

              <GuideSection icon={<DollarSign className="h-5 w-5" />} title="Salary Cap Basics">
                <p>Every team operates under a salary cap that limits total spending:</p>
                <div className="space-y-2 mt-3">
                  <ListItem>
                    <strong>Cap Space:</strong> The difference between the salary cap and your total
                    player salaries
                  </ListItem>
                  <ListItem>
                    <strong>Managing Contracts:</strong> Higher-rated players command larger
                    salaries
                  </ListItem>
                  <ListItem>
                    <strong>Balance Required:</strong> Build a competitive roster while staying
                    under the cap
                  </ListItem>
                </div>
                <Tip variant="warning">
                  <strong>Warning:</strong> Going over the salary cap results in penalties and
                  forces you to cut or trade expensive players.
                </Tip>
              </GuideSection>

              <GuideSection
                icon={<TrendingUp className="h-5 w-5" />}
                title="Building a Winning Roster"
              >
                <p>Tips for constructing a championship-caliber team:</p>
                <div className="space-y-2 mt-3">
                  <ListItem>
                    <strong>Depth Matters:</strong> Injuries happen! Have quality backups at key
                    positions
                  </ListItem>
                  <ListItem>
                    <strong>Age vs. Experience:</strong> Balance veteran leadership with young
                    talent
                  </ListItem>
                  <ListItem>
                    <strong>Position Needs:</strong> Identify weaknesses and prioritize upgrades
                  </ListItem>
                  <ListItem>
                    <strong>Chemistry:</strong> Sometimes a balanced team beats a star-heavy one
                  </ListItem>
                </div>
              </GuideSection>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Game Simulation Tab */}
        <TabsContent value="games">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <PlayCircle className="h-5 w-5" />
                Game Simulation
              </CardTitle>
              <CardDescription>
                Learn how to watch games, track stats, and understand the action.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <GuideSection icon={<Calendar className="h-5 w-5" />} title="Accessing Your Schedule">
                <p>View and manage your team's games throughout the season:</p>
                <div className="space-y-2 mt-3">
                  <ListItem>
                    <strong>Schedule Page:</strong> See all 17 regular season games with dates and
                    opponents
                  </ListItem>
                  <ListItem>
                    <strong>Play Next Game:</strong> Use the Dashboard quick action to jump to your
                    next game
                  </ListItem>
                  <ListItem>
                    <strong>Game Status:</strong> Upcoming (gray), Won (green), Lost (red)
                  </ListItem>
                </div>
              </GuideSection>

              <GuideSection icon={<PlayCircle className="h-5 w-5" />} title="The Game Broadcast">
                <p>Watch games unfold with a broadcast-style presentation:</p>
                <div className="space-y-2 mt-3">
                  <ListItem>
                    <strong>Scoreboard:</strong> Shows score, quarter, time, and possession
                  </ListItem>
                  <ListItem>
                    <strong>Play-by-Play:</strong> Live narration of every play, penalty, and score
                  </ListItem>
                  <ListItem>
                    <strong>Field Position:</strong> Visual representation of where the ball is and
                    down/distance
                  </ListItem>
                  <ListItem>
                    <strong>Game Stats:</strong> Real-time statistics for both teams (yards,
                    turnovers, etc.)
                  </ListItem>
                </div>
                <Tip>
                  <strong>Viewing Tip:</strong> Pay attention to the play-by-play feed to understand
                  how your team is performing and identify strengths/weaknesses.
                </Tip>
              </GuideSection>

              <GuideSection icon={<Activity className="h-5 w-5" />} title="Simulation Controls">
                <p>Control how you watch the game:</p>
                <div className="space-y-2 mt-3">
                  <ListItem>
                    <strong>Normal Speed:</strong> Watch every play in real-time
                  </ListItem>
                  <ListItem>
                    <strong>Fast Forward:</strong> Speed through plays to get to the result faster
                  </ListItem>
                  <ListItem>
                    <strong>Pause:</strong> Stop the simulation to analyze stats or strategy
                  </ListItem>
                  <ListItem>
                    <strong>Skip to End:</strong> Jump straight to the final result
                  </ListItem>
                </div>
              </GuideSection>

              <GuideSection
                icon={<TrendingUp className="h-5 w-5" />}
                title="Understanding Game Stats"
              >
                <p>Key statistics that determine game outcomes:</p>
                <div className="space-y-2 mt-3">
                  <ListItem>
                    <strong>Total Yards:</strong> Combined passing and rushing yards gained
                  </ListItem>
                  <ListItem>
                    <strong>Turnovers:</strong> Interceptions and fumbles lost (fewer is better!)
                  </ListItem>
                  <ListItem>
                    <strong>Time of Possession:</strong> How long your offense controls the ball
                  </ListItem>
                  <ListItem>
                    <strong>Third Down %:</strong> Conversion rate on third downs (crucial for
                    sustaining drives)
                  </ListItem>
                </div>
                <Tip variant="success">
                  <strong>Strategy:</strong> Winning the turnover battle is often the key to
                  victory. Protect the ball on offense and create turnovers on defense!
                </Tip>
              </GuideSection>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Season Progression Tab */}
        <TabsContent value="season">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="h-5 w-5" />
                Season & Playoffs
              </CardTitle>
              <CardDescription>
                Navigate the regular season, make the playoffs, and chase the championship.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <GuideSection icon={<Calendar className="h-5 w-5" />} title="Season Structure">
                <p>Understanding the NFL season format:</p>
                <div className="space-y-2 mt-3">
                  <ListItem>
                    <strong>17 Regular Season Games:</strong> Play one game per week over 18 weeks
                    (one bye week)
                  </ListItem>
                  <ListItem>
                    <strong>Division Games:</strong> Face each division rival twice (6 games total)
                  </ListItem>
                  <ListItem>
                    <strong>Conference Games:</strong> Most games are within your conference
                  </ListItem>
                  <ListItem>
                    <strong>Weekly Progression:</strong> Advance week by week or simulate multiple
                    weeks
                  </ListItem>
                </div>
              </GuideSection>

              <GuideSection
                icon={<TrendingUp className="h-5 w-5" />}
                title="Standings & Playoff Race"
              >
                <p>Track your position and playoff chances:</p>
                <div className="space-y-2 mt-3">
                  <ListItem>
                    <strong>Division Standings:</strong> Your ranking within your 4-team division
                  </ListItem>
                  <ListItem>
                    <strong>Conference Standings:</strong> Your position among all 16 conference
                    teams
                  </ListItem>
                  <ListItem>
                    <strong>Playoff Spots:</strong> Top 7 teams from each conference make the
                    playoffs
                  </ListItem>
                  <ListItem>
                    <strong>Tiebreakers:</strong> Head-to-head record, division record, and other
                    factors
                  </ListItem>
                </div>
                <Tip variant="success">
                  <strong>Goal:</strong> Win your division to guarantee a playoff spot and
                  home-field advantage for at least one game!
                </Tip>
              </GuideSection>

              <GuideSection icon={<Trophy className="h-5 w-5" />} title="Playoff Format">
                <p>The road to the Super Bowl:</p>
                <div className="space-y-2 mt-3">
                  <ListItem>
                    <strong>7 Teams Per Conference:</strong> Seeds 1-4 are division winners, 5-7 are
                    wild cards
                  </ListItem>
                  <ListItem>
                    <strong>#1 Seed Bye:</strong> The top seed gets a first-round bye (automatic
                    advancement)
                  </ListItem>
                  <ListItem>
                    <strong>Single Elimination:</strong> Lose one game and your season is over
                  </ListItem>
                  <ListItem>
                    <strong>Home Field Advantage:</strong> Higher seeds host playoff games
                  </ListItem>
                </div>
                <Tip>
                  <strong>Playoff Rounds:</strong> Wild Card → Divisional → Conference Championship
                  → Super Bowl
                </Tip>
              </GuideSection>

              <GuideSection icon={<Award className="h-5 w-5" />} title="Championship Glory">
                <p>Winning it all:</p>
                <div className="space-y-2 mt-3">
                  <ListItem>
                    <strong>Super Bowl:</strong> The ultimate goal - championship game between AFC
                    and NFC winners
                  </ListItem>
                  <ListItem>
                    <strong>Legacy Building:</strong> Multiple championships cement your place in
                    history
                  </ListItem>
                  <ListItem>
                    <strong>Offseason Planning:</strong> After the season, prepare for next year's
                    run
                  </ListItem>
                </div>
                <Tip variant="success">
                  <strong>Remember:</strong> Every season is a new opportunity. Learn from losses,
                  build on successes, and keep chasing that championship!
                </Tip>
              </GuideSection>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default QuickStartGuide;
