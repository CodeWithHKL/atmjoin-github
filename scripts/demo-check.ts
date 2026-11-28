import "dotenv/config";
import { prisma } from "@/lib/db";
async function main() {
  const apps = await prisma.application.findMany({ where: { applicant: { user: { email: "applicant@demo.atmjoin.test" } } }, select: { code: true, status: true, currentStage: true, offerResponse: true, intake: { select: { title: true } } } });
  console.log(JSON.stringify(apps, null, 1));
  await prisma.$disconnect();
}
main();
