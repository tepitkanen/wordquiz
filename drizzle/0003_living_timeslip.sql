CREATE TABLE "saved_synonym" (
	"user_id" text NOT NULL,
	"lang" text NOT NULL,
	"group_key" text NOT NULL,
	"added_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "saved_synonym_user_id_lang_group_key_pk" PRIMARY KEY("user_id","lang","group_key")
);
--> statement-breakpoint
ALTER TABLE "saved_synonym" ADD CONSTRAINT "saved_synonym_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;