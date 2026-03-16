import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { TopNav } from "@/components/top-nav"
import { SettingsDashboard } from "@/components/settings-dashboard"

export default async function SettingsPage() {
    const session = await auth()

    if (!session?.user) {
        redirect("/login")
    }

    return (
        <div className="min-h-screen bg-slate-50 font-sans">
            <TopNav />
            <SettingsDashboard user={session.user} />
        </div>
    )
}
