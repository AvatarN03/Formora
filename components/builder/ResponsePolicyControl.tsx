"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";

import { updateFormResponsePolicy } from "@/actions/form";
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

type ResponsePolicy = "UNLIMITED" | "ONE_PER_BROWSER";

export default function ResponsePolicyControl({
  formId,
  initialPolicy,
}: {
  formId: string;
  initialPolicy: ResponsePolicy;
}) {
  const [policy, setPolicy] = useState<ResponsePolicy>(initialPolicy);
  const [isSaving, setIsSaving] = useState(false);

  const updatePolicy = async (nextPolicy: ResponsePolicy) => {
    const previousPolicy = policy;
    setPolicy(nextPolicy);
    setIsSaving(true);

    try {
      await updateFormResponsePolicy(formId, nextPolicy);
      toast.add({
        title: "Response settings updated",
        description:
          nextPolicy === "ONE_PER_BROWSER"
            ? "Each browser can submit this form once."
            : "This form accepts multiple responses.",
        type: "success",
      });
    } catch {
      setPolicy(previousPolicy);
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
        <TooltipTrigger render={<div className="flex min-w-0 flex-1 sm:flex-initial" />}>
          <Select
            value={policy}
            onValueChange={(value) => void updatePolicy(value as ResponsePolicy)}
            disabled={isSaving}
          >
            <SelectTrigger
              size="sm"
              className="h-8 w-full justify-between rounded-l-lg rounded-r-none border-transparent bg-primary px-2.5 text-xs font-medium text-primary-foreground shadow-2xs transition-colors hover:bg-primary/90 focus-visible:border-primary focus-visible:ring-primary/30 sm:w-[176px] sm:px-3 dark:bg-primary dark:hover:bg-primary/90 [&_svg]:text-primary-foreground"
              aria-label="Response policy"
            >
              <span className="flex min-w-0 items-center gap-1.5">
                <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" />
                <SelectValue className="truncate">
                  {policy === "ONE_PER_BROWSER" ? "One per browser" : "Unlimited responses"}
                </SelectValue>
              </span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ONE_PER_BROWSER">One per browser</SelectItem>
              <SelectItem value="UNLIMITED">Unlimited responses</SelectItem>
            </SelectContent>
          </Select>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          Response access — allow one submission per browser or unlimited responses.
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
