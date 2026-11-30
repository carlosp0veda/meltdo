import type { MigrationInterface } from "typeorm";
import { InitSchema1796060165204 } from "./1796060165204-InitSchema.ts";
import { DropEmailDomainCheck1796063270072 } from "./1796063270072-DropEmailDomainCheck.ts";

// Migrations are listed here instead of loaded with a glob, so Node can import them
// as TypeScript directly. After `npm run db:migration:generate -- server/db/migrations/<Name>`,
// change the generated import to `import type` and add the class to this list.
export const migrations: (new () => MigrationInterface)[] = [
  InitSchema1796060165204,
  DropEmailDomainCheck1796063270072,
];
