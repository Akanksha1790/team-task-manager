import { ProjectRole, TaskStatus, type Project, type ProjectMember, type Task, type User } from "@prisma/client";

type TaskWithAssignee = Task & {
  assignee: Pick<User, "id" | "name" | "email"> | null;
};

type MemberWithUser = ProjectMember & {
  user: Pick<User, "id" | "name" | "email">;
};

type ProjectWithMembersAndTasks = Project & {
  members: MemberWithUser[];
  tasks: TaskWithAssignee[];
};

export function serializeTask(task: TaskWithAssignee) {
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    status: task.status,
    dueDate: task.dueDate?.toISOString() || null,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
    assignee: task.assignee
      ? {
          id: task.assignee.id,
          name: task.assignee.name,
          email: task.assignee.email
        }
      : null
  };
}

export function summarizeProject(project: ProjectWithMembersAndTasks, role: ProjectRole) {
  const counts = project.tasks.reduce<Record<TaskStatus, number>>(
    (accumulator, task) => {
      accumulator[task.status] += 1;
      return accumulator;
    },
    {
      TODO: 0,
      IN_PROGRESS: 0,
      DONE: 0
    }
  );

  const overdueCount = project.tasks.filter(
    (task) => task.dueDate && task.dueDate < new Date() && task.status !== TaskStatus.DONE
  ).length;

  return {
    id: project.id,
    name: project.name,
    description: project.description,
    role,
    memberCount: project.members.length,
    taskCounts: counts,
    overdueCount,
    updatedAt: project.updatedAt.toISOString()
  };
}

export function serializeProjectDetail(project: ProjectWithMembersAndTasks, role: ProjectRole) {
  return {
    id: project.id,
    name: project.name,
    description: project.description,
    viewerRole: role,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
    members: project.members.map((member) => ({
      id: member.id,
      role: member.role,
      joinedAt: member.createdAt.toISOString(),
      user: member.user
    })),
    tasks: project.tasks.map(serializeTask)
  };
}

