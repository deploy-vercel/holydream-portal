ALTER TABLE "uploaded_files" DROP CONSTRAINT "uploaded_files_purpose_check";--> statement-breakpoint
ALTER TABLE "leave_requests" ALTER COLUMN "teacher_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "photo_file_id" uuid;--> statement-breakpoint
ALTER TABLE "leave_requests" ADD COLUMN "student_id" uuid;--> statement-breakpoint
ALTER TABLE "leave_requests" ADD COLUMN "enrollment_id" uuid;--> statement-breakpoint
ALTER TABLE "leave_requests" ADD COLUMN "requested_by" uuid;--> statement-breakpoint
ALTER TABLE "leave_requests" ADD COLUMN "school_days" integer;--> statement-breakpoint
ALTER TABLE "leave_requests" ADD COLUMN "attendance_synced_to" date;--> statement-breakpoint
ALTER TABLE "student_attendance" ADD COLUMN "leave_request_id" uuid;--> statement-breakpoint
ALTER TABLE "student_attendance" ADD COLUMN "status_before_leave" text;--> statement-breakpoint
ALTER TABLE "teacher_attendance" ADD COLUMN "leave_request_id" uuid;--> statement-breakpoint
ALTER TABLE "teacher_attendance" ADD COLUMN "status_before_leave" text;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_photo_file_id_uploaded_files_id_fk" FOREIGN KEY ("photo_file_id") REFERENCES "public"."uploaded_files"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leave_requests" ADD CONSTRAINT "leave_requests_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leave_requests" ADD CONSTRAINT "leave_requests_enrollment_id_student_enrollments_id_fk" FOREIGN KEY ("enrollment_id") REFERENCES "public"."student_enrollments"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leave_requests" ADD CONSTRAINT "leave_requests_requested_by_users_id_fk" FOREIGN KEY ("requested_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_attendance" ADD CONSTRAINT "student_attendance_leave_request_id_leave_requests_id_fk" FOREIGN KEY ("leave_request_id") REFERENCES "public"."leave_requests"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "teacher_attendance" ADD CONSTRAINT "teacher_attendance_leave_request_id_leave_requests_id_fk" FOREIGN KEY ("leave_request_id") REFERENCES "public"."leave_requests"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "leave_requests_student_from_idx" ON "leave_requests" USING btree ("student_id","from_date");--> statement-breakpoint
CREATE INDEX "leave_requests_enrollment_idx" ON "leave_requests" USING btree ("enrollment_id");--> statement-breakpoint
CREATE INDEX "student_attendance_leave_idx" ON "student_attendance" USING btree ("leave_request_id");--> statement-breakpoint
CREATE INDEX "teacher_attendance_leave_idx" ON "teacher_attendance" USING btree ("leave_request_id");--> statement-breakpoint
ALTER TABLE "uploaded_files" ADD CONSTRAINT "uploaded_files_purpose_check" CHECK ("uploaded_files"."purpose" in ('student_photo', 'teacher_photo', 'user_photo', 'student_document', 'teacher_document', 'certificate', 'admission_document', 'transfer_certificate', 'notice_attachment', 'school_asset', 'other'));--> statement-breakpoint
ALTER TABLE "leave_requests" ADD CONSTRAINT "leave_requests_one_person_check" CHECK (("leave_requests"."teacher_id" is not null and "leave_requests"."student_id" is null) or ("leave_requests"."teacher_id" is null and "leave_requests"."student_id" is not null));--> statement-breakpoint
-- Custom SQL: one-time default grants for the student leave workflow. They live in the migration (not the seed) so they run exactly once and never undo a later Admin edit.
INSERT INTO "permissions" ("key", "module", "description") VALUES ('leave.approve_students', 'leave', 'Approve or reject leave of students in own class') ON CONFLICT ("key") DO NOTHING;--> statement-breakpoint
INSERT INTO "role_permissions" ("role_id", "permission_id") SELECT r."id", p."id" FROM "roles" r JOIN "permissions" p ON p."key" = 'leave.approve_students' WHERE r."key" = 'teacher' ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "role_permissions" ("role_id", "permission_id") SELECT r."id", p."id" FROM "roles" r JOIN "permissions" p ON p."key" = 'leave.request' WHERE r."key" = 'student' ON CONFLICT DO NOTHING;