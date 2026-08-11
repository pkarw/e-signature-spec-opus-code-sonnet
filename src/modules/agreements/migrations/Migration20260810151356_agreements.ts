import { Migration } from '@mikro-orm/migrations';

export class Migration20260810151356_agreements extends Migration {

  override name = 'Migration20260810151356';

  override up(): void | Promise<void> {
    this.addSql(`create table "agreement_audit_events" ("id" uuid not null default gen_random_uuid(), "tenant_id" uuid not null, "organization_id" uuid not null, "envelope_id" uuid not null, "recipient_id" uuid null, "event_type" text not null, "actor_type" text not null, "actor_ref" text null, "ip" text null, "user_agent" text null, "metadata" jsonb null, "occurred_at" timestamptz not null, primary key ("id"));`);
    this.addSql(`create index "agreement_audit_events_tenant_org_envelope_idx" on "agreement_audit_events" ("tenant_id", "organization_id", "envelope_id", "occurred_at");`);

    this.addSql(`create table "agreement_envelopes" ("id" uuid not null default gen_random_uuid(), "tenant_id" uuid not null, "organization_id" uuid not null, "agreement_id" uuid not null, "version_id" uuid not null, "subject" text null, "message" text null, "status" text not null default 'draft', "expires_at" timestamptz not null, "access_code_hash" text null, "completed_at" timestamptz null, "voided_at" timestamptz null, "void_reason" text null, "created_by_user_id" uuid not null, "created_at" timestamptz not null, "updated_at" timestamptz not null, primary key ("id"));`);
    this.addSql(`create index "agreement_envelopes_status_expires_idx" on "agreement_envelopes" ("status", "expires_at");`);
    this.addSql(`create index "agreement_envelopes_tenant_org_status_idx" on "agreement_envelopes" ("tenant_id", "organization_id", "status");`);

    this.addSql(`create table "agreement_recipients" ("id" uuid not null default gen_random_uuid(), "tenant_id" uuid not null, "organization_id" uuid not null, "envelope_id" uuid not null, "full_name" text not null, "email" text not null, "email_hash" text not null, "customer_id" uuid null, "role" text not null default 'signer', "token_hash" text not null, "status" text not null default 'pending', "decline_reason" text null, "last_sent_at" timestamptz null, "reminder_count" int not null default 0, "created_at" timestamptz not null, "updated_at" timestamptz not null, primary key ("id"));`);
    this.addSql(`create index "agreement_recipients_tenant_org_envelope_idx" on "agreement_recipients" ("tenant_id", "organization_id", "envelope_id");`);
    this.addSql(`alter table "agreement_recipients" add constraint "agreement_recipients_token_hash_unique" unique ("token_hash");`);
    this.addSql(`alter table "agreement_recipients" add constraint "agreement_recipients_envelope_email_hash_unique" unique ("envelope_id", "email_hash");`);
  }

}
