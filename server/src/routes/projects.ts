import { ProjectRole, type Prisma, TaskStatus } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { asyncHandler, HttpError } from "../lib/http.js";
import { requireAuth } from "../middleware/auth.js";
import { serializeProjectDetail, summarizeProject } from "../lib/serializers.js";

const router = Router();

const optionalText = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().trim().max(400).optional()
);

const createProjectSchema = z.object({
  name: z.string().trim().min(2, "Project name should be at least 2 characters."),
  description: optionalText
});

const addMemberSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  role: z.nativeEnum(ProjectRole)
});

const createTaskSchema = z.object({
  title: z.string().trim().min(2, "Task title should be at least 2 characters."),
  description: optionalText,
  assigneeId: z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z.string().optional()
  ),
  dueDate: z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z.string().datetime().optional()
  )
});

function readRouteParam(value: string | string[] | undefined, label: string) {
  if (typeof value === "string") {
    return value;
  }

  if (Array.isArray(value) && value[0]) {
    return value[0];
  }

  throw new HttpError(400, `Missing route parameter: ${label}.`);
}

async function getMembership(projectId: string, userId: string) {
  return prisma.projectMember.findUnique({
    where: {
      userId_projectId: {
        userId,
        projectId
      }
    }
  });
}

async function requireProjectAdmin(projectId: string, userId: string) {
  const membership = await getMembership(projectId, userId);

  if (!membership) {
    throw new HttpError(403, "You do not have access to this project.");
  }

  if (membership.role !== ProjectRole.ADMIN) {
    throw new HttpError(403, "Admin access is required for this action.");
  }

  return membership;
}

router.use(requireAuth);

router.get(
  "/",
  asyncHandler(async (request, response) => {
    const memberships = await prisma.projectMember.findMany({
      where: { userId: request.user!.id },
      include: {
        project: {
          include: {
            members: {
              include: {
                user: {
                  select: { id: true, name: true, email: true }
                }
              }
            },
            tasks: {
              include: {
                assignee: {
                  select: { id: true, name: true, email: true }
                }
              }
            }
          }
        }
      }
    });

    response.json({
      projects: memberships.map((membership) =>
        summarizeProject(membership.project, membership.role)
      )
    });
  })
);

router.post(
  "/",
  asyncHandler(async (request, response) => {
    const values = createProjectSchema.parse(request.body);

    const project = await prisma.$transaction(async (transaction) => {
      const createdProject = await transaction.project.create({
        data: {
          name: values.name,
          description: values.description,
          ownerId: request.user!.id
        }
      });

      await transaction.projectMember.create({
        data: {
          projectId: createdProject.id,
          userId: request.user!.id,
          role: ProjectRole.ADMIN
        }
      });

      return createdProject;
    });

    response.status(201).json({ project });
  })
);

router.get(
  "/:projectId",
  asyncHandler(async (request, response) => {
    const projectId = readRouteParam(request.params.projectId, "projectId");
    const membership = await getMembership(projectId, request.user!.id);

    if (!membership) {
      throw new HttpError(403, "You do not have access to this project.");
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        members: {
          include: {
            user: {
              select: { id: true, name: true, email: true }
            }
          },
          orderBy: { createdAt: "asc" }
        },
        tasks: {
          include: {
            assignee: {
              select: { id: true, name: true, email: true }
            }
          },
          orderBy: [{ status: "asc" }, { dueDate: "asc" }, { createdAt: "desc" }]
        }
      }
    });

    if (!project) {
      throw new HttpError(404, "Project not found.");
    }

    response.json({ project: serializeProjectDetail(project, membership.role) });
  })
);

router.post(
  "/:projectId/members",
  asyncHandler(async (request, response) => {
    const projectId = readRouteParam(request.params.projectId, "projectId");
    await requireProjectAdmin(projectId, request.user!.id);

    const values = addMemberSchema.parse(request.body);
    const memberUser = await prisma.user.findUnique({
      where: { email: values.email.toLowerCase() },
      select: { id: true, name: true, email: true }
    });

    if (!memberUser) {
      throw new HttpError(404, "That user has not signed up yet.");
    }

    if (memberUser.id === request.user!.id && values.role === ProjectRole.ADMIN) {
      throw new HttpError(400, "You are already an admin on this project.");
    }

    try {
      const membership = await prisma.projectMember.create({
        data: {
          projectId,
          userId: memberUser.id,
          role: values.role
        },
        include: {
          user: {
            select: { id: true, name: true, email: true }
          }
        }
      });

      response.status(201).json({
        membership: {
          id: membership.id,
          role: membership.role,
          joinedAt: membership.createdAt.toISOString(),
          user: membership.user
        }
      });
    } catch (error) {
      if ((error as Prisma.PrismaClientKnownRequestError).code === "P2002") {
        throw new HttpError(409, "That teammate is already on the project.");
      }

      throw error;
    }
  })
);

router.post(
  "/:projectId/tasks",
  asyncHandler(async (request, response) => {
    const projectId = readRouteParam(request.params.projectId, "projectId");
    await requireProjectAdmin(projectId, request.user!.id);
    const values = createTaskSchema.parse(request.body);

    if (values.assigneeId) {
      const assigneeMembership = await getMembership(projectId, values.assigneeId);

      if (!assigneeMembership) {
        throw new HttpError(400, "Only project members can be assigned tasks.");
      }
    }

    const task = await prisma.task.create({
      data: {
        title: values.title,
        description: values.description,
        dueDate: values.dueDate ? new Date(values.dueDate) : undefined,
        assigneeId: values.assigneeId,
        status: TaskStatus.TODO,
        projectId,
        createdById: request.user!.id
      },
      include: {
        assignee: {
          select: { id: true, name: true, email: true }
        }
      }
    });

    response.status(201).json({ task });
  })
);

export default router;
