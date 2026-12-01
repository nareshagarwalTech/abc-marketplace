CREATE TYPE "public"."enquiry_status" AS ENUM('new', 'contacted', 'closed');--> statement-breakpoint
CREATE TYPE "public"."payout_method" AS ENUM('bank_transfer', 'cheque');--> statement-breakpoint
CREATE TYPE "public"."trade_in_status" AS ENUM('quoted', 'accepted', 'received', 'graded', 'paid');--> statement-breakpoint
CREATE TABLE "listing_enquiries" (
	"id" serial PRIMARY KEY NOT NULL,
	"listing_id" integer NOT NULL,
	"company" text NOT NULL,
	"email" text NOT NULL,
	"quantity" integer NOT NULL,
	"message" text,
	"status" "enquiry_status" DEFAULT 'new' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "customer_email" text;--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "status" "trade_in_status" DEFAULT 'quoted' NOT NULL;--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "payout_method" "payout_method";--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "accepted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "received_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "graded_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "paid_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "final_grade" "grade";--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "final_price_cents" integer;--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "regrade_reason" text;--> statement-breakpoint
ALTER TABLE "listing_enquiries" ADD CONSTRAINT "listing_enquiries_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "listing_enquiries_status_idx" ON "listing_enquiries" USING btree ("status");--> statement-breakpoint
CREATE INDEX "quotes_status_idx" ON "quotes" USING btree ("status");--> statement-breakpoint
CREATE INDEX "quotes_email_idx" ON "quotes" USING btree ("customer_email");