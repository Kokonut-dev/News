import { OwnershipType, PoliticalLean, VerificationStatus } from '../../shared/types';

export function formatLeanLabel(lean: PoliticalLean): string {
  switch (lean) {
    case 'left':
      return 'Left';
    case 'lean-left':
      return 'Lean Left';
    case 'center':
      return 'Center';
    case 'lean-right':
      return 'Lean Right';
    case 'right':
      return 'Right';
  }
}

export function formatOwnershipLabel(type: OwnershipType): string {
  switch (type) {
    case 'nonprofit-trust':
      return 'Nonprofit / Endowment Trust';
    case 'publicly-traded':
      return 'Publicly Traded Corp.';
    case 'private-family-billionaire':
      return 'Private / Billionaire-Controlled';
    case 'public-service-state':
      return 'Public / State-Funded';
    case 'independent-employee':
      return 'Independent / Journalist-Owned';
    case 'cooperative-wire':
      return 'Member Newsroom Cooperative';
  }
}

export function formatVerificationLabel(status: VerificationStatus): string {
  switch (status) {
    case 'multi-wire-verified':
      return 'Multi-Wire Corroborated';
    case 'primary-document-backed':
      return 'Primary Filing / Document Backed';
    case 'developing-single-source':
      return 'Developing / Partial Verification';
  }
}

export function formatRelativeUtc(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
}
