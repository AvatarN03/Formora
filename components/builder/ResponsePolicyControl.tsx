"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";

import { updateFormResponsePolicy } from "@/actions/form";
import type { FormResponsePolicy } from "@/lib/response-policies";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { toast } from "@/components/ui/toast";

const POLICY_LABELS: Record<FormResponsePolicy, string> = {
  ONE_PER_BROWSER: "One per browser",
  ONE_PER_IP: "One per IP",
  UNLIMITED: "Unlimited responses",
};

const POLICY_DESCRIPTIONS: Record<FormResponsePolicy, string> = {
  ONE_PER_BROWSER: "Each browser can submit this form once.",
  ONE_PER_IP: "Each IP address and browser can submit this form once.",
  UNLIMITED: "This form accepts multiple responses.",
};

export default function ResponsePolicyControl({
  formId,
  initialPolicy,
  onPolicyChange,
}: {
  formId: string;
  initialPolicy: FormResponsePolicy;
  onPolicyChange?: (policy: FormResponsePolicy) => void;
}) {
  const [policy, setPolicy] = useState<FormResponsePolicy>(initialPolicy);
  const [prevInitialPolicy, setPrevInitialPolicy] = useState(initialPolicy);
  const [isSaving, setIsSaving] = useState(false);

  if (initialPolicy !== prevInitialPolicy) {
    setPrevInitialPolicy(initialPolicy);
    setPolicy(initialPolicy);
  }

  const updatePolicy = async (nextPolicy: FormResponsePolicy) => {
    const previousPolicy = policy;
    setPolicy(nextPolicy);
    onPolicyChange?.(nextPolicy);
    setIsSaving(true);

    try {
      await updateFormResponsePolicy(formId, nextPolicy);
      toast.add({
        title: "Response settings updated",
        description: POLICY_DESCRIPTIONS[nextPolicy],
        type: "success",
      });
    } catch {
      setPolicy(previousPolicy);
      onPolicyChange?.(previousPolicy);
      toast.add({
        title: "Unable to update response settings",
        description: "Please try again.",
        type: "error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger render={<div className="flex w-full min-w-0 sm:w-auto" />}>
          <Select
            value={policy}
            onValueChange={(value) => void updatePolicy(value as FormResponsePolicy)}
            disabled={isSaving}
          >
            <SelectTrigger
              size="sm"
              className="h-8 w-full justify-between rounded-lg border-transparent bg-primary px-3 text-xs font-medium text-primary-foreground shadow-2xs transition-colors hover:bg-primary/90 focus-visible:border-primary focus-visible:ring-primary/30 sm:w-[184px] sm:rounded-r-none dark:bg-primary dark:hover:bg-primary/90 [&_svg]:text-primary-foreground"
              aria-label="Response policy"
            >
              <span className="flex min-w-0 items-center gap-1.5">
                <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" />
                <SelectValue>{POLICY_LABELS[policy]}</SelectValue>
              </span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ONE_PER_BROWSER">One per browser</SelectItem>
              <SelectItem value="ONE_PER_IP">One per IP</SelectItem>
              <SelectItem value="UNLIMITED">Unlimited responses</SelectItem>
            </SelectContent>
          </Select>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          Response access — allow one per browser, strict one per IP, or unlimited responses.
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
