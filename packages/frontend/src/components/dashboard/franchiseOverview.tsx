import { MapPin, Building2, Users, Award } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card/card';

interface Stadium {
  id: string;
  name: string;
  city: string;
  state: string;
  capacity: number;
  surfaceType?: string;
  roofType?: string;
}

interface FranchiseOverviewProps {
  franchise: {
    id: string;
    name: string;
    city: string;
    abbreviation: string;
    conference: 'AFC' | 'NFC';
    division: 'North' | 'South' | 'East' | 'West';
    primaryColor: string;
    secondaryColor: string;
    logoUrl?: string;
  };
  stadium: Stadium | null;
  rosterCount: number;
}

export function FranchiseOverview({ franchise, stadium, rosterCount }: FranchiseOverviewProps) {
  return (
    <Card data-testid="franchise-overview">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Award className="h-4 w-4" />
          Franchise Overview
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Team Identity */}
          <div className="flex items-center gap-3">
            <div
              className="flex h-12 w-12 items-center justify-center rounded-lg text-lg font-bold shrink-0"
              style={{
                backgroundColor: franchise.primaryColor,
                color: franchise.secondaryColor,
              }}
            >
              {franchise.logoUrl ? (
                <img
                  src={franchise.logoUrl}
                  alt={`${franchise.city} ${franchise.name} logo`}
                  className="h-full w-full object-contain rounded-lg"
                />
              ) : (
                franchise.abbreviation
              )}
            </div>
            <div>
              <p className="font-semibold">
                {franchise.city} {franchise.name}
              </p>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span
                  className="rounded-full px-2 py-0.5 font-medium"
                  style={{
                    backgroundColor:
                      franchise.conference === 'AFC'
                        ? 'rgba(220, 53, 69, 0.2)'
                        : 'rgba(0, 123, 255, 0.2)',
                    color: franchise.conference === 'AFC' ? '#dc3545' : '#007bff',
                  }}
                >
                  {franchise.conference}
                </span>
                <span>{franchise.division} Division</span>
              </div>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 gap-3">
            {/* Roster Size */}
            <div className="rounded-lg bg-background/50 p-3">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <Users className="h-3.5 w-3.5" />
                <span className="text-xs">Roster</span>
              </div>
              <p className="text-lg font-bold">
                {rosterCount}{' '}
                <span className="text-xs font-normal text-muted-foreground">players</span>
              </p>
            </div>

            {/* Stadium */}
            {stadium && (
              <div className="rounded-lg bg-background/50 p-3">
                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                  <Building2 className="h-3.5 w-3.5" />
                  <span className="text-xs">Stadium</span>
                </div>
                <p className="text-sm font-medium truncate" title={stadium.name}>
                  {stadium.name}
                </p>
              </div>
            )}
          </div>

          {/* Stadium Details */}
          {stadium && (
            <div className="rounded-lg border p-3">
              <div className="flex items-center gap-2 text-sm font-medium mb-2">
                <MapPin className="h-4 w-4" style={{ color: franchise.primaryColor }} />
                Home Stadium
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                <div>
                  <span className="block text-foreground font-medium">
                    {stadium.city}, {stadium.state}
                  </span>
                  <span>Location</span>
                </div>
                <div>
                  <span className="block text-foreground font-medium">
                    {stadium.capacity.toLocaleString()}
                  </span>
                  <span>Capacity</span>
                </div>
                {stadium.surfaceType && (
                  <div>
                    <span className="block text-foreground font-medium capitalize">
                      {stadium.surfaceType}
                    </span>
                    <span>Surface</span>
                  </div>
                )}
                {stadium.roofType && (
                  <div>
                    <span className="block text-foreground font-medium capitalize">
                      {stadium.roofType}
                    </span>
                    <span>Roof Type</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default FranchiseOverview;
