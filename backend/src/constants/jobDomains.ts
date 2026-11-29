/**
 * Curated IT job domains for AI Jobs.
 * Add/remove entries here — API + UI stay in sync via GET /api/customer/ai-jobs/domains.
 */
export type JobDomainCategory =
  | "frontend"
  | "backend"
  | "fullstack"
  | "mobile"
  | "data"
  | "devops"
  | "cloud"
  | "qa"
  | "security"
  | "other";

export interface JobDomain {
  id: string;
  label: string;
  category: JobDomainCategory;
  searchQuery: string;
}

export const JOB_DOMAINS: JobDomain[] = [
  {
    id: "mern-stack",
    label: "MERN Stack Developer",
    category: "fullstack",
    searchQuery: "MERN stack developer jobs",
  },
  {
    id: "mean-stack",
    label: "MEAN Stack Developer",
    category: "fullstack",
    searchQuery: "MEAN stack developer jobs",
  },
  {
    id: "fullstack",
    label: "Full Stack Developer",
    category: "fullstack",
    searchQuery: "full stack developer jobs",
  },
  {
    id: "java-backend",
    label: "Java Backend Developer",
    category: "backend",
    searchQuery: "Java backend developer Spring Boot jobs",
  },
  {
    id: "node-backend",
    label: "Node.js Backend Developer",
    category: "backend",
    searchQuery: "Node.js backend developer jobs",
  },
  {
    id: "python-backend",
    label: "Python Backend Developer",
    category: "backend",
    searchQuery: "Python Django FastAPI backend jobs",
  },
  {
    id: "dotnet-backend",
    label: ".NET Backend Developer",
    category: "backend",
    searchQuery: ".NET C# backend developer jobs",
  },
  {
    id: "react-frontend",
    label: "React Frontend Developer",
    category: "frontend",
    searchQuery: "React frontend developer jobs",
  },
  {
    id: "angular-frontend",
    label: "Angular Developer",
    category: "frontend",
    searchQuery: "Angular frontend developer jobs",
  },
  {
    id: "vue-frontend",
    label: "Vue.js Developer",
    category: "frontend",
    searchQuery: "Vue.js frontend developer jobs",
  },
  {
    id: "android",
    label: "Android Developer",
    category: "mobile",
    searchQuery: "Android Kotlin developer jobs",
  },
  {
    id: "ios",
    label: "iOS Developer",
    category: "mobile",
    searchQuery: "iOS Swift developer jobs",
  },
  {
    id: "flutter",
    label: "Flutter Developer",
    category: "mobile",
    searchQuery: "Flutter mobile developer jobs",
  },
  {
    id: "react-native",
    label: "React Native Developer",
    category: "mobile",
    searchQuery: "React Native developer jobs",
  },
  {
    id: "data-engineer",
    label: "Data Engineer",
    category: "data",
    searchQuery: "data engineer jobs",
  },
  {
    id: "data-analyst",
    label: "Data Analyst",
    category: "data",
    searchQuery: "data analyst jobs",
  },
  {
    id: "data-scientist",
    label: "Data Scientist",
    category: "data",
    searchQuery: "data scientist jobs",
  },
  {
    id: "aiml",
    label: "AI / ML Engineer",
    category: "data",
    searchQuery: "AI ML engineer machine learning jobs",
  },
  {
    id: "devops",
    label: "DevOps Engineer",
    category: "devops",
    searchQuery: "DevOps engineer jobs",
  },
  {
    id: "sre",
    label: "SRE",
    category: "devops",
    searchQuery: "site reliability engineer SRE jobs",
  },
  {
    id: "aws-cloud",
    label: "AWS Cloud Engineer",
    category: "cloud",
    searchQuery: "AWS cloud engineer jobs",
  },
  {
    id: "azure-cloud",
    label: "Azure Cloud Engineer",
    category: "cloud",
    searchQuery: "Azure cloud engineer jobs",
  },
  {
    id: "qa-automation",
    label: "QA Automation Engineer",
    category: "qa",
    searchQuery: "QA automation Selenium Playwright jobs",
  },
  {
    id: "cybersecurity",
    label: "Cybersecurity Engineer",
    category: "security",
    searchQuery: "cybersecurity engineer jobs",
  },
  {
    id: "software-engineer",
    label: "Software Engineer (General)",
    category: "other",
    searchQuery: "software engineer IT jobs",
  },
];

export const JOB_DOMAIN_IDS = new Set(JOB_DOMAINS.map((d) => d.id));

export function getDomainById(id: string): JobDomain | undefined {
  return JOB_DOMAINS.find((d) => d.id === id);
}

export function resolveDomains(ids: string[]): JobDomain[] {
  return ids
    .map((id) => getDomainById(id))
    .filter((d): d is JobDomain => Boolean(d));
}
