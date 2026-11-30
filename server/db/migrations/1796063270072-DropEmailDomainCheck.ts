import type { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Sign-up is no longer limited to one email domain. Databases set up before this change
 * have a CHECK constraint on users.email that enforced it; this removes it. New databases
 * never had it, so the drop is a no-op there and there is nothing to restore on revert.
 */
export class DropEmailDomainCheck1796063270072 implements MigrationInterface {
  name = "DropEmailDomainCheck1796063270072";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT IF EXISTS "CHK_users_email_domain"`);
  }

  public async down(): Promise<void> {}
}
