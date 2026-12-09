
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function checkUser() {
      const { data, error } = await supabase.auth.getUser();

      if (!mounted) return;

      if (error || !data.user) {
        router.replace("/login");
      } else {
        setUser(data.user);
        setChecking(false);
      }
    }

    checkUser();

    const { data: listener } =
      supabase.auth.onAuthStateChange((event, session) => {
        if (event === "SIGNED_OUT" || !session) {
          router.replace("/login");
        }
      });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [router]);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace("/login");
  }

  if (checking) {
    return <main style={{ padding: 40 }}>Checking login...</main>;
  }

  return (
    <main style={{ padding: 40, fontFamily: "Arial" }}>
      <h1>Crystal People Dashboard</h1>
      <p>Welcome to your employee performance management system.</p>

      <p>
        Logged in as: <strong>{user?.email}</strong>
      </p>

      <hr />

      <h2>Dashboard Overview</h2>
      <p>Employee management and monthly reviews will appear here.</p>

      <button onClick={handleLogout}>
        Logout
      </button>
    </main>
  );
}
