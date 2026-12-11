export type LabTab = 'concurrency' | 'security' | 'lexer';

export type FocusAreaId = 'ai' | 'cybersecurity' | 'autonomous';

export type ThemeMode = 'light' | 'dark';

export interface FocusArea {
  id: FocusAreaId;
  title: string;
  code: string;
  summary: string;
  connections: string[];
}

export interface PortfolioLocation {
  city: string;
  country: string;
  timezone: string;
  cityPendingConfirmation: boolean;
}

export interface PortfolioContact {
  email: string | null;
  githubUsername: string | null;
  githubUrl: string | null;
  linkedinUrl: string | null;
}

export interface PortfolioIdentity {
  fullName: string;
  displayName: string;
  initials: string;
  domain: string;
  location: PortfolioLocation;
  positioningLine: string;
  bioFormal: string;
  bioCasual: string;
  focusAreas: FocusArea[];
  contact: PortfolioContact;
}

export interface EducationHighlight {
  label: string;
  value: string;
  note: string;
}

export interface CourseworkItem {
  name: string;
  status: 'completed' | 'in-progress';
  group: 'systems' | 'theory' | 'software';
}

export interface PortfolioEducation {
  degree: string;
  degreeEquivalency?: string;
  institution: string;
  location: string;
  startDate: string;
  expectedGraduation: string;
  currentYear: string;
  gpa: string | null;
  highlights: EducationHighlight[];
  coursework: CourseworkItem[];
}

export interface SkillItem {
  name: string;
  detail: string;
}

export interface SkillGroup {
  id: string;
  title: string;
  kind: 'foundation' | 'exploring';
  subtitle: string;
  items: SkillItem[];
}

export interface PortfolioSkills {
  groups: SkillGroup[];
}

export interface ExperienceEntry {
  id: string;
  role: string;
  organization: string;
  period: string;
  type: string;
  statusNote?: string;
  highlights: string[];
}

export interface AchievementBreakdownItem {
  label: string;
  value: string;
}

export interface AchievementEntry {
  id: string;
  title: string;
  date: string;
  summary: string;
  breakdown?: AchievementBreakdownItem[];
}

export interface LanguageEntry {
  name: string;
  level: string;
  note: string;
}

export interface FlagshipProjectSection {
  key: string;
  title: string;
  content: string;
  pendingVerification?: boolean;
}

export interface FlagshipProject {
  id: string;
  name: string;
  status: string;
  tagline: string;
  repoUrl: string | null;
  verificationNote: string;
  sections: FlagshipProjectSection[];
}

export interface LabProject {
  id: string;
  name: string;
  language: string;
  status: string;
  summary: string;
  details: string[];
  interactiveTab?: LabTab;
}

export interface FutureConcept {
  id: string;
  name: string;
  status: string;
  summary: string;
  capabilities: string[];
  disclaimer: string;
  prototypeRepoUrl?: string;
  prototypeRepoLabel?: string;
}

export type ConceptProject = FutureConcept;

export interface PortfolioProjects {
  flagship: FlagshipProject;
  labs: LabProject[];
  futureConcepts: FutureConcept[];
}

export interface PersonalInterest {
  label: string;
  detail: string;
}

export interface PortfolioPersonal {
  summary: string;
  interests: PersonalInterest[];
}

export interface PortfolioDocuments {
  cvPdfPath: string;
  cvPdfFilename: string;
  lastUpdated: string;
}

export interface PortfolioData {
  identity: PortfolioIdentity;
  documents: PortfolioDocuments;
  education: PortfolioEducation;
  skills: PortfolioSkills;
  experience: ExperienceEntry[];
  achievements: AchievementEntry[];
  languages: LanguageEntry[];
  projects: PortfolioProjects;
  personal: PortfolioPersonal;
}
