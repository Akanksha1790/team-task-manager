import { ProjectRole, TaskStatus } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { asyncHandler, HttpError } from "../lib/http.js";
import { requireAuth } from "../middleware/auth.js";
import { serializeTask } from "../lib/serializers.js";

const router = Router();

const updateTaskStatusSchema = z.object({
  status: z.nativeEnum(TaskStatus)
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

router.use(requireAuth);

router.patch(
  "/:taskId/status",
  asyncHandler(async (request, response) => {
    const taskId = readRouteParam(request.params.taskId, "taskId");
    const values = updateTaskStatusSchema.parse(request.body);

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        project: {
          include: {
            members: {
              where: { userId: request.user!.id }
            }
          }
        },
        assignee: {
          select: { id: true, name: true, email: true }
        }
      }
    });

    if (!task) {
      throw new HttpError(404, "Task not found.");
    }

    const membership = task.project.members[0];

    if (!membership) {
      throw new HttpError(403, "You do not have access to this task.");
    }

    const canEdit = membership.role === ProjectRole.ADMIN || task.assigneeId === request.user!.id;

    if (!canEdit) {
      throw new HttpError(403, "Only project admins or the assignee can update this task.");
    }

    const updatedTask = await prisma.task.update({
      where: { id: task.id },
      data: { status: values.status },
      include: {
        assignee: {
          select: { id: true, name: true, email: true }
        }
      }
    });

    response.json({ task: serializeTask(updatedTask) });
  })
);

export default router;
