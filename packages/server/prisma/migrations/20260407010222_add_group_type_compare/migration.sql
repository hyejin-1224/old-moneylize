-- CreateEnum
CREATE TYPE "GroupType" AS ENUM ('SHARED', 'COMPARE');

-- DropIndex
DROP INDEX "Budget_groupId_year_month_categoryId_key";

-- AlterTable
ALTER TABLE "Budget" ADD COLUMN     "userId" TEXT;

-- AlterTable
ALTER TABLE "Group" ADD COLUMN     "type" "GroupType" NOT NULL DEFAULT 'SHARED';

-- AlterTable
ALTER TABLE "GroupMember" ADD COLUMN     "totalVisible" BOOLEAN NOT NULL DEFAULT false;

-- AddForeignKey
ALTER TABLE "Budget" ADD CONSTRAINT "Budget_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
