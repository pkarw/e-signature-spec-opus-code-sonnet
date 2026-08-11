import { Migration } from '@mikro-orm/migrations';

export class Migration20260810133436_agreements extends Migration {

  override name = 'Migration20260810133436';

  override up(): void | Promise<void> {
    this.addSql(`create table "agreements" ("id" uuid not null default gen_random_uuid(), "tenant_id" uuid not null, "organization_id" uuid not null, "title" text not null, "description" text null, "status" text not null default 'draft', "body_html" text null, "current_version_id" uuid null, "created_by_user_id" uuid not null, "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, primary key ("id"));`);
    this.addSql(`create index "agreements_tenant_org_status_idx" on "agreements" ("tenant_id", "organization_id", "status");`);

    this.addSql(`create table "agreement_versions" ("id" uuid not null default gen_random_uuid(), "tenant_id" uuid not null, "organization_id" uuid not null, "agreement_id" uuid not null, "version_number" int not null, "title_snapshot" text not null, "body_html" text null, "source_attachment_id" uuid null, "source_pdf_sha256" text null, "content_hash" text not null, "consent_text_version" text not null, "published_at" timestamptz not null, "published_by_user_id" uuid not null, primary key ("id"));`);
    this.addSql(`create index "agreement_versions_tenant_org_agreement_idx" on "agreement_versions" ("tenant_id", "organization_id", "agreement_id");`);
    this.addSql(`alter table "agreement_versions" add constraint "agreement_versions_agreement_version_number_unique" unique ("agreement_id", "version_number");`);
  }

}
