import { Migration } from '@mikro-orm/migrations';

export class Migration20260810155439_agreements extends Migration {

  override name = 'Migration20260810155439';

  override up(): void | Promise<void> {
    this.addSql(`create table "agreement_signatures" ("id" uuid not null default gen_random_uuid(), "tenant_id" uuid not null, "organization_id" uuid not null, "envelope_id" uuid not null, "version_id" uuid not null, "recipient_id" uuid not null, "signature_method" text not null, "typed_name" text null, "signature_image_attachment_id" uuid null, "signed_document_hash" text not null, "consent_text_version" text not null, "consented_at" timestamptz not null, "signed_at" timestamptz not null, "signer_ip" text not null, "signer_user_agent" text not null, "certificate_attachment_id" uuid null, "created_at" timestamptz not null, primary key ("id"));`);
    this.addSql(`create index "agreement_signatures_tenant_org_envelope_idx" on "agreement_signatures" ("tenant_id", "organization_id", "envelope_id");`);
    this.addSql(`alter table "agreement_signatures" add constraint "agreement_signatures_recipient_unique" unique ("recipient_id");`);

    this.addSql(`alter table "agreement_signatures" add constraint "agreement_signatures_consent_before_signing_chk" check ("consented_at" < "signed_at");`);
  }

}
