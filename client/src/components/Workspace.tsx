import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  FolderKanban,
  LogOut,
  Plus,
  Users
} from "lucide-react";
import { api } from "../lib/api";
import type { DashboardData, ProjectDetail, ProjectRole, Task, TaskStatus, User } from "../types";

type WorkspaceProps = {
  user: User;
  onLogout: () => void;
};

type Notice = {
  tone: "error" | "success";
  message: string;
} | null;

const statusLabels: Record<TaskStatus, string> = {
  TODO: "To do",
  IN_PROGRESS: "In progress",
  DONE: "Done"
};

export function Workspace({ user, onLogout }: WorkspaceProps) {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [selectedProject, setSelectedProject] = useState<ProjectDetail | null>(null);
  const [isBooting, setIsBooting] = useState(true);
  const [isRefreshingProject, setIsRefreshingProject] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  const [projectForm, setProjectForm] = useState({ name: "", description: "" });
  const [memberForm, setMemberForm] = useState<{ email: string; role: ProjectRole }>({
    email: "",
    role: "MEMBER"
  });
  const [taskForm, setTaskForm] = useState({
    title: "",
    description: "",
    dueDate: "",
    assigneeId: ""
  });
  const [isSavingProject, setIsSavingProject] = useState(false);
  const [isSavingMember, setIsSavingMember] = useState(false);
  const [isSavingTask, setIsSavingTask] = useState(false);

  async function loadDashboard(preferredProjectId?: string) {
    const data = await api.dashboard();
    setDashboard(data);
    setSelectedProjectId((current) => {
      const chosenId =
        preferredProjectId ||
        (current && data.projects.some((project) => project.id === current) ? current : "") ||
        data.projects[0]?.id ||
        "";

      return chosenId;
    });
  }

  async function loadProject(projectId: string) {
    if (!projectId) {
      setSelectedProject(null);
      return;
    }

    setIsRefreshingProject(true);
    try {
      const payload = await api.getProject(projectId);
      setSelectedProject(payload.project);
    } finally {
      setIsRefreshingProject(false);
    }
  }

  useEffect(() => {
    async function bootstrap() {
      try {
        await loadDashboard();
      } catch (error) {
        setNotice({
          tone: "error",
          message: error instanceof Error ? error.message : "Unable to load your workspace."
        });
      } finally {
        setIsBooting(false);
      }
    }

    void bootstrap();
  }, []);

  useEffect(() => {
    void loadProject(selectedProjectId);
  }, [selectedProjectId]);

  const selectedProjectSummary = useMemo(
    () => dashboard?.projects.find((project) => project.id === selectedProjectId) || null,
    [dashboard?.projects, selectedProjectId]
  );

  const groupedTasks = useMemo(() => {
    const groups: Record<TaskStatus, Task[]> = {
      TODO: [],
      IN_PROGRESS: [],
      DONE: []
    };

    selectedProject?.tasks.forEach((task) => {
      groups[task.status].push(task);
    });

    return groups;
  }, [selectedProject]);

  async function refreshWorkspace(preferredProjectId?: string) {
    await loadDashboard(preferredProjectId || selectedProjectId);
    await loadProject(preferredProjectId || selectedProjectId);
  }

  async function handleCreateProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSavingProject(true);
    setNotice(null);

    try {
      const payload = await api.createProject({
        name: projectForm.name,
        description: projectForm.description || undefined
      });
      setProjectForm({ name: "", description: "" });
      await refreshWorkspace(payload.project.id);
      setNotice({ tone: "success", message: "Project created." });
    } catch (error) {
      setNotice({
        tone: "error",
        message: error instanceof Error ? error.message : "Unable to create project."
      });
    } finally {
      setIsSavingProject(false);
    }
  }

  async function handleAddMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedProjectId) return;

    setIsSavingMember(true);
    setNotice(null);

    try {
      await api.addMember(selectedProjectId, memberForm);
      setMemberForm({ email: "", role: "MEMBER" });
      await refreshWorkspace(selectedProjectId);
      setNotice({ tone: "success", message: "Teammate added to project." });
    } catch (error) {
      setNotice({
        tone: "error",
        message: error instanceof Error ? error.message : "Unable to add teammate."
      });
    } finally {
      setIsSavingMember(false);
    }
  }

  async function handleCreateTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedProjectId) return;

    setIsSavingTask(true);
    setNotice(null);

    try {
      await api.createTask(selectedProjectId, {
        title: taskForm.title,
        description: taskForm.description || undefined,
        dueDate: taskForm.dueDate ? new Date(taskForm.dueDate).toISOString() : undefined,
        assigneeId: taskForm.assigneeId || undefined
      });
      setTaskForm({ title: "", description: "", dueDate: "", assigneeId: "" });
      await refreshWorkspace(selectedProjectId);
      setNotice({ tone: "success", message: "Task created." });
    } catch (error) {
      setNotice({
        tone: "error",
        message: error instanceof Error ? error.message : "Unable to create task."
      });
    } finally {
      setIsSavingTask(false);
    }
  }

  async function handleStatusChange(taskId: string, status: TaskStatus) {
    setNotice(null);
    try {
      await api.updateTaskStatus(taskId, { status });
      await refreshWorkspace(selectedProjectId);
    } catch (error) {
      setNotice({
        tone: "error",
        message: error instanceof Error ? error.message : "Unable to update task."
      });
    }
  }

  async function handleLogout() {
    await api.logout();
    onLogout();
  }

  if (isBooting) {
    return <div className="loading-screen">Loading workspace...</div>;
  }

  return (
    <div className="workspace-shell">
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="brand-badge">Task Harbor</div>
          <div>
            <p className="eyebrow">Workspace</p>
            <h2>{user.name}</h2>
            <p className="sidebar-copy">{user.email}</p>
          </div>
        </div>

        <form className="sidebar-form" onSubmit={handleCreateProject}>
          <div className="section-heading">
            <span>New project</span>
            <Plus size={16} />
          </div>
          <input
            required
            placeholder="Website Revamp"
            value={projectForm.name}
            onChange={(event) => setProjectForm((current) => ({ ...current, name: event.target.value }))}
          />
          <textarea
            rows={3}
            placeholder="Short project brief"
            value={projectForm.description}
            onChange={(event) =>
              setProjectForm((current) => ({ ...current, description: event.target.value }))
            }
          />
          <button className="secondary-button" type="submit" disabled={isSavingProject}>
            {isSavingProject ? "Creating..." : "Create project"}
          </button>
        </form>

        <div className="project-list">
          <div className="section-heading">
            <span>Your projects</span>
            <FolderKanban size={16} />
          </div>
          {dashboard?.projects.length ? (
            dashboard.projects.map((project) => (
              <button
                type="button"
                key={project.id}
                className={`project-card ${selectedProjectId === project.id ? "is-selected" : ""}`}
                onClick={() => setSelectedProjectId(project.id)}
              >
                <div className="project-card-top">
                  <strong>{project.name}</strong>
                  <span>{project.role}</span>
                </div>
                <p>{project.description || "No description yet."}</p>
                <div className="project-card-meta">
                  <span>{project.taskCounts.TODO + project.taskCounts.IN_PROGRESS + project.taskCounts.DONE} tasks</span>
                  <span>{project.memberCount} members</span>
                </div>
              </button>
            ))
          ) : (
            <p className="empty-copy">Create your first project to start assigning work.</p>
          )}
        </div>

        <button className="logout-button" type="button" onClick={() => void handleLogout()}>
          <LogOut size={16} />
          Logout
        </button>
      </aside>

      <main className="workspace-main">
        <header className="workspace-header">
          <div>
            <p className="eyebrow">Overview</p>
            <h1>Delivery dashboard</h1>
            <p className="header-copy">
              Focus on what is slipping, what is moving, and which team lane needs attention next.
            </p>
          </div>
          {notice ? (
            <div className={`notice notice-${notice.tone}`}>{notice.message}</div>
          ) : (
            <div className="notice notice-neutral">Project admins can add members and create tasks.</div>
          )}
        </header>

        <section className="stats-grid">
          <StatCard icon={<FolderKanban size={20} />} label="Projects" value={dashboard?.summary.totalProjects || 0} />
          <StatCard icon={<ClipboardList size={20} />} label="Open for me" value={dashboard?.summary.myOpenTasks || 0} />
          <StatCard icon={<AlertTriangle size={20} />} label="Overdue" value={dashboard?.summary.overdueTasks || 0} />
          <StatCard icon={<CheckCircle2 size={20} />} label="Completed" value={dashboard?.summary.completedTasks || 0} />
        </section>

        <section className="workspace-grid">
          <div className="upcoming-panel">
            <div className="section-heading">
              <span>My queue</span>
              <ClipboardList size={16} />
            </div>
            {dashboard?.upcomingTasks.length ? (
              dashboard.upcomingTasks.map((task) => (
                <article key={task.id} className="queue-card">
                  <div>
                    <strong>{task.title}</strong>
                    <p>{task.description || "No extra notes."}</p>
                  </div>
                  <div className="queue-footer">
                    <span className={`status-chip status-${task.status.toLowerCase()}`}>{statusLabels[task.status]}</span>
                    <span>{formatDate(task.dueDate)}</span>
                  </div>
                </article>
              ))
            ) : (
              <p className="empty-copy">Nothing assigned right now. Your queue is clear.</p>
            )}
          </div>

          <div className="project-panel">
            {selectedProjectSummary ? (
              <>
                <div className="project-detail-header">
                  <div>
                    <p className="eyebrow">{selectedProjectSummary.role === "ADMIN" ? "Project admin" : "Project member"}</p>
                    <h2>{selectedProjectSummary.name}</h2>
                    <p>{selectedProjectSummary.description || "No project brief yet."}</p>
                  </div>
                  <div className="project-badges">
                    <span>{selectedProjectSummary.memberCount} teammates</span>
                    <span>{selectedProjectSummary.overdueCount} overdue</span>
                  </div>
                </div>

                {selectedProject?.viewerRole === "ADMIN" ? (
                  <div className="admin-grid">
                    <form className="panel-form" onSubmit={handleAddMember}>
                      <div className="section-heading">
                        <span>Add teammate</span>
                        <Users size={16} />
                      </div>
                      <input
                        type="email"
                        required
                        placeholder="member@company.com"
                        value={memberForm.email}
                        onChange={(event) =>
                          setMemberForm((current) => ({ ...current, email: event.target.value }))
                        }
                      />
                      <select
                        value={memberForm.role}
                        onChange={(event) =>
                          setMemberForm((current) => ({
                            ...current,
                            role: event.target.value as ProjectRole
                          }))
                        }
                      >
                        <option value="MEMBER">Member</option>
                        <option value="ADMIN">Admin</option>
                      </select>
                      <button className="secondary-button" type="submit" disabled={isSavingMember}>
                        {isSavingMember ? "Adding..." : "Add to project"}
                      </button>
                    </form>

                    <form className="panel-form" onSubmit={handleCreateTask}>
                      <div className="section-heading">
                        <span>Create task</span>
                        <Plus size={16} />
                      </div>
                      <input
                        required
                        placeholder="Draft launch announcement"
                        value={taskForm.title}
                        onChange={(event) =>
                          setTaskForm((current) => ({ ...current, title: event.target.value }))
                        }
                      />
                      <textarea
                        rows={3}
                        placeholder="Optional task notes"
                        value={taskForm.description}
                        onChange={(event) =>
                          setTaskForm((current) => ({ ...current, description: event.target.value }))
                        }
                      />
                      <div className="form-row">
                        <input
                          type="date"
                          value={taskForm.dueDate}
                          onChange={(event) =>
                            setTaskForm((current) => ({ ...current, dueDate: event.target.value }))
                          }
                        />
                        <select
                          value={taskForm.assigneeId}
                          onChange={(event) =>
                            setTaskForm((current) => ({ ...current, assigneeId: event.target.value }))
                          }
                        >
                          <option value="">Unassigned</option>
                          {selectedProject?.members.map((member) => (
                            <option key={member.user.id} value={member.user.id}>
                              {member.user.name} ({member.role})
                            </option>
                          ))}
                        </select>
                      </div>
                      <button className="secondary-button" type="submit" disabled={isSavingTask}>
                        {isSavingTask ? "Saving..." : "Create task"}
                      </button>
                    </form>
                  </div>
                ) : null}

                <div className="team-strip">
                  {selectedProject?.members.map((member) => (
                    <article className="member-pill" key={member.id}>
                      <div>
                        <strong>{member.user.name}</strong>
                        <span>{member.user.email}</span>
                      </div>
                      <em>{member.role}</em>
                    </article>
                  ))}
                </div>

                <div className="kanban-grid">
                  {(["TODO", "IN_PROGRESS", "DONE"] as TaskStatus[]).map((status) => (
                    <section key={status} className="kanban-column">
                      <div className="kanban-header">
                        <strong>{statusLabels[status]}</strong>
                        <span>{groupedTasks[status].length}</span>
                      </div>
                      <div className="kanban-stack">
                        {groupedTasks[status].map((task) => {
                          const canUpdateStatus =
                            selectedProject?.viewerRole === "ADMIN" || task.assignee?.id === user.id;

                          return (
                            <article className="task-card" key={task.id}>
                              <div className="task-card-top">
                                <strong>{task.title}</strong>
                                <span>{formatDate(task.dueDate)}</span>
                              </div>
                              <p>{task.description || "No extra context added."}</p>
                              <div className="task-card-meta">
                                <span>{task.assignee?.name || "Unassigned"}</span>
                                <select
                                  value={task.status}
                                  disabled={!canUpdateStatus}
                                  onChange={(event) =>
                                    void handleStatusChange(task.id, event.target.value as TaskStatus)
                                  }
                                >
                                  <option value="TODO">To do</option>
                                  <option value="IN_PROGRESS">In progress</option>
                                  <option value="DONE">Done</option>
                                </select>
                              </div>
                            </article>
                          );
                        })}
                        {!groupedTasks[status].length ? (
                          <p className="empty-copy">No tasks in this lane.</p>
                        ) : null}
                      </div>
                    </section>
                  ))}
                </div>
              </>
            ) : (
              <div className="empty-state">
                <h2>Start with a project</h2>
                <p>Once a project exists, you can add teammates, assign work, and track delivery here.</p>
              </div>
            )}
          </div>
        </section>

        {isRefreshingProject ? <div className="sync-copy">Refreshing project data...</div> : null}
      </main>
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: ReactNode; label: string; value: number }) {
  return (
    <article className="stat-card">
      <div className="stat-icon">{icon}</div>
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function formatDate(value: string | null) {
  if (!value) {
    return "No deadline";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short"
  }).format(new Date(value));
}
