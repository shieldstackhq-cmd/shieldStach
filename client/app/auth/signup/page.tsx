"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSignup = async () => {
    try {
      const res = await axios.post("http://localhost:8787/api/auth/signup", { name, email, password });
      localStorage.setItem("token", res.data.token);
      router.push("/dashboard");
    } catch (e: any) {
      setError(e.response?.data?.error || "Signup failed");
    }
  };

  return (
    <div className="container">
      <h1>Sign Up</h1>
      <div className="card">
        <input className="input" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
        <input className="input" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="input" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <p style={{ color: "#ef4444" }}>{error}</p>}
        <button className="btn" onClick={handleSignup}>Create Account</button>
        <p style={{ marginTop: 10 }}>
          Already have an account? <a className="link" href="/auth/login">Login</a>
        </p>
      </div>
    </div>
  );
}
