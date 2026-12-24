import AuthForm from "../__components/AuthForm";
import { registerAction } from "../__lib/actions";

export const metadata = {
  title: "Create an account | New Year Message Tree",
};

export default function RegisterPage() {
  return (
    <main className="grid min-h-screen place-items-center px-4 py-12 sm:px-6">
      <div className="w-full max-w-md">
        <AuthForm
          mode="register"
          action={registerAction}
          googleHref="/api/auth/google"
        />
      </div>
    </main>
  );
}
