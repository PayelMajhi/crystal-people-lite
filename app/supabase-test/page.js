
"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

export default function SupabaseTest() {
  const [status, setStatus] = useState("Checking connection...");

  useEffect(() => {
    async function testConnection() {
      const { data, error } = await supabase
        .from("employees")
        .select("id")
        .limit(1);

      if (error) {
        setStatus("Connection error: " + error.message);
      } else {
        setStatus("Supabase connected successfully!");
        console.log("Database response:", data);
      }
    }

    testConnection();
  }, []);

  return (
    <main style={{ padding: "40px", fontFamily: "Arial" }}>
      <h1>Supabase Connection Test</h1>
      <p>{status}</p>
    </main>
  );
}
