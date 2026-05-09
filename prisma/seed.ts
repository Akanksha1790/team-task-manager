import bcrypt from "bcryptjs";
import { PrismaClient, ProjectRole, TaskStatus } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("password123", 10);

  const [admin, member] = await Promise.all([
    prisma.user.upsert({
      where: { email: "admin@demo.local" },
      update: { name: "Akanksha Chauhan", passwordHash },
      create: {
        email: "admin@demo.local",
        name: "Akanksha Chauhan",
        passwordHash
      }
    }),
    prisma.user.upsert({
      where: { email: "member@demo.local" },
      update: { name: "Abhishek Pandey", passwordHash },
      create: {
        email: "member@demo.local",
        name: "Abhishek Pandey",
        passwordHash
      }
    })
  ]);

  const project = await prisma.project.upsert({
    where: { id: "demo-launch-project" },
    update: {
      name: "Product Launch Sprint",
      description: "Cross-team launch board for approvals, assets, and release prep."
    },
    create: {
      id: "demo-launch-project",
      name: "Product Launch Sprint",
      description: "Cross-team launch board for approvals, assets, and release prep.",
      ownerId: admin.id
    }
  });

  await prisma.projectMember.upsert({
    where: {
      userId_projectId: {
        userId: admin.id,
        projectId: project.id
      }
    },
    update: { role: ProjectRole.ADMIN },
    create: {
      userId: admin.id,
      projectId: project.id,
      role: ProjectRole.ADMIN
    }
  });

  await prisma.projectMember.upsert({
    where: {
      userId_projectId: {
        userId: member.id,
        projectId: project.id
      }
    },
    update: { role: ProjectRole.MEMBER },
    create: {
      userId: member.id,
      projectId: project.id,
      role: ProjectRole.MEMBER
    }
  });

  const existingTasks = await prisma.task.count({
    where: { projectId: project.id }
  });

  if (existingTasks === 0) {
    await prisma.task.createMany({
      data: [
        {
          title: "Finalize release checklist",
          description: "Collect sign-offs from design, QA, and marketing.",
          status: TaskStatus.IN_PROGRESS,
          dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 2),
          projectId: project.id,
          assigneeId: admin.id,
          createdById: admin.id
        },
        {
          title: "Prepare social media copy",
          description: "Draft 3 launch captions and a short teaser thread.",
          status: TaskStatus.TODO,
          dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 4),
          projectId: project.id,
          assigneeId: member.id,
          createdById: admin.id
        },
        {
          title: "Confirm post-launch monitoring",
          description: "Ensure support and engineering have the same incident checklist.",
          status: TaskStatus.DONE,
          projectId: project.id,
          assigneeId: admin.id,
          createdById: admin.id
        }
      ]
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
