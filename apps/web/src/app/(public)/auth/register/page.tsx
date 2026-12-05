import AuthBox from "@/ui/auth/AuthBox";
import { getAuthProviders } from "@/lib/authentication/providers";

export const dynamic = "force-dynamic";

export default function SignupPage() {
  return <AuthBox mode="register" providers={getAuthProviders()} />;
}

