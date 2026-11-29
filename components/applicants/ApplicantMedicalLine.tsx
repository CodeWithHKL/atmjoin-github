import { messages } from "@/lib/messages/en";
import type { ApplicantMedical } from "@/lib/queries/branch-applicants";

const text = messages.admin.applicants;

// The Medical result in one line for the super admin: outcome, measurements, fitness and the doctor's note
export function ApplicantMedicalLine({ medical }: { medical: ApplicantMedical | null }) {
  if (!medical) {
    return (
      <p className="mt-1 text-sm text-(--muted)">
        <span className="font-semibold">{text.medicalTitle}:</span> {text.noMedical}
      </p>
    );
  }
  const parts = [
    messages.recruiter.stages.outcome[medical.outcome],
    ...(medical.heightCm !== null ? [text.height(medical.heightCm)] : []),
    ...(medical.weightKg !== null ? [text.weight(medical.weightKg)] : []),
    ...(medical.fitForService === null ? [] : [medical.fitForService ? text.fit : text.notFit]),
  ];
  return (
    <div className="mt-1 text-sm">
      <p>
        <span className="font-semibold">{text.medicalTitle}:</span> {parts.join(" · ")}
      </p>
      {medical.doctorNote && (
        <p className="text-(--muted)">
          {text.note}: {medical.doctorNote}
        </p>
      )}
    </div>
  );
}
