CREATE TABLE "saved_word" (
	"user_id" text NOT NULL,
	"level" text NOT NULL,
	"en" text NOT NULL,
	"fi" text NOT NULL,
	"added_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "saved_word_user_id_en_fi_pk" PRIMARY KEY("user_id","en","fi")
);
--> statement-breakpoint
ALTER TABLE "saved_word" ADD CONSTRAINT "saved_word_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;