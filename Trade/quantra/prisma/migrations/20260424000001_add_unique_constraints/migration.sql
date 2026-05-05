-- Add unique constraints for seed upsert operations

-- Make investment_packages.name unique (seed uses upsert with where: { name })
CREATE UNIQUE INDEX IF NOT EXISTS "investment_packages_name_key" ON "investment_packages"("name");

-- Make announcements.title unique (seed uses upsert with where: { title })
CREATE UNIQUE INDEX IF NOT EXISTS "announcements_title_key" ON "announcements"("title");
