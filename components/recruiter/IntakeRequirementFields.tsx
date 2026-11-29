"use client";

import type { ReactNode } from "react";
import { fieldClass } from "@/components/auth/TextField";
import type { RequirementItem } from "@/generated/prisma/enums";
import { messages } from "@/lib/messages/en";
import { ALL_REQUIREMENT_ITEMS, isDocumentItem } from "@/lib/requirements";
import type { RequirementLevel, RequirementLevels } from "./intake-form-values";

const text = messages.recruiter.form;
const LEVELS: readonly RequirementLevel[] = ["NONE", "OPTIONAL", "REQUIRED"];

const GROUPS: { title: string; items: RequirementItem[] }[] = [
  { title: text.requirementDocuments, items: ALL_REQUIREMENT_ITEMS.filter(isDocumentItem) },
  { title: text.requirementInformation, items: ALL_REQUIREMENT_ITEMS.filter((item) => !isDocumentItem(item)) },
];

// One choice per catalogue item; "Not needed" is the default, so the list reads at a glance
export function IntakeRequirementFields({
  levels,
  onChange,
  locked,
  lockBadge,
}: {
  levels: RequirementLevels;
  onChange: (item: RequirementItem, level: RequirementLevel) => void;
  locked: boolean;
  lockBadge: ReactNode;
}) {
  return (
    <>
      {GROUPS.map((group) => (
        <div key={group.title} className="sm:col-span-2">
          <h3 className="font-(family-name:--font-rajdhani) text-lg font-bold uppercase tracking-wide">
            {group.title}
          </h3>
          <div className="mt-3 grid gap-5 sm:grid-cols-2">
            {group.items.map((item) => (
              <div key={item}>
                <label htmlFor={`requirement-${item}`} className="block text-sm font-semibold">
                  {messages.requirements.item[item]}
                  {lockBadge}
                </label>
                <select
                  id={`requirement-${item}`}
                  value={levels[item]}
                  onChange={(event) => onChange(item, event.target.value as RequirementLevel)}
                  disabled={locked}
                  className={fieldClass}
                >
                  {LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {text.requirementLevel[level]}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}
