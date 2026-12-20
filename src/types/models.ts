export type SkillLevel = "beginner" | "intermediate" | "advanced";

export type SkillCategory =
  | "programming"
  | "math"
  | "data"
  | "ml"
  | "web"
  | "cloud"
  | "tools";

export type SkillStatus =
  | "demonstrated"
  | "claimed"
  | "in_progress"
  | "not_found"
  | "needs_validation";

export type MilestoneStatus =
  | "not_started"
  | "learning"
  | "practised"
  | "demonstrated";

export type TargetRelevance = "foundational" | "commonly_useful" | "specialised";

export type EvidenceType =
  | "project"
  | "repository"
  | "work"
  | "course"
  | "certification"
  | "self_report"
  | "assessment";

export type ApplicationSignal = "demonstrated" | "claimed" | "in_progress";

export type RelationshipType = "required" | "optional";

export type SourceType =
  | "pasted_text"
  | "resume_pdf"
  | "github"
  | "portfolio"
  | "manual"
  | "role_model";

export interface Skill {
  id: string;
  name: string;
  category: SkillCategory;
  level: SkillLevel;
  effortHours?: number;
  description: string;
  aliases: string[];
}

export interface FinaleProject {
  id: string;
  roleId: string;
  name: string;
  description: string;
  effortHours: number;
  minimumEffortHours: number;
  usesSkillIds: string[];
}

export interface Dependency {
  prerequisiteSkillId: string;
  dependentSkillId: string;
  relationshipType: RelationshipType;
  rationale: string;
  confidence: number;
  optional: boolean;
  alternativeGroup?: string;
}

export interface RoleSkillRef {
  skillId: string;
  relevance: TargetRelevance;
}

export interface RoleModel {
  id: string;
  name: string;
  summary: string;
  skills: RoleSkillRef[];
}

export interface SkillEvidence {
  skillId: string;
  evidenceType: EvidenceType;
  applicationSignal: ApplicationSignal;
  sourceReference: string;
  excerpt: string;
  confidence: number;
  date?: string;
}

export interface ExtractedSkill {
  skillId: string;
  name: string;
  applicationSignal: ApplicationSignal;
  evidence: SkillEvidence[];
  confirmedByStudent?: boolean;
}

export interface ExtractedProfile {
  sourceType: SourceType;
  sourceReference: string;
  skills: ExtractedSkill[];
  warnings: string[];
}

export type CorrectionKind =
  | "confirm_known"
  | "mark_in_progress"
  | "remove_extraction";

export interface SkillCorrection {
  skillId: string;
  kind: CorrectionKind;
  note: string;
  createdAt: string;
}

export interface StudentProfile {
  id: string;
  sources: SourceType[];
  education: string[];
  experience: string[];
  preferences: string[];
  availableWeeklyHours: number;
  extracted: ExtractedProfile;
  corrections: SkillCorrection[];
}

export interface TargetProfile {
  sourceType: SourceType;
  extractedExperiences: string[];
  targetRelevantSkills: RoleSkillRef[];
  confidence: number;
}

export interface BreakPlan {
  startDate: string;
  endDate: string;
  numberOfWeeks: number;
  hoursPerWeek: number;
  hoursByWeek?: number[];
  finaleProjectChoice?: string;
}

export interface RoadmapMilestone {
  id: string;
  skillId?: string;
  projectId?: string;
  prerequisites: string[];
  priorityScore: number;
  scoreFactors: {
    relevance: number;
    readiness: number;
    gap: number;
    leverage: number;
    feasibility: number;
    evidenceValue: number;
  };
  estimatedEffortHours: number;
  status: MilestoneStatus;
  completionCriteria: string;
}

export interface WeeklyLevel {
  levelNumber: number;
  weekStart: string;
  weekEnd: string;
  hoursCapacity: number;
  scheduledMilestoneIds: string[];
  hoursUsed: number;
}

export interface ProgressEvent {
  milestoneId: string;
  status: MilestoneStatus;
  evidenceLink?: string;
  timestamp: string;
}

export interface SkillGraph {
  skills: Skill[];
  dependencies: Dependency[];
  roles: RoleModel[];
}
