import { VenueRole } from '../../../core/workspaces/workspace.types';

export interface VenueSummary {
  readonly id: string;
  readonly name: string;
  readonly city: string;
  readonly role: VenueRole;
}
