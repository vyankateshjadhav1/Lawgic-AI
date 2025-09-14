"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function Signin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const handleSignin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      // Step 1: Auth login
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        setError(signInError.message);
        setLoading(false);
        return;
      }

      const user = data.user;

      // Step 2: Fetch role from users table
      const { data: userData, error: userError } = await supabase
        .from("users")
        .select("role")
        .eq("id", user.id)
        .single();

      if (userError || !userData) {
        setError("Error checking user role");
        setLoading(false);
        return;
      }

      // Step 3: Redirect based on role
      if (userData.role === "admin") {
        router.push("/admin-dashboard");
      } else if (userData.role === "lawyer") {
        router.push("/lawyer-dashboard"); // optional lawyer page
      } else if (userData.role === "user") {
        router.push("/"); // normal homepage/dashboard
      } else {
        setError("Unknown user role");
        await supabase.auth.signOut();
      }
    } catch (err) {
      setError("An unexpected error occurred");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex justify-center mt-40">
      <div className="border p-6 rounded-xl shadow-md w-96">
        <h2 className="text-lg font-bold mb-4">Sign In</h2>

        {error && (
          <div className="mb-4 p-2 bg-red-100 border border-red-200 text-red-700 rounded-md text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSignin}>
          <input
            type="email"
            placeholder="Email"
            className="border p-2 w-full mb-2 rounded-md"
            onChange={(e) => setEmail(e.target.value)}
            disabled={loading}
            required
          />
          <input
            type="password"
            placeholder="Password"
            className="border p-2 w-full mb-2 rounded-md"
            onChange={(e) => setPassword(e.target.value)}
            disabled={loading}
            required
          />
          <button
            type="submit"
            className="bg-blue-600 text-white w-full py-2 rounded-md disabled:opacity-50"
            disabled={loading}
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="text-sm text-center mt-4">
          New here?{" "}
          <Link
            href="/sign-up"
            className="text-blue-600 font-medium hover:underline"
          >
            Sign up as User
          </Link>
        </p>
      </div>
    </div>
  );
}
