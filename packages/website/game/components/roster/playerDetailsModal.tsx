import {
  User,
  DollarSign,
  Calendar,
  Star,
  Activity,
  AlertCircle,
  GraduationCap,
  Ruler,
  Scale,
  Clock,
  FileText,
  Play,
  Pause,
  UserMinus,
  ShieldAlert,
  Users,
  Loader2,
  TrendingUp,
} from 'lucide-react';
import * as React from 'react';

import type { Player } from './playerCard';

import { DevelopmentProjection } from '@game/components/roster/developmentProjection/developmentProjection';
import { OVRBreakdown } from '@game/components/roster/ovrBreakdown/ovrBreakdown';
import { Alert, AlertDescription } from '@game/components/ui/alert/alert';
import { Button } from '@game/components/ui/button/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@game/components/ui/dialog/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@game/components/ui/tabs/tabs';
import { cn } from '@game/lib/utils';
import { calculateOVR, predictDevelopment, calculatePotential } from '@game/services/ovrService';
import type {
  OVRCalculationResult,
  DevelopmentPrediction,
  PlayerPotential,
} from '@game/services/ovrService';

interface PlayerDetailsModalProps {
  player: Player | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateStatus: (playerId: string, status: Player['status']) => Promise<void>;
  teamPrimaryColor: string;
  teamSecondaryColor: string;
}

// Format height from inches to feet and inches
function formatHeight(inches: number): string {
  const feet = Math.floor(inches / 12);
  const remainingInches = inches % 12;
  return `${feet}'${remainingInches}"`;
}

// Format salary to readable string with full amount
function formatSalaryFull(salary: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(salary);
}

// Get rating color based on value
function getRatingColor(rating: number): string {
  if (rating >= 90) return 'text-yellow-400';
  if (rating >= 80) return 'text-green-400';
  if (rating >= 70) return 'text-blue-400';
  if (rating >= 60) return 'text-orange-400';
  return 'text-red-400';
}

// Get rating tier label
function getRatingTier(rating: number): string {
  if (rating >= 90) return 'Elite';
  if (rating >= 80) return 'Star';
  if (rating >= 70) return 'Starter';
  if (rating >= 60) return 'Backup';
  return 'Developmental';
}

// Get status info
function getStatusInfo(status: Player['status']): {
  bg: string;
  text: string;
  label: string;
  description: string;
} {
  switch (status) {
    case 'active':
      return {
        bg: 'bg-green-500/20',
        text: 'text-green-400',
        label: 'Active',
        description: 'Player is on the active roster and available to play',
      };
    case 'inactive':
      return {
        bg: 'bg-gray-500/20',
        text: 'text-gray-400',
        label: 'Inactive',
        description: 'Player is on the roster but inactive for games',
      };
    case 'injured_reserve':
      return {
        bg: 'bg-red-500/20',
        text: 'text-red-400',
        label: 'Injured Reserve',
        description: 'Player is injured and on the IR list',
      };
    case 'practice_squad':
      return {
        bg: 'bg-blue-500/20',
        text: 'text-blue-400',
        label: 'Practice Squad',
        description: 'Player is on the practice squad',
      };
    case 'free_agent':
      return {
        bg: 'bg-purple-500/20',
        text: 'text-purple-400',
        label: 'Free Agent',
        description: 'Player is not signed to any team',
      };
    case 'suspended':
      return {
        bg: 'bg-orange-500/20',
        text: 'text-orange-400',
        label: 'Suspended',
        description: 'Player is suspended from play',
      };
    default:
      return {
        bg: 'bg-gray-500/20',
        text: 'text-gray-400',
        label: status,
        description: '',
      };
  }
}

// Actions available based on current status
function getAvailableActions(status: Player['status']): Array<{
  action: Player['status'];
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  variant: 'default' | 'destructive' | 'outline' | 'secondary';
  description: string;
}> {
  switch (status) {
    case 'active':
      return [
        {
          action: 'inactive',
          label: 'Bench Player',
          icon: Pause as React.ComponentType<{ className?: string }>,
          variant: 'outline',
          description: 'Move to inactive roster',
        },
        {
          action: 'injured_reserve',
          label: 'Place on IR',
          icon: AlertCircle as React.ComponentType<{ className?: string }>,
          variant: 'outline',
          description: 'Move to injured reserve',
        },
        {
          action: 'practice_squad',
          label: 'Move to PS',
          icon: Users as React.ComponentType<{ className?: string }>,
          variant: 'outline',
          description: 'Move to practice squad',
        },
        {
          action: 'free_agent',
          label: 'Cut Player',
          icon: UserMinus as React.ComponentType<{ className?: string }>,
          variant: 'destructive',
          description: 'Release this player',
        },
      ];
    case 'inactive':
      return [
        {
          action: 'active',
          label: 'Activate',
          icon: Play as React.ComponentType<{ className?: string }>,
          variant: 'default',
          description: 'Move to active roster',
        },
        {
          action: 'injured_reserve',
          label: 'Place on IR',
          icon: AlertCircle as React.ComponentType<{ className?: string }>,
          variant: 'outline',
          description: 'Move to injured reserve',
        },
        {
          action: 'practice_squad',
          label: 'Move to PS',
          icon: Users as React.ComponentType<{ className?: string }>,
          variant: 'outline',
          description: 'Move to practice squad',
        },
        {
          action: 'free_agent',
          label: 'Cut Player',
          icon: UserMinus as React.ComponentType<{ className?: string }>,
          variant: 'destructive',
          description: 'Release this player',
        },
      ];
    case 'injured_reserve':
      return [
        {
          action: 'active',
          label: 'Activate',
          icon: Play as React.ComponentType<{ className?: string }>,
          variant: 'default',
          description: 'Move to active roster',
        },
        {
          action: 'inactive',
          label: 'Move to Inactive',
          icon: Pause as React.ComponentType<{ className?: string }>,
          variant: 'outline',
          description: 'Move to inactive roster',
        },
        {
          action: 'free_agent',
          label: 'Cut Player',
          icon: UserMinus as React.ComponentType<{ className?: string }>,
          variant: 'destructive',
          description: 'Release this player',
        },
      ];
    case 'practice_squad':
      return [
        {
          action: 'active',
          label: 'Promote to Active',
          icon: Play as React.ComponentType<{ className?: string }>,
          variant: 'default',
          description: 'Move to active roster',
        },
        {
          action: 'inactive',
          label: 'Promote to Inactive',
          icon: Pause as React.ComponentType<{ className?: string }>,
          variant: 'outline',
          description: 'Move to inactive roster',
        },
        {
          action: 'free_agent',
          label: 'Release',
          icon: UserMinus as React.ComponentType<{ className?: string }>,
          variant: 'destructive',
          description: 'Release from practice squad',
        },
      ];
    case 'suspended':
      return [
        {
          action: 'active',
          label: 'Reinstate',
          icon: Play as React.ComponentType<{ className?: string }>,
          variant: 'default',
          description: 'Reinstate to active roster',
        },
        {
          action: 'inactive',
          label: 'Reinstate (Inactive)',
          icon: Pause as React.ComponentType<{ className?: string }>,
          variant: 'outline',
          description: 'Reinstate to inactive roster',
        },
      ];
    default:
      return [];
  }
}

export function PlayerDetailsModal({
  player,
  isOpen,
  onClose,
  onUpdateStatus,
  teamPrimaryColor,
  teamSecondaryColor,
}: PlayerDetailsModalProps) {
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [activeTab, setActiveTab] = React.useState<'details' | 'ovr'>('details');

  // OVR Data
  const [ovrBreakdown, setOvrBreakdown] = React.useState<OVRCalculationResult | null>(null);
  const [developmentPredictions, setDevelopmentPredictions] = React.useState<
    DevelopmentPrediction[] | null
  >(null);
  const [playerPotential, setPlayerPotential] = React.useState<PlayerPotential | null>(null);
  const [isLoadingOVR, setIsLoadingOVR] = React.useState(false);

  // Fetch OVR data when modal opens
  React.useEffect(() => {
    if (!player || !isOpen) return;

    const fetchOVRData = async () => {
      setIsLoadingOVR(true);
      try {
        // For now, we'll use mock attributes since we don't have them from the API
        // In a real scenario, you'd fetch the full player attributes from the API
        const mockAttributes: Record<string, number> = {
          speed: 75 + Math.floor(Math.random() * 15),
          strength: 70 + Math.floor(Math.random() * 20),
          agility: 75 + Math.floor(Math.random() * 15),
          awareness: 70 + Math.floor(Math.random() * 20),
        };

        const playerData = {
          id: player.id,
          name: `${player.firstName} ${player.lastName}`,
          position: player.position,
          age: player.age,
          experience: player.experience,
          overallRating: player.overallRating,
          attributes: mockAttributes,
        };

        const [breakdown, predictions, potential] = await Promise.all([
          calculateOVR(player.position, mockAttributes),
          predictDevelopment(playerData, 5),
          calculatePotential(playerData),
        ]);

        setOvrBreakdown(breakdown);
        setDevelopmentPredictions(predictions);
        setPlayerPotential(potential);
      } catch (err) {
        console.error('Error fetching OVR data:', err);
      } finally {
        setIsLoadingOVR(false);
      }
    };

    fetchOVRData().catch((err) => console.error('Error fetching OVR data:', err));
  }, [player, isOpen]);

  if (!player) return null;

  const statusInfo = getStatusInfo(player.status);
  const availableActions = getAvailableActions(player.status);

  const handleAction = async (newStatus: Player['status']) => {
    setIsLoading(true);
    setError(null);
    try {
      await onUpdateStatus(player.id, newStatus);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update player status');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="max-w-2xl max-h-[90vh] overflow-y-auto"
        data-testid="player-details-modal"
      >
        <DialogHeader>
          {/* Player Header */}
          <div
            className="flex items-center gap-4 p-4 -mx-6 -mt-6 mb-4 rounded-t-lg"
            style={{
              background: `linear-gradient(135deg, ${teamPrimaryColor}40 0%, ${teamSecondaryColor}20 100%)`,
              borderBottom: `2px solid ${teamPrimaryColor}60`,
            }}
          >
            {/* Jersey Number */}
            <div
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl text-2xl font-bold shadow-lg"
              style={{
                backgroundColor: teamPrimaryColor,
                color: teamSecondaryColor,
              }}
            >
              #{player.number}
            </div>

            {/* Player Info */}
            <div className="flex-1 min-w-0">
              <DialogTitle className="text-2xl font-bold mb-1">
                {player.firstName} {player.lastName}
              </DialogTitle>
              <DialogDescription className="flex items-center gap-2 text-base">
                <span className="font-medium" style={{ color: teamPrimaryColor }}>
                  {player.position}
                </span>
                {player.isStarter && (
                  <>
                    <span className="text-muted-foreground">|</span>
                    <span className="flex items-center gap-1 text-yellow-400">
                      <Star className="h-4 w-4" fill="currentColor" />
                      Starter
                    </span>
                  </>
                )}
              </DialogDescription>
            </div>

            {/* Rating */}
            <div className="flex flex-col items-center justify-center rounded-xl bg-background/80 backdrop-blur-sm px-4 py-2">
              <span className={cn('text-3xl font-bold', getRatingColor(player.overallRating))}>
                {player.overallRating}
              </span>
              <span className="text-xs text-muted-foreground">
                {getRatingTier(player.overallRating)}
              </span>
            </div>
          </div>
        </DialogHeader>

        {/* Error Alert */}
        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Status Badge */}
        <div className="mb-6">
          <div className={cn('rounded-lg p-3', statusInfo.bg)}>
            <div className="flex items-center gap-2">
              <Activity className={cn('h-5 w-5', statusInfo.text)} />
              <span className={cn('font-semibold', statusInfo.text)}>{statusInfo.label}</span>
            </div>
            <p className="text-sm text-muted-foreground mt-1">{statusInfo.description}</p>
          </div>
        </div>

        {/* Content Tabs */}
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as 'details' | 'ovr')}
          className="mb-6"
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="details">Player Details</TabsTrigger>
            <TabsTrigger value="ovr" className="flex items-center gap-1">
              <TrendingUp className="h-3.5 w-3.5" />
              OVR Analysis
            </TabsTrigger>
          </TabsList>

          {/* Details Tab */}
          <TabsContent value="details" className="mt-4">
            {/* Player Details Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Physical Attributes */}
              <div className="rounded-lg border bg-card p-4">
                <h4 className="flex items-center gap-2 font-semibold mb-3">
                  <User className="h-4 w-4" style={{ color: teamPrimaryColor }} />
                  Physical Attributes
                </h4>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Ruler className="h-3.5 w-3.5" />
                      Height
                    </span>
                    <span className="font-medium">{formatHeight(player.height)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Scale className="h-3.5 w-3.5" />
                      Weight
                    </span>
                    <span className="font-medium">{player.weight} lbs</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5" />
                      Age
                    </span>
                    <span className="font-medium">{player.age} years</span>
                  </div>
                </div>
              </div>

              {/* Contract Details */}
              <div className="rounded-lg border bg-card p-4">
                <h4 className="flex items-center gap-2 font-semibold mb-3">
                  <DollarSign className="h-4 w-4" style={{ color: teamPrimaryColor }} />
                  Contract Details
                </h4>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="flex items-center gap-2 text-sm text-muted-foreground">
                      <DollarSign className="h-3.5 w-3.5" />
                      Salary
                    </span>
                    <span className="font-medium">{formatSalaryFull(player.salary)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="flex items-center gap-2 text-sm text-muted-foreground">
                      <FileText className="h-3.5 w-3.5" />
                      Contract Length
                    </span>
                    <span className="font-medium">
                      {player.contractYears} year{player.contractYears !== 1 ? 's' : ''}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="flex items-center gap-2 text-sm text-muted-foreground">
                      <DollarSign className="h-3.5 w-3.5" />
                      Total Value
                    </span>
                    <span className="font-medium">
                      {formatSalaryFull(player.salary * player.contractYears)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Experience & Background */}
              <div className="rounded-lg border bg-card p-4">
                <h4 className="flex items-center gap-2 font-semibold mb-3">
                  <GraduationCap className="h-4 w-4" style={{ color: teamPrimaryColor }} />
                  Background
                </h4>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Clock className="h-3.5 w-3.5" />
                      Experience
                    </span>
                    <span className="font-medium">
                      {player.experience} year{player.experience !== 1 ? 's' : ''}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="flex items-center gap-2 text-sm text-muted-foreground">
                      <GraduationCap className="h-3.5 w-3.5" />
                      College
                    </span>
                    <span className="font-medium truncate ml-2">{player.college}</span>
                  </div>
                </div>
              </div>

              {/* Depth Chart */}
              <div className="rounded-lg border bg-card p-4">
                <h4 className="flex items-center gap-2 font-semibold mb-3">
                  <ShieldAlert className="h-4 w-4" style={{ color: teamPrimaryColor }} />
                  Roster Position
                </h4>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Star className="h-3.5 w-3.5" />
                      Starter
                    </span>
                    <span
                      className={cn(
                        'font-medium',
                        player.isStarter ? 'text-yellow-400' : 'text-muted-foreground'
                      )}
                    >
                      {player.isStarter ? 'Yes' : 'No'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Users className="h-3.5 w-3.5" />
                      Depth Chart
                    </span>
                    <span className="font-medium">#{player.depthChartPosition}</span>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* OVR Analysis Tab */}
          <TabsContent value="ovr" className="mt-4">
            {isLoadingOVR ? (
              <div className="flex justify-center py-10">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : (
              <div className="space-y-6">
                {/* OVR Breakdown */}
                {ovrBreakdown && <OVRBreakdown breakdown={ovrBreakdown} />}

                {/* Development Projection */}
                {developmentPredictions && playerPotential && (
                  <DevelopmentProjection
                    predictions={developmentPredictions}
                    potential={playerPotential}
                    currentAge={player.age}
                  />
                )}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Actions */}
        {availableActions.length > 0 && (
          <div className="border-t pt-4">
            <h4 className="font-semibold mb-3">Player Actions</h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {availableActions.map((action) => (
                <Button
                  key={action.action}
                  variant={action.variant}
                  size="sm"
                  onClick={() => {
                    void handleAction(action.action);
                  }}
                  disabled={isLoading}
                  className="flex items-center gap-2"
                  title={action.description}
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <action.icon className="h-4 w-4" />
                  )}
                  <span className="truncate">{action.label}</span>
                </Button>
              ))}
            </div>
          </div>
        )}

        <DialogFooter className="mt-4">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default PlayerDetailsModal;
