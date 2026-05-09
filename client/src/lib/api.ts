type RequestOptions = RequestInit & {
  body?: unknown;
};

async function request<T>(url: string, options: RequestOptions = {}): Promise<T> {
  const response = await fetch(url, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  if (!response.ok) {
    const errorPayload = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new Error(errorPayload?.message || "Request failed.");
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export const api = {
  signup: (body: { name: string; email: string; password: string }) =>
    request<{ user: { id: string; name: string; email: string } }>("/api/auth/signup", {
      method: "POST",
      body
    }),
  login: (body: { email: string; password: string }) =>
    request<{ user: { id: string; name: string; email: string } }>("/api/auth/login", {
      method: "POST",
      body
    }),
  me: () => request<{ user: { id: string; name: string; email: string } }>("/api/auth/me"),
  logout: () => request<void>("/api/auth/logout", { method: "POST" }),
  dashboard: () => request<import("../types").DashboardData>("/api/dashboard"),
  createProject: (body: { name: string; description?: string }) =>
    request<{ project: { id: string } }>("/api/projects", { method: "POST", body }),
  getProject: (projectId: string) =>
    request<{ project: import("../types").ProjectDetail }>(`/api/projects/${projectId}`),
  addMember: (projectId: string, body: { email: string; role: import("../types").ProjectRole }) =>
    request<{ membership: import("../types").ProjectMember }>(`/api/projects/${projectId}/members`, {
      method: "POST",
      body
    }),
  createTask: (
    projectId: string,
    body: { title: string; description?: string; dueDate?: string; assigneeId?: string }
  ) =>
    request<{ task: import("../types").Task }>(`/api/projects/${projectId}/tasks`, {
      method: "POST",
      body
    }),
  updateTaskStatus: (taskId: string, body: { status: import("../types").TaskStatus }) =>
    request<{ task: import("../types").Task }>(`/api/tasks/${taskId}/status`, {
      method: "PATCH",
      body
    })
};

