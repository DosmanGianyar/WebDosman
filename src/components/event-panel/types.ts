import type {
  CertificateLayoutConfig,
  EventContactInfo,
  EventFormField,
  EventPaymentConfig,
} from '@/lib/competitionEvents';

export interface EventDetailDTO {
  id: number;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  year: number;
  bannerUrl: string;
  logoUrl: string;
  guidebookUrl: string;
  isActive: boolean;
  registrationOpen: boolean;
  registrationStart: string;
  registrationEnd: string;
  allowMultiBranchPerNisn: boolean;
  requireParticipantPhoto: boolean;
  certificateDownloadEnabled: boolean;
  formSchema: EventFormField[];
  paymentConfig: EventPaymentConfig;
  contactInfo: EventContactInfo;
}

export interface BranchDTO {
  id: number;
  code: string;
  name: string;
  level: string;
  participantType: 'individu' | 'tim';
  teamMinSize: number;
  teamMaxSize: number;
  quota: number | null;
  feeAmount: number;
  description: string;
  isActive: boolean;
  sortOrder: number;
  _count?: { registrations: number };
}

export interface CertificateTemplateDTO {
  id: number;
  name: string;
  targetType: 'all' | 'peserta' | 'juara';
  backgroundUrl: string;
  pageSize: string;
  orientation: 'landscape' | 'portrait';
  layout: CertificateLayoutConfig;
  numberPrefix: string;
  issueDateText: string;
  isDefault: boolean;
}

export interface TeamMemberDTO {
  id: number;
  nisn: string;
  fullName: string;
  birthDate?: string;
  gradeLevel: string;
  photoUrl: string;
  memberOrder: number;
  certificateNumber: string;
  certificateCode: string | null;
  certificateIssued: boolean;
}

export interface RegistrationDTO {
  id: number;
  eventId: number;
  branchId: number;
  branch: {
    id: number;
    code: string;
    name: string;
    level: string;
    participantType: string;
    feeAmount: number;
    winnersLocked?: boolean;
  };
  nisn: string;
  registrationNo: string;
  teamName: string;
  fullName: string;
  birthDate: string;
  schoolName: string;
  gradeLevel: string;
  phone: string;
  email: string;
  photoUrl: string;
  paymentProofUrl: string;
  paymentStatus: 'free' | 'unpaid' | 'pending' | 'verified' | 'rejected';
  answers: Record<string, string | string[]>;
  status: 'pending' | 'verified' | 'rejected';
  reviewNote: string;
  reviewedBy: string;
  reviewedAt: string | null;
  awardLabel: string;
  certificateNumber: string;
  certificateCode: string | null;
  certificateIssued: boolean;
  certificateIssuedAt: string | null;
  certificateTemplateId: number | null;
  moodleUsername: string;
  moodlePassword: string;
  moodleCohort: string;
  createdAt: string;
  members: TeamMemberDTO[];
}
