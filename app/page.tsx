import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/dal";
import { Landing } from "@/components/landing/landing";

export const metadata = {
  title: "Cram Cloud — Semester notes for BMSCE students",
  description:
    "Lecture notes for every BMSCE branch and semester, with comments under each note and a forum for your batch. Sign up with your college email.",
};

export default async function Home() {
  if (await getCurrentUser()) redirect("/dashboard");
  return <Landing />;
}
