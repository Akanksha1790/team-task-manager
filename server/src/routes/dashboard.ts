import { Router } from "express";
import { TaskStatus } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { asyncHandler } from "../lib/http.js";
import { requireAuth } from "../middleware/auth.js";
import { serializeTask, summarizeProject } from "../lib/serializers.js";

const router = Router();

router.get(
  "/",
  requireAuth,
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
      },
      orderBy: {
        createdAt: "asc"
      }
    });

    const projects = memberships.map((membership) =>
      summarizeProject(membership.project, membership.role)
    );

    const allTasks = memberships.flatMap((membership) => membership.project.tasks);
    const myTasks = allTasks.filter((task) => task.assigneeId === request.user!.id);
    const overdueTasks = allTasks.filter(
      (task) => task.dueDate && task.dueDate < new Date() && task.status !== TaskStatus.DONE
    );

    const upcomingTasks = myTasks
      .filter((task) => task.status !== TaskStatus.DONE)
      .sort((left, right) => {
        const leftValue = left.dueDate ? left.dueDate.getTime() : Number.MAX_SAFE_INTEGER;
        const rightValue = right.dueDate ? right.dueDate.getTime() : Number.MAX_SAFE_INTEGER;
        return leftValue - rightValue;
      })
      .slice(0, 6)
      .map(serializeTask);

    response.json({
      summary: {
        totalProjects: projects.length,
        totalTasks: allTasks.length,
        myOpenTasks: myTasks.filter((task) => task.status !== TaskStatus.DONE).length,
        overdueTasks: overdueTasks.length,
        completedTasks: allTasks.filter((task) => task.status === TaskStatus.DONE).length
      },
      projects,
      upcomingTasks
    });
  })
);

export default router;

