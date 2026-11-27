import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AuthShell } from "@/components/site/auth-shell";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/verify")({
  head: () => ({ meta: [{ title: "Verify — Stylinger" }] }),
  component: VerifyPage,
});

function VerifyPage() {
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  return (
    <AuthShell
      title="Enter the code."
      subtitle="We sent a 6-digit verification code to your phone."
      footer={<button className="text-emerald hover:underline">Resend in 42s</button>}
    >
      <div className="space-y-6">
        <InputOTP maxLength={6} value={code} onChange={setCode}>
          <InputOTPGroup>
            {Array.from({ length: 6 }).map((_, i) => (
              <InputOTPSlot key={i} index={i} className="h-14 w-12 rounded-xl border-hairline text-xl" />
            ))}
          </InputOTPGroup>
        </InputOTP>
        <Button
          disabled={code.length < 6}
          onClick={() => { toast.success("Verified"); navigate({ to: "/profile-setup" }); }}
          className="h-11 w-full rounded-full bg-emerald text-emerald-foreground hover:bg-emerald-glow"
        >
          Verify & continue
        </Button>
      </div>
    </AuthShell>
  );
}
