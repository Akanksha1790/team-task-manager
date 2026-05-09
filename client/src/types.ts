export type User = {
  id: string;
  name: string;
  email: string;
};

export type ProjectRole = "ADMIN" | "MEMBER";
export type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE";

export type Task = {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
  assignee: User | null;
};

export type ProjectSummary = {
  id: string;
  name: string;
  description: string | null;
  role: ProjectRole;
  memberCount: number;
  overdueCount: number;
  updatedAt: string;
  taskCounts: Record<TaskStatus, number>;
};

export type ProjectMember = {
  id: string;
  role: ProjectRole;
  joinedAt: string;
  user: User;
};

export type ProjectDetail = {
  id: string;
  name: string;
  description: string | null;
  viewerRole: ProjectRole;
  createdAt: string;
  updatedAt: string;
  members: ProjectMember[];
  tasks: Task[];
};

export type DashboardData = {
  summary: {
    totalProjects: number;
    totalTasks: number;
    myOpenTasks: number;
    overdueTasks: number;
    completedTasks: number;
  };
  projects: ProjectSummary[];
  upcomingTasks: Task[];
};

