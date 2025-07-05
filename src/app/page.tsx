import { redirect } from "next/navigation";
import SignUpPage from "./auth/signup/page";

export default function Page() {
  redirect("/home");
  return <SignUpPage />;
}
